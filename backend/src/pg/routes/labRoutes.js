import { Router } from 'express';
import {
  listLabTests, getLabTest,
  createLabBooking, listMyLabBookings, listOrganizationLabBookings,
  getLabBooking, updateLabBookingStatus, updateLabBookingResult,
} from '../controllers/labController.js';
import { requireAuth, requireRole, requireFeature } from '../middleware/auth.js';
import { attachActor } from '../utils/permissions.js';

const router = Router();

// Public — a lab test's name/category/price is the same class of
// non-sensitive data as a public doctor listing (see listDoctors).
router.get('/catalog', listLabTests);
router.get('/catalog/:id', getLabTest);

router.use(requireAuth);

// Literal paths registered before the dynamic /bookings/:id so they are
// never shadowed by it (see the route-ordering bug already fixed once
// this phase in orgRoutes.js).
router.post('/bookings', requireRole('patient'), requireFeature('medical_records'), createLabBooking);
router.get('/bookings/mine', requireRole('patient'), listMyLabBookings);
router.get('/bookings', requireRole('hospital', 'staff'), attachActor(), listOrganizationLabBookings);
router.get('/bookings/:id', getLabBooking); // ownership checked inside
router.patch('/bookings/:id/status', updateLabBookingStatus); // ownership checked inside
router.put('/bookings/:id/result', requireRole('hospital', 'staff'), attachActor(), updateLabBookingResult);

export default router;
