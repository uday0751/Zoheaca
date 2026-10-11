import { prisma } from '../../../config/prisma.js';
import { notifyUser } from '../notifications/index.js';

// The ONLY place a payment is ever marked 'paid' — called exclusively
// after independently verifying a provider-issued cryptographic signature
// (checkout callback HMAC or webhook HMAC), never from a raw client
// claim. Idempotent by construction: whichever of the two verification
// paths (checkout /verify or the webhook) arrives first wins; the other
// finds status already 'paid' and no-ops. Safe to call any number of
// times for the same payment.
export async function reconcilePaymentPaid(paymentId, providerPaymentId) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return null;
  if (payment.status === 'paid') return payment;

  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.payment.update({
      where: { id: paymentId },
      data: { status: 'paid', providerPaymentId, errorCode: null, errorMessage: null },
    });
    if (p.invoiceId) {
      await tx.invoice.update({ where: { id: p.invoiceId }, data: { status: 'paid', paidAt: new Date() } });
    }
    return p;
  });

  notifyUser(payment.patientId, {
    type: 'invoice_paid', category: 'billing', priority: 'normal',
    title: 'Payment received',
    message: `Your payment of ₹${Number(payment.amount).toLocaleString('en-IN')} was received successfully.`,
    entityType: 'payment', entityId: paymentId, actionUrl: '/patient/billing',
  }).catch((err) => console.error('Payment notification failed:', err));

  return updated;
}

export async function reconcilePaymentFailed(paymentId, { errorCode, errorMessage } = {}) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === 'paid') return payment; // never downgrade a completed payment
  return prisma.payment.update({
    where: { id: paymentId },
    data: { status: 'failed', errorCode: errorCode || null, errorMessage: errorMessage || 'Payment failed' },
  });
}

export async function reconcilePaymentRefunded(paymentId, refundedById = null) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === 'refunded') return payment;

  const updated = await prisma.payment.update({
    where: { id: paymentId },
    data: { status: 'refunded', refundedById: refundedById ?? payment.refundedById },
  });

  notifyUser(payment.patientId, {
    type: 'invoice_refunded', category: 'billing', priority: 'high',
    title: 'Payment refunded',
    message: `Your payment of ₹${Number(payment.amount).toLocaleString('en-IN')} has been refunded.`,
    entityType: 'payment', entityId: paymentId, actionUrl: '/patient/billing',
  }).catch((err) => console.error('Refund notification failed:', err));

  return updated;
}
