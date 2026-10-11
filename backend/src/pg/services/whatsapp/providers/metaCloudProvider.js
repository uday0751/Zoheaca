import crypto from 'crypto';

const API_VERSION = 'v20.0';

function isConfigured() {
  return Boolean(process.env.META_WHATSAPP_ACCESS_TOKEN && process.env.META_WHATSAPP_PHONE_NUMBER_ID);
}

// A real Meta Cloud API call, wired up for whenever credentials exist.
// Never pretends to succeed when they don't — the caller always gets an
// honest { status: 'failed', errorMessage } back, tracked into
// notification_deliveries-style records the same way every other
// unconfigured channel in this app behaves (see emailChannel.js).
async function sendMessage({ to, body, templateName, languageCode }) {
  if (!isConfigured()) {
    return {
      status: 'failed', errorCode: 'PROVIDER_NOT_CONFIGURED',
      errorMessage: 'Meta WhatsApp Cloud API is not configured (set META_WHATSAPP_ACCESS_TOKEN and META_WHATSAPP_PHONE_NUMBER_ID).',
    };
  }

  const phoneNumberId = process.env.META_WHATSAPP_PHONE_NUMBER_ID;
  const url = `https://graph.facebook.com/${API_VERSION}/${phoneNumberId}/messages`;
  const payload = templateName
    ? { messaging_product: 'whatsapp', to, type: 'template', template: { name: templateName, language: { code: languageCode || 'en_US' } } }
    : { messaging_product: 'whatsapp', to, type: 'text', text: { body } };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.META_WHATSAPP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return { status: 'failed', errorCode: data.error?.code?.toString(), errorMessage: data.error?.message || 'Meta API request failed' };
    }
    return { status: 'sent', providerMessageId: data.messages?.[0]?.id };
  } catch (err) {
    return { status: 'failed', errorCode: 'NETWORK_ERROR', errorMessage: err.message };
  }
}

// X-Hub-Signature-256 = HMAC-SHA256(app secret, raw request body). Needs
// the untouched byte buffer, not the parsed JSON — see app.js's
// express.json({ verify }) capturing req.rawBody for this exact purpose.
function verifyWebhookSignature(req) {
  const secret = process.env.META_APP_SECRET;
  const signatureHeader = req.headers['x-hub-signature-256'];
  if (!secret || !signatureHeader || !req.rawBody) return false;

  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false; // different lengths etc. — definitely not a match
  }
}

// Meta's one-time GET handshake when registering the webhook URL.
function verifyWebhookHandshake(query) {
  return Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN)
    && query['hub.mode'] === 'subscribe'
    && query['hub.verify_token'] === process.env.META_WEBHOOK_VERIFY_TOKEN;
}

// Normalizes Meta's nested entry/changes/value payload into a flat list
// of events this service understands — messages and status updates alike
// — so the webhook handler never has to know provider-specific shapes.
function parseWebhookEvents(payload) {
  const events = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry.changes || []) {
      const value = change.value || {};
      for (const msg of value.messages || []) {
        events.push({
          kind: 'message', providerMessageId: msg.id, from: msg.from, to: value.metadata?.display_phone_number,
          body: msg.text?.body || '', raw: msg,
        });
      }
      for (const status of value.statuses || []) {
        events.push({
          kind: 'status', providerMessageId: status.id, status: status.status,
          errorCode: status.errors?.[0]?.code?.toString(), errorMessage: status.errors?.[0]?.title, raw: status,
        });
      }
    }
  }
  return events;
}

export const metaCloudProvider = {
  name: 'meta',
  isConfigured,
  sendMessage,
  verifyWebhookSignature,
  verifyWebhookHandshake,
  parseWebhookEvents,
};
