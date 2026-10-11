import { Router } from 'express';
import {
  createFamilyRelationship, listMyFamilyRelationships,
  acceptFamilyRelationship, revokeFamilyRelationship,
} from '../controllers/familyController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/relationships', createFamilyRelationship);
router.get('/relationships/mine', listMyFamilyRelationships);
router.patch('/relationships/:id/accept', acceptFamilyRelationship);
router.patch('/relationships/:id/revoke', revokeFamilyRelationship);

export default router;
