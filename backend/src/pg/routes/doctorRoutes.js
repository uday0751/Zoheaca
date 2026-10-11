import { Router } from 'express';
import {
  listDoctors, getDoctor, getOwnProfile, upsertOwnProfile, updateOwnStatus,
  getAvailability, listMyPatients, getMyPatientDetail,
  listMyRecentPrescriptions, listMyRecentDocuments, getMyEarnings,
} from '../controllers/doctorController.js';
import { requireAuth, requireRole, requireFeature } from '../middleware/auth.js';

const router = Router();

router.get('/', listDoctors); // public
router.get('/profile/me', requireAuth, requireRole('doctor'), getOwnProfile);
router.put('/profile/me', requireAuth, requireRole('doctor'), requireFeature('profile_management'), upsertOwnProfile);
router.patch('/profile/status', requireAuth, requireRole('doctor'), requireFeature('profile_management'), updateOwnStatus);
// Literal paths before /:id, or Express would swallow them as an id.
router.get('/patients', requireAuth, requireRole('doctor'), listMyPatients);
router.get('/patients/:patientId', requireAuth, requireRole('doctor'), getMyPatientDetail);
router.get('/me/prescriptions/recent', requireAuth, requireRole('doctor'), listMyRecentPrescriptions);
router.get('/me/documents/recent', requireAuth, requireRole('doctor'), listMyRecentDocuments);
router.get('/me/earnings', requireAuth, requireRole('doctor'), getMyEarnings);
router.get('/:id/availability', getAvailability); // public
router.get('/:id', getDoctor); // public

export default router;
