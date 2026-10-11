import { Router } from 'express';
import {
  createOrder, verifyPayment, getPayment, listMyPayments,
  listOrganizationPayments, getPaymentEvents, refundPayment,
} from '../controllers/paymentController.js';
import { receiveRazorpayWebhook } from '../controllers/paymentWebhookController.js';
import { requireAuth, requireRole, requireFeature } from '../middleware/auth.js';
import { attachActor } from '../utils/permissions.js';
import { paymentLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Public — authenticated via provider signature, not a Zoheaca session.
// Must be registered before the requireAuth gate below.
router.post('/webhook/razorpay', receiveRazorpayWebhook);

router.use(requireAuth);

// Patient-side: create/verify an order for their own invoice. Gated by
// the existing 'billing' feature restriction, same as the Mongo-side
// invoice endpoints.
router.post('/orders', requireRole('patient'), requireFeature('billing'), paymentLimiter, createOrder);
router.post('/:id/verify', requireRole('patient'), requireFeature('billing'), paymentLimiter, verifyPayment);
router.get('/mine', requireRole('patient'), listMyPayments);

// Ownership (patient self, org member, or admin) checked inside.
router.get('/:id', getPayment);
router.get('/:id/events', getPaymentEvents);

// Org-side: reconciliation view + refunds, scoped to the caller's own org.
router.get('/', requireRole('hospital', 'staff'), attachActor(), listOrganizationPayments);
router.post('/:id/refund', requireRole('hospital', 'staff'), requireFeature('billing'), attachActor(), paymentLimiter, refundPayment);

export default router;
