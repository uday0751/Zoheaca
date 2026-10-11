import { Router } from 'express';
import {
  createDoctor, affiliateDoctor, listHospitalDoctors,
  createStaff, listHospitalStaff, getStaffActivity, getHospitalActivity,
  listHospitalAppointments, acceptAppointment, rejectAppointment, blockAppointment,
  listHospitalAvailability, listHospitalInvoices, listHospitalConsultations,
  listHospitalPrescriptions, listHospitalPatients, getHospitalDashboardSummary,
} from '../controllers/hospitalController.js';
import { requireAuth, requireRole, requireFeature } from '../middleware/auth.js';
import { attachActor, requirePermission } from '../utils/permissions.js';

const router = Router();

router.use(requireAuth, requireRole('hospital', 'staff'), attachActor());

router.post('/doctors', requireFeature('user_management'), requirePermission('manage_doctors'), createDoctor);
router.post('/doctors/:id/affiliations', requireFeature('user_management'), requirePermission('manage_doctors'), affiliateDoctor);
router.get('/doctors', listHospitalDoctors);

router.post('/staff', requireFeature('user_management'), requirePermission('manage_staff'), createStaff);
router.get('/staff', requirePermission('manage_staff'), listHospitalStaff);
router.get('/staff/:id/activity', requirePermission('manage_staff'), getStaffActivity);
router.get('/activity', requirePermission('manage_staff'), getHospitalActivity);

router.get('/appointments', listHospitalAppointments);
router.patch('/appointments/:id/accept', requireFeature('appointment_management'), requirePermission('accept_appointment'), acceptAppointment);
router.patch('/appointments/:id/reject', requireFeature('appointment_management'), requirePermission('reject_appointment'), rejectAppointment);
router.patch('/appointments/:id/block', requireFeature('appointment_management'), requirePermission('block_appointment'), blockAppointment);

router.get('/availability', listHospitalAvailability);
router.get('/billing', listHospitalInvoices);
router.get('/consultations', listHospitalConsultations);
router.get('/prescriptions', listHospitalPrescriptions);
router.get('/patients', listHospitalPatients);
router.get('/dashboard', getHospitalDashboardSummary);

export default router;
