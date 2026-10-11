import { Router } from 'express';
import {
  createReview, listMyReviews, listPublicReviews, listReviewsForOwnDoctor,
  listAllReviewsAsAdmin, moderateReview,
} from '../controllers/reviewController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Public — must be registered before any auth-gated literal path collides.
router.get('/public', listPublicReviews);

router.post('/', requireAuth, requireRole('patient'), createReview);
router.get('/mine', requireAuth, requireRole('patient'), listMyReviews);
router.get('/for-doctor/me', requireAuth, requireRole('doctor'), listReviewsForOwnDoctor);

router.get('/admin', requireAuth, requireRole('admin'), listAllReviewsAsAdmin);
router.patch('/admin/:id', requireAuth, requireRole('admin'), moderateReview);

export default router;
