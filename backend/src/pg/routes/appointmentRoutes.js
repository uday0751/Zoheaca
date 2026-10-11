import { Router } from 'express';
import {
  bookAppointment, myAppointments, getAppointmentDetail,
  updateStatus, rescheduleAppointment, getAppointmentHistory,
  upsertConsultation, getConsultation, upsertInvoice, getInvoice,
} from '../controllers/appointmentController.js';
import { requireAuth, requireRole, requireFeature } from '../middleware/auth.js';

const router = Router();

router.post('/', requireAuth, requireRole('patient'), requireFeature('appointment_booking'), bookAppointment);
router.get('/mine', requireAuth, requireRole('patient', 'doctor'), myAppointments);
router.get('/:id', requireAuth, getAppointmentDetail); // ownership checked inside
router.patch('/:id/status', requireAuth, requireRole('patient', 'doctor'), requireFeature('appointment_management'), updateStatus);
router.patch('/:id/reschedule', requireAuth, requireRole('patient'), requireFeature('appointment_management'), rescheduleAppointment);
router.get('/:id/history', requireAuth, getAppointmentHistory); // ownership checked inside
router.put('/:id/consultation', requireAuth, requireRole('doctor'), requireFeature('appointment_management'), upsertConsultation);
router.get('/:id/consultation', requireAuth, getConsultation); // ownership checked inside
router.put('/:id/invoice', requireAuth, requireRole('doctor'), requireFeature('appointment_management'), upsertInvoice);
router.get('/:id/invoice', requireAuth, getInvoice); // ownership checked inside

export default router;
