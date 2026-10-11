import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getProvider, isWithinServiceWindow } from '../services/whatsapp/index.js';

const PHONE_RE = /^\+[1-9]\d{6,14}$/; // E.164

export const getProviderStatus = asyncHandler(async (req, res) => {
  // Reports only whether credentials are present — never the credentials
  // themselves. Safe for any authenticated ops role to check readiness.
  const provider = getProvider();
  res.json({ provider: provider.name, configured: provider.isConfigured() });
});

// Creating a contact always scopes it to the caller's own organization —
// there is no client-suppliable organizationId, closing off the obvious
// spoofing vector. Re-registering an existing (unassigned) phone number
// lets an org "claim" a contact that first appeared via an inbound
// message from an unknown number.
export const createContact = asyncHandler(async (req, res) => {
  const { phoneE164, userId, displayName } = req.body;
  if (!phoneE164 || !PHONE_RE.test(phoneE164)) {
    return res.status(400).json({ message: 'phoneE164 must be a valid E.164 phone number (e.g. +14155552671)' });
  }
  if (userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: 'User not found' });
  }

  const existing = await prisma.whatsAppContact.findUnique({ where: { phoneE164 } });
  if (existing) {
    if (existing.organizationId && existing.organizationId !== req.orgActor.organizationId) {
      return res.status(409).json({ message: 'This phone number is already registered to another organization' });
    }
    const updated = await prisma.whatsAppContact.update({
      where: { id: existing.id },
      data: {
        organizationId: req.orgActor.organizationId,
        userId: userId !== undefined ? userId : existing.userId,
        displayName: displayName !== undefined ? displayName : existing.displayName,
      },
    });
    return res.status(200).json({ contact: updated, claimed: !existing.organizationId });
  }

  const contact = await prisma.whatsAppContact.create({
    data: { organizationId: req.orgActor.organizationId, userId: userId || null, displayName: displayName || '', phoneE164 },
  });
  res.status(201).json({ contact });
});

export const listContacts = asyncHandler(async (req, res) => {
  const contacts = await prisma.whatsAppContact.findMany({
    where: { organizationId: req.orgActor.organizationId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ contacts });
});

// Ownership: a contact belonging to another org (or no org at all) 404s —
// "not found" rather than "forbidden" so a manager can't fingerprint
// which phone numbers exist elsewhere by trying ids.
async function loadOrgContact(req) {
  const contact = await prisma.whatsAppContact.findUnique({ where: { id: req.params.id } });
  if (!contact || contact.organizationId !== req.orgActor.organizationId) {
    const err = new Error('Contact not found');
    err.status = 404;
    throw err;
  }
  return contact;
}

export const getContact = asyncHandler(async (req, res) => {
  let contact;
  try {
    contact = await loadOrgContact(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  res.json({ contact });
});

export const updateContactOptIn = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['opted_in', 'opted_out', 'pending'].includes(status)) {
    return res.status(400).json({ message: 'status must be one of: opted_in, opted_out, pending' });
  }
  let contact;
  try {
    contact = await loadOrgContact(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  const updated = await prisma.whatsAppContact.update({
    where: { id: contact.id },
    data: { optInStatus: status, optedInAt: status === 'opted_in' ? new Date() : contact.optedInAt },
  });
  res.json({ contact: updated });
});

export const listContactMessages = asyncHandler(async (req, res) => {
  let contact;
  try {
    contact = await loadOrgContact(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const messages = await prisma.whatsAppMessageMap.findMany({ where: { contactId: contact.id }, orderBy: { createdAt: 'desc' } });
  res.json({ messages });
});

export const getMessage = asyncHandler(async (req, res) => {
  const message = await prisma.whatsAppMessageMap.findUnique({ where: { id: req.params.id } });
  if (!message || message.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Message not found' });
  }
  res.json({ message });
});

// The whole point of this endpoint: never claim success the provider
// didn't actually deliver, always record exactly one attempt per logical
// request (clientRequestId), and enforce WhatsApp's own rules (opt-in,
// 24-hour window, approved templates) before ever calling out.
export const sendMessage = asyncHandler(async (req, res) => {
  const { contactId, body, templateName, clientRequestId } = req.body;
  if (!contactId) return res.status(400).json({ message: 'contactId is required' });
  if (Boolean(body) === Boolean(templateName)) {
    return res.status(400).json({ message: 'Provide exactly one of body (free-form) or templateName (template message)' });
  }

  if (clientRequestId) {
    const existing = await prisma.whatsAppMessageMap.findUnique({ where: { clientRequestId } });
    if (existing) return res.status(200).json({ message: existing, deduplicated: true });
  }

  const contact = await prisma.whatsAppContact.findUnique({ where: { id: contactId } });
  if (!contact || contact.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Contact not found' });
  }
  if (contact.optInStatus !== 'opted_in') {
    return res.status(403).json({ message: 'Contact has not opted in to WhatsApp messaging' });
  }

  let languageCode;
  if (templateName) {
    const template = await prisma.whatsAppTemplate.findUnique({ where: { name: templateName } });
    if (!template || !template.isApproved) {
      return res.status(400).json({ message: `Template "${templateName}" is not registered or not approved` });
    }
    languageCode = template.language;
  } else if (!isWithinServiceWindow(contact.lastInteractionAt)) {
    return res.status(400).json({
      message: 'Outside the 24-hour customer service window — this contact has not messaged in the last 24 hours. Use an approved template instead.',
    });
  }

  const provider = getProvider();
  const senderNumber = provider.name === 'meta'
    ? (process.env.META_WHATSAPP_DISPLAY_NUMBER || 'unconfigured')
    : (process.env.TWILIO_WHATSAPP_FROM || 'unconfigured');

  // Row exists (status 'queued') before the provider call — a crash mid-call
  // still leaves a record for reconciliation/audit rather than silently
  // dropping the attempt.
  const record = await prisma.whatsAppMessageMap.create({
    data: {
      contactId: contact.id, organizationId: req.orgActor.organizationId, initiatedById: req.user.id,
      provider: provider.name, direction: 'outbound', sender: senderNumber, recipient: contact.phoneE164,
      body: body || null, templateName: templateName || null, clientRequestId: clientRequestId || null, status: 'queued',
    },
  });

  const result = await provider.sendMessage({ to: contact.phoneE164, body, templateName, languageCode });

  const updated = await prisma.whatsAppMessageMap.update({
    where: { id: record.id },
    data: {
      status: result.status,
      providerMessageId: result.providerMessageId || null,
      errorCode: result.errorCode || null,
      errorMessage: result.errorMessage || null,
    },
  });

  res.status(201).json({ message: updated });
});
