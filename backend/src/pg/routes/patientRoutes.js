import { Router } from 'express';
import { getMyProfile, updateMyProfile, getPatientProfileById } from '../controllers/patientController.js';
import { requireAuth, requireRole, requireFeature } from '../middleware/auth.js';

const router = Router();

router.get('/me', requireAuth, requireRole('patient'), getMyProfile);
router.put('/me', requireAuth, requireRole('patient'), requireFeature('profile_management'), updateMyProfile);
router.get('/:id', requireAuth, getPatientProfileById); // ownership checked inside (self or admin)

export default router;
