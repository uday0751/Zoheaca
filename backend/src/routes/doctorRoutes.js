import { Router } from 'express';
import {
  listDoctors,
  getDoctor,
  upsertOwnProfile,
  getOwnProfile,
  updateOwnStatus,
  listMyPatients,
  getMyPatientDetail,
} from '../controllers/doctorController.js';
import { requireAuth, requireFeature } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.get('/', listDoctors);
router.get('/profile/me', requireAuth, requireRole('doctor'), getOwnProfile);
router.post('/profile', requireAuth, requireRole('doctor'), requireFeature('profile_management'), upsertOwnProfile);
router.patch('/profile/status', requireAuth, requireRole('doctor'), requireFeature('profile_management'), updateOwnStatus);
router.get('/patients', requireAuth, requireRole('doctor'), listMyPatients);
router.get('/patients/:patientId', requireAuth, requireRole('doctor'), getMyPatientDetail);
router.get('/:id', getDoctor);

export default router;
