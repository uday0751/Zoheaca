import crypto from 'crypto';

function isConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function authHeader() {
  return 'Basic ' + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
}

// A real Razorpay Orders API call, wired up for whenever credentials
// exist. Never pretends to succeed when they don't — same honesty
// contract as every other provider in this app (see whatsapp/*).
async function createOrder({ amount, currency, receipt }) {
  if (!isConfigured()) {
    return { status: 'failed', errorCode: 'PROVIDER_NOT_CONFIGURED', errorMessage: 'Razorpay is not configured (set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET).' };
  }
  // Razorpay amounts are in the smallest currency unit (paise for INR).
  const amountInSubunits = Math.round(Number(amount) * 100);
  try {
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: amountInSubunits, currency, receipt }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { status: 'failed', errorCode: data.error?.code, errorMessage: data.error?.description || 'Razorpay order creation failed' };
    }
    return { status: 'created', providerOrderId: data.id };
  } catch (err) {
    return { status: 'failed', errorCode: 'NETWORK_ERROR', errorMessage: err.message };
  }
}

async function createRefund({ providerPaymentId, amount }) {
  if (!isConfigured()) {
    return { status: 'failed', errorCode: 'PROVIDER_NOT_CONFIGURED', errorMessage: 'Razorpay is not configured (set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET).' };
  }
  const body = amount != null ? { amount: Math.round(Number(amount) * 100) } : {};
  try {
    const res = await fetch(`https://api.razorpay.com/v1/payments/${providerPaymentId}/refund`, {
      method: 'POST',
      headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      return { status: 'failed', errorCode: data.error?.code, errorMessage: data.error?.description || 'Razorpay refund failed' };
    }
    return { status: 'refunded', providerRefundId: data.id };
  } catch (err) {
    return { status: 'failed', errorCode: 'NETWORK_ERROR', errorMessage: err.message };
  }
}

// Razorpay's documented checkout-callback verification:
// HMAC-SHA256(key_secret, "order_id|payment_id"). This is cryptographic
// proof the signature could only have been produced by Razorpay — the
// entire reason a raw client claim of "I paid" is never trusted on its
// own. Used by the /verify endpoint; the webhook is the second,
// independent confirmation path.
function verifyCheckoutSignature({ orderId, paymentId, signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false; // different lengths etc. — definitely not a match
  }
}

// X-Razorpay-Signature = HMAC-SHA256(webhook secret, raw request body).
// Needs the untouched byte buffer — see app.js's express.json({ verify })
// capturing req.rawBody, shared with the Phase 9 WhatsApp webhooks.
function verifyWebhookSignature(req) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signatureHeader = req.headers['x-razorpay-signature'];
  if (!secret || !signatureHeader || !req.rawBody) return false;
  const expected = crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}

// Normalizes Razorpay's webhook payload into the one shape this service
// understands. Razorpay sends an X-Razorpay-Event-Id header for exactly
// this purpose (webhook idempotency) — fall back to a constructed key
// only if it's ever missing.
function parseWebhookEvent(req) {
  const payload = req.body || {};
  const paymentEntity = payload.payload?.payment?.entity;
  const refundEntity = payload.payload?.refund?.entity;
  const entity = paymentEntity || refundEntity || {};
  const eventId = req.headers['x-razorpay-event-id'] || `${payload.event}:${entity.id}`;
  // entity.id means different things depending on which entity fired the
  // event: for a payment event it IS the Razorpay payment id; for a
  // refund event it's the REFUND's own id, and the payment it's against
  // is refundEntity.payment_id instead. Using the wrong one here silently
  // fails to find the Payment row to reconcile.
  const providerPaymentId = paymentEntity ? paymentEntity.id : refundEntity?.payment_id;
  return {
    eventId, type: payload.event, orderId: entity.order_id, providerPaymentId,
    providerRefundId: refundEntity?.id,
    amount: entity.amount != null ? entity.amount / 100 : undefined,
    errorCode: entity.error_code, errorDescription: entity.error_description, raw: payload,
  };
}

export const razorpayProvider = {
  name: 'razorpay',
  isConfigured,
  createOrder,
  createRefund,
  verifyCheckoutSignature,
  verifyWebhookSignature,
  parseWebhookEvent,
};
