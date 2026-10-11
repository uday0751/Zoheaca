import { Router } from 'express';
import {
  createPublicTicket, createHospitalTicket, listMyTickets, getTicket, replyToTicket,
  listAllTickets, updateTicketAsAdmin,
} from '../controllers/supportController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { attachActor } from '../utils/permissions.js';
import { supportTicketLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Public — no auth required. Optionally attaches a real caller identity if
// a valid bearer token is present (see tryResolveUser in the controller).
router.post('/tickets', supportTicketLimiter, createPublicTicket);

router.post('/tickets/hospital', requireAuth, requireRole('hospital', 'staff'), attachActor(), createHospitalTicket);
router.get('/tickets/mine', requireAuth, listMyTickets);
router.get('/tickets/:id', requireAuth, getTicket); // ownership checked inside
router.post('/tickets/:id/replies', requireAuth, replyToTicket); // ownership checked inside

// Admin-only ticket management, kept in this file (not adminRoutes.js) to
// avoid touching a file another workstream owns this phase.
router.get('/admin/tickets', requireAuth, requireRole('admin'), listAllTickets);
router.patch('/admin/tickets/:id', requireAuth, requireRole('admin'), updateTicketAsAdmin);

export default router;
