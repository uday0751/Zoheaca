import { Router } from 'express';
import { getUserProfile } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/:id/profile', requireAuth, getUserProfile);

export default router;
