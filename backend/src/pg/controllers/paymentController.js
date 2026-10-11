import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getProvider } from '../services/payments/index.js';
import { reconcilePaymentPaid, reconcilePaymentRefunded } from '../services/payments/reconciliation.js';
import { isAuthorizedForPayment } from '../utils/paymentAccess.js';

// Order creation: the amount comes ONLY from the invoice looked up
// server-side — the request body never supplies an amount. This is the
// entire defense against amount tampering; there is simply no code path
// where client-supplied money data reaches the provider or the database.
export const createOrder = asyncHandler(async (req, res) => {
  const { invoiceId } = req.body;
  if (!invoiceId) return res.status(400).json({ message: 'invoiceId is required' });

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { appointment: true } });
  if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
  if (invoice.appointment.patientId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  if (invoice.status === 'paid') return res.status(400).json({ message: 'This invoice has already been paid' });

  // Reuse an unresolved order instead of spawning duplicates; a genuinely
  // failed attempt doesn't block a fresh retry (new order, new attempt).
  const existing = await prisma.payment.findFirst({
    where: { invoiceId, status: { in: ['created', 'pending'] } },
    orderBy: { createdAt: 'desc' },
  });
  if (existing) {
    return res.status(200).json({ payment: existing, reused: true, razorpayKeyId: process.env.RAZORPAY_KEY_ID || null });
  }

  const provider = getProvider();
  const amount = invoice.totalAmount;

  const record = await prisma.payment.create({
    data: {
      invoiceId: invoice.id, patientId: req.user.id, organizationId: invoice.organizationId,
      provider: provider.name, amount, currency: invoice.currency, status: 'created',
    },
  });

  const result = await provider.createOrder({ amount, currency: invoice.currency, receipt: record.id });
  const updated = await prisma.payment.update({
    where: { id: record.id },
    data: {
      status: result.status === 'created' ? 'created' : 'failed',
      providerOrderId: result.providerOrderId || null,
      errorCode: result.errorCode || null,
      errorMessage: result.errorMessage || null,
    },
  });
  await prisma.paymentEvent.create({
    data: { paymentId: record.id, providerEventId: `order_create:${record.id}`, eventType: 'order.create_attempt', payload: result },
  });

  // razorpayKeyId is the PUBLIC key the frontend's Checkout widget needs —
  // never the key secret, which stays server-side only (see razorpayProvider.js).
  res.status(201).json({ payment: updated, razorpayKeyId: process.env.RAZORPAY_KEY_ID || null });
});

// Never marks a payment paid from the client's say-so — only from a
// signature Razorpay itself could have produced. An invalid signature is
// recorded as a failed attempt, not silently ignored.
export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ message: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required' });
  }

  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment) return res.status(404).json({ message: 'Payment not found' });
  if (payment.patientId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  if (payment.providerOrderId !== razorpay_order_id) return res.status(400).json({ message: 'Order id does not match this payment' });
  if (payment.status === 'paid') return res.json({ payment, alreadyVerified: true });

  const provider = getProvider(payment.provider);
  const valid = provider.verifyCheckoutSignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature });

  if (!valid) {
    const failed = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'failed', errorCode: 'SIGNATURE_INVALID', errorMessage: 'Checkout signature verification failed' },
    });
    await prisma.paymentEvent.create({
      data: { paymentId: payment.id, providerEventId: `verify_fail:${payment.id}:${Date.now()}`, eventType: 'checkout.signature_invalid', payload: { razorpay_order_id, razorpay_payment_id } },
    });
    return res.status(400).json({ message: 'Payment verification failed', payment: failed });
  }

  const paid = await reconcilePaymentPaid(payment.id, razorpay_payment_id);
  await prisma.paymentEvent.create({
    data: { paymentId: payment.id, providerEventId: `verify_ok:${payment.id}:${razorpay_payment_id}`, eventType: 'checkout.verified', payload: { razorpay_order_id, razorpay_payment_id } },
  }).catch(() => {}); // benign if this exact event was already recorded by a concurrent webhook

  res.json({ payment: paid });
});

export const getPayment = asyncHandler(async (req, res) => {
  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment) return res.status(404).json({ message: 'Payment not found' });
  if (!(await isAuthorizedForPayment(req, payment))) return res.status(403).json({ message: 'Forbidden' });
  res.json({ payment });
});

export const listMyPayments = asyncHandler(async (req, res) => {
  const payments = await prisma.payment.findMany({ where: { patientId: req.user.id }, orderBy: { createdAt: 'desc' } });
  res.json({ payments });
});

export const listOrganizationPayments = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = { organizationId: req.orgActor.organizationId };
  if (status) where.status = status;
  const payments = await prisma.payment.findMany({
    where, include: { patient: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: 'desc' },
  });
  res.json({ payments });
});

export const getPaymentEvents = asyncHandler(async (req, res) => {
  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment) return res.status(404).json({ message: 'Payment not found' });
  if (!(await isAuthorizedForPayment(req, payment))) return res.status(403).json({ message: 'Forbidden' });
  const events = await prisma.paymentEvent.findMany({ where: { paymentId: payment.id }, orderBy: { createdAt: 'asc' } });
  res.json({ events });
});

export const refundPayment = asyncHandler(async (req, res) => {
  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment || payment.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Payment not found' });
  }
  if (payment.status !== 'paid') {
    return res.status(400).json({ message: `Cannot refund a payment with status ${payment.status}` });
  }

  // A partial-refund amount is optional org-staff input, not a payer
  // claim — but it must still never exceed what was actually captured.
  // Don't rely solely on the provider to catch an over-refund.
  let refundAmount;
  if (req.body.amount != null) {
    refundAmount = Number(req.body.amount);
    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      return res.status(400).json({ message: 'amount must be a positive number' });
    }
    if (refundAmount > Number(payment.amount)) {
      return res.status(400).json({ message: 'Refund amount cannot exceed the original payment amount' });
    }
  }

  const provider = getProvider(payment.provider);
  const result = await provider.createRefund({ providerPaymentId: payment.providerPaymentId, amount: refundAmount });

  if (result.status !== 'refunded') {
    await prisma.paymentEvent.create({
      data: { paymentId: payment.id, providerEventId: `refund_fail:${payment.id}:${Date.now()}`, eventType: 'refund.failed', payload: result },
    });
    return res.status(400).json({ message: result.errorMessage || 'Refund failed' });
  }

  const updated = await reconcilePaymentRefunded(payment.id, req.user.id);
  await prisma.paymentEvent.create({
    data: { paymentId: payment.id, providerEventId: `refund:${payment.id}:${result.providerRefundId || Date.now()}`, eventType: 'refund.processed', payload: result },
  });

  res.json({ payment: updated });
});
