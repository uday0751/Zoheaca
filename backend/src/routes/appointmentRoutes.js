import { Router } from 'express';
import {
  bookAppointment,
  myAppointments,
  updateStatus,
  updateConsultation,
  addAttachment,
  viewAttachment,
  deleteAttachment,
  saveInvoice,
  updateInvoiceStatus,
} from '../controllers/appointmentController.js';
import { requireAuth, requireFeature } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.post('/', requireAuth, requireRole('patient'), requireFeature('appointment_booking'), bookAppointment);
router.get('/mine', requireAuth, requireRole('patient', 'doctor'), myAppointments);
router.patch('/:id/status', requireAuth, requireRole('patient', 'doctor'), requireFeature('appointment_management'), updateStatus);

router.patch('/:id/consultation', requireAuth, requireRole('doctor'), requireFeature('appointment_management'), updateConsultation);

router.post('/:id/attachments', requireAuth, requireRole('doctor'), requireFeature('appointment_management'), upload.single('file'), addAttachment);
// Ownership (patient/doctor/hospital/staff/admin) is enforced inside the controller.
router.get('/:id/attachments/:attachmentId/file', requireAuth, viewAttachment);
router.delete('/:id/attachments/:attachmentId', requireAuth, requireRole('doctor'), requireFeature('appointment_management'), deleteAttachment);

router.put('/:id/invoice', requireAuth, requireRole('doctor'), requireFeature('billing'), saveInvoice);
router.patch('/:id/invoice/status', requireAuth, requireRole('doctor'), requireFeature('billing'), updateInvoiceStatus);

export default router;
