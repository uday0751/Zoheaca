import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getProvider } from '../services/whatsapp/index.js';
import { notifyOrganization } from '../services/notifications/index.js';

// Meta's one-time GET handshake when the webhook URL is registered in the
// Meta App dashboard.
export const verifyMetaWebhook = (req, res) => {
  const provider = getProvider('meta');
  if (provider.verifyWebhookHandshake(req.query)) {
    return res.status(200).send(req.query['hub.challenge']);
  }
  res.status(403).json({ message: 'Verification failed' });
};

async function applyStatusUpdate(providerName, event) {
  if (!event.providerMessageId) return;
  const record = await prisma.whatsAppMessageMap.findUnique({
    where: { provider_providerMessageId: { provider: providerName, providerMessageId: event.providerMessageId } },
  });
  if (!record) return; // a status update for a message we have no record of — nothing to reconcile
  await prisma.whatsAppMessageMap.update({
    where: { id: record.id },
    data: { status: event.status, errorCode: event.errorCode || null, errorMessage: event.errorMessage || null },
  });
}

async function applyIncomingMessage(providerName, event) {
  if (!event.from) return;
  let contact = await prisma.whatsAppContact.findUnique({ where: { phoneE164: event.from } });
  if (!contact) {
    // Unknown number reaching out first — recorded unassigned; an org
    // "claims" it later via POST /contacts once they recognize the sender.
    contact = await prisma.whatsAppContact.create({
      data: { phoneE164: event.from, optInStatus: 'opted_in', lastInteractionAt: new Date() },
    });
  } else {
    await prisma.whatsAppContact.update({
      where: { id: contact.id },
      data: { lastInteractionAt: new Date(), optInStatus: contact.optInStatus === 'opted_out' ? contact.optInStatus : 'opted_in' },
    });
  }

  await prisma.whatsAppMessageMap.create({
    data: {
      contactId: contact.id, organizationId: contact.organizationId, provider: providerName,
      providerMessageId: event.providerMessageId, direction: 'inbound', sender: event.from, recipient: event.to || '',
      body: event.body, status: 'delivered', rawPayload: event.raw,
    },
  });

  if (contact.organizationId) {
    notifyOrganization(contact.organizationId, {
      type: 'new_whatsapp_message', category: 'message', priority: 'normal',
      title: `New WhatsApp message from ${contact.displayName || event.from}`,
      message: (event.body || '(no text)').slice(0, 140),
      entityType: 'whatsapp_contact', entityId: contact.id, actionUrl: '/whatsapp',
    }).catch((err) => console.error('WhatsApp inbound notification failed:', err));
  }
}

// Idempotency: WebhookEvent.dedupKey has a unique constraint. A duplicate
// delivery (the provider retries because we didn't ack in time, or sends
// the same event twice) hits that constraint on the second `create` and
// is skipped — no double-processing, no double notification.
async function handleIncomingWebhook(providerName, req, res) {
  const provider = getProvider(providerName);
  if (!provider.verifyWebhookSignature(req)) {
    return res.status(401).json({ message: 'Invalid webhook signature' });
  }
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ message: 'Invalid webhook payload' });
  }

  const events = provider.parseWebhookEvents(req.body);
  for (const event of events) {
    if (!event.providerMessageId) continue; // can't dedupe or reconcile without an id — skip rather than guess
    const dedupKey = `${providerName}:${event.kind}:${event.providerMessageId}:${event.status || ''}`;

    let webhookEvent;
    try {
      webhookEvent = await prisma.webhookEvent.create({
        data: { provider: providerName, eventType: event.kind, payload: event.raw, dedupKey },
      });
    } catch (err) {
      if (err.code === 'P2002') continue; // already processed
      throw err;
    }

    try {
      if (event.kind === 'status') await applyStatusUpdate(providerName, event);
      else if (event.kind === 'message') await applyIncomingMessage(providerName, event);
      await prisma.webhookEvent.update({ where: { id: webhookEvent.id }, data: { processedAt: new Date() } });
    } catch (err) {
      // Left with processedAt = null — visible for inspection/replay
      // rather than silently lost, but the webhook itself is still acked
      // below so the provider doesn't retry-storm us over one bad event.
      console.error('Webhook event processing failed:', err);
    }
  }

  res.status(200).json({ received: true });
}

export const receiveMetaWebhook = asyncHandler((req, res) => handleIncomingWebhook('meta', req, res));
export const receiveTwilioWebhook = asyncHandler((req, res) => handleIncomingWebhook('twilio', req, res));
