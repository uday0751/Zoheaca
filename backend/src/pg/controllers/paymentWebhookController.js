import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getProvider } from '../services/payments/index.js';
import { reconcilePaymentPaid, reconcilePaymentFailed, reconcilePaymentRefunded } from '../services/payments/reconciliation.js';

async function recordPaymentEvent(paymentId, event) {
  if (!paymentId) return;
  // upsert: a redelivered webhook for the same Razorpay event id is a
  // no-op here too, on top of the WebhookEvent-level dedup below —
  // belt-and-suspenders idempotency.
  await prisma.paymentEvent.upsert({
    where: { providerEventId: event.eventId },
    update: {},
    create: { paymentId, providerEventId: event.eventId, eventType: event.type, payload: event.raw },
  });
}

// Idempotent by construction at two layers: WebhookEvent.dedupKey (a
// redelivered event never reaches processing at all) and
// reconcilePaymentPaid/Refunded (even if it did, flipping an
// already-'paid'/'refunded' payment again is a no-op).
export const receiveRazorpayWebhook = asyncHandler(async (req, res) => {
  const provider = getProvider('razorpay');
  if (!provider.verifyWebhookSignature(req)) {
    return res.status(401).json({ message: 'Invalid webhook signature' });
  }
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ message: 'Invalid webhook payload' });
  }

  const event = provider.parseWebhookEvent(req);
  if (!event.eventId) {
    return res.status(400).json({ message: 'Missing event id' });
  }

  let webhookEvent;
  try {
    webhookEvent = await prisma.webhookEvent.create({
      data: { provider: 'razorpay', eventType: event.type, payload: event.raw, dedupKey: `razorpay:${event.eventId}` },
    });
  } catch (err) {
    if (err.code === 'P2002') return res.status(200).json({ received: true, duplicate: true }); // already processed
    throw err;
  }

  try {
    const payment = event.orderId
      ? await prisma.payment.findFirst({ where: { providerOrderId: event.orderId } })
      : event.providerPaymentId
        ? await prisma.payment.findFirst({ where: { providerPaymentId: event.providerPaymentId } })
        : null;

    if (payment) {
      if (event.type === 'payment.captured') {
        await reconcilePaymentPaid(payment.id, event.providerPaymentId);
      } else if (event.type === 'payment.failed') {
        await reconcilePaymentFailed(payment.id, { errorCode: event.errorCode, errorMessage: event.errorDescription });
      } else if (event.type === 'refund.processed' || event.type === 'refund.created') {
        await reconcilePaymentRefunded(payment.id);
      }
      await recordPaymentEvent(payment.id, event);
    }
    // No matching payment (event for an order we have no record of) —
    // nothing to reconcile; still acknowledge so the provider doesn't retry.

    await prisma.webhookEvent.update({ where: { id: webhookEvent.id }, data: { processedAt: new Date() } });
  } catch (err) {
    // Left with processedAt = null — visible for inspection/replay rather
    // than silently lost. Still ack the webhook itself below so Razorpay
    // doesn't retry-storm us over one bad event.
    console.error('Razorpay webhook processing failed:', err);
  }

  res.status(200).json({ received: true });
});
