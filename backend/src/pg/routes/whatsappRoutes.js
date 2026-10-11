import { Router } from 'express';
import express from 'express';
import {
  createContact, listContacts, getContact, updateContactOptIn, listContactMessages,
  sendMessage, getMessage, getProviderStatus,
} from '../controllers/whatsappController.js';
import { verifyMetaWebhook, receiveMetaWebhook, receiveTwilioWebhook } from '../controllers/whatsappWebhookController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { attachActor } from '../utils/permissions.js';
import { whatsappSendLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Public — authenticated via provider signature (or Meta's handshake
// token), never a Zoheaca session. Must be registered before the
// requireAuth gate below.
router.get('/webhook/meta', verifyMetaWebhook);
router.post('/webhook/meta', receiveMetaWebhook);
// Twilio posts application/x-www-form-urlencoded, which the app-wide
// express.json() (see app.js) silently ignores (content-type mismatch —
// it just calls next() with req.body left empty). Without this, every
// real Twilio webhook would 200 "received: true" while parsing zero
// events — inbound messages and delivery-status updates would vanish
// with no error anywhere. Twilio's signature scheme is computed over the
// *parsed* field values (unlike Meta's raw-byte HMAC), so parsing here
// doesn't break verification — it's required for it.
router.post('/webhook/twilio', express.urlencoded({ extended: false }), receiveTwilioWebhook);

router.use(requireAuth);
router.get('/provider-status', requireRole('admin', 'hospital', 'staff'), getProviderStatus);

// Everything below requires being a genuine member of an organization —
// same attachActor pattern as hospital/org routes — so every contact and
// message a manager touches is implicitly scoped to their own org.
router.use(requireRole('hospital', 'staff'), attachActor());
router.post('/contacts', createContact);
router.get('/contacts', listContacts);
router.get('/contacts/:id', getContact);
router.patch('/contacts/:id/opt-in', updateContactOptIn);
router.get('/contacts/:id/messages', listContactMessages);
router.post('/messages', whatsappSendLimiter, sendMessage);
router.get('/messages/:id', getMessage);

export default router;
