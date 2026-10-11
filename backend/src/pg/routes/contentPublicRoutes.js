import { Router } from 'express';
import { listPublicContent } from '../controllers/contentController.js';

const router = Router();

// Public, no auth — published content only (enforced in the controller).
router.get('/public', listPublicContent);

export default router;
