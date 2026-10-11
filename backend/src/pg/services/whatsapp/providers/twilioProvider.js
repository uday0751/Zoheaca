import crypto from 'crypto';

function isConfigured() {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM);
}

async function sendMessage({ to, body, templateName }) {
  if (!isConfigured()) {
    return {
      status: 'failed', errorCode: 'PROVIDER_NOT_CONFIGURED',
      errorMessage: 'Twilio WhatsApp is not configured (set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM).',
    };
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
  // A production integration sends templates via a pre-approved Content
  // SID; kept here as a labeled body so the abstraction's call shape
  // matches Meta's without requiring real Content SIDs to demo.
  const params = new URLSearchParams({
    From: `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
    To: `whatsapp:${to}`,
    Body: body || `[template:${templateName}]`,
  });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });
    const data = await res.json();
    if (!res.ok) {
      return { status: 'failed', errorCode: data.code?.toString(), errorMessage: data.message || 'Twilio API request failed' };
    }
    return { status: 'sent', providerMessageId: data.sid };
  } catch (err) {
    return { status: 'failed', errorCode: 'NETWORK_ERROR', errorMessage: err.message };
  }
}

// Twilio's documented signature algorithm: HMAC-SHA1(auth token, full URL
// + sorted concatenated "key value" pairs from the POST body), base64.
// Applied to the parsed body's own fields so the check is faithful to the
// real algorithm without depending on form-urlencoded transport, which
// this deployment doesn't otherwise parse.
function verifyWebhookSignature(req) {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const signatureHeader = req.headers['x-twilio-signature'];
  if (!authToken || !signatureHeader) return false;

  const fullUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  const body = req.body || {};
  const sortedKeys = Object.keys(body).sort();
  const data = sortedKeys.reduce((acc, key) => acc + key + body[key], fullUrl);
  const expected = crypto.createHmac('sha1', authToken).update(data).digest('base64');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}

function stripWhatsappPrefix(value) {
  return typeof value === 'string' ? value.replace(/^whatsapp:/, '') : value;
}

function mapTwilioStatus(status) {
  const map = { queued: 'queued', sent: 'sent', delivered: 'delivered', read: 'read', failed: 'failed', undelivered: 'failed' };
  return map[status] || 'queued';
}

function parseWebhookEvents(payload) {
  const events = [];
  if (!payload) return events;
  if (payload.MessageStatus || payload.SmsStatus) {
    events.push({
      kind: 'status', providerMessageId: payload.MessageSid || payload.SmsSid,
      status: mapTwilioStatus(payload.MessageStatus || payload.SmsStatus), raw: payload,
    });
  } else if (payload.Body !== undefined) {
    events.push({
      kind: 'message', providerMessageId: payload.MessageSid || payload.SmsSid,
      from: stripWhatsappPrefix(payload.From), to: stripWhatsappPrefix(payload.To),
      body: payload.Body || '', raw: payload,
    });
  }
  return events;
}

export const twilioProvider = {
  name: 'twilio',
  isConfigured,
  sendMessage,
  verifyWebhookSignature,
  verifyWebhookHandshake: () => false, // Twilio has no GET handshake step, unlike Meta
  parseWebhookEvents,
};
