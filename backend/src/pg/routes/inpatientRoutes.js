import { Router } from 'express';
import {
  listWards, createWard, addBed, setBedStatus, getBedAvailability,
  admitPatient, transferAdmission, dischargePatient, listAdmissions, getAdmission,
  checkIn, updateQueueStatus, getQueue,
} from '../controllers/inpatientController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { attachActor } from '../utils/permissions.js';

const router = Router();

router.use(requireAuth, requireRole('hospital', 'staff'), attachActor());

router.get('/wards', listWards);
router.post('/wards', createWard);
router.post('/wards/:id/beds', addBed);
router.patch('/beds/:id/status', setBedStatus);
router.get('/beds/availability', getBedAvailability);

router.post('/admissions', admitPatient);
router.get('/admissions', listAdmissions);
router.get('/admissions/:id', getAdmission);
router.patch('/admissions/:id/transfer', transferAdmission);
router.patch('/admissions/:id/discharge', dischargePatient);

router.post('/reception/checkin', checkIn);
router.get('/reception/queue', getQueue);
router.patch('/reception/:id/status', updateQueueStatus);

export default router;
