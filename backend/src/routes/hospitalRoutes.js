import { Router } from 'express';
import {
  createDoctor,
  listHospitalDoctors,
  createStaff,
  listHospitalStaff,
  getStaffActivity,
  getHospitalActivity,
  listHospitalAppointments,
  assignAppointmentDoctor,
  acceptAppointment,
  rejectAppointment,
  blockAppointment,
} from '../controllers/hospitalController.js';
import { requireAuth, requireFeature } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

// Staff accounts share this namespace with the hospital owner login; each
// controller checks the specific permission a staff member needs.
router.use(requireAuth, requireRole('hospital', 'staff'));

router.post('/doctors', requireFeature('user_management'), createDoctor);
router.get('/doctors', listHospitalDoctors);
router.post('/staff', requireFeature('user_management'), createStaff);
router.get('/staff', listHospitalStaff);
router.get('/staff/:id/activity', getStaffActivity);
router.get('/activity', getHospitalActivity);
router.get('/appointments', listHospitalAppointments);
router.patch('/appointments/:id/assign', requireFeature('appointment_management'), assignAppointmentDoctor);
router.patch('/appointments/:id/accept', requireFeature('appointment_management'), acceptAppointment);
router.patch('/appointments/:id/reject', requireFeature('appointment_management'), rejectAppointment);
router.patch('/appointments/:id/block', requireFeature('appointment_management'), blockAppointment);

export default router;
