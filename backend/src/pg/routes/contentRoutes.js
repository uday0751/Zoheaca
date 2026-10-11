import { Router } from 'express';
import { listAdminContent, createAdminContent, updateAdminContent, archiveAdminContent } from '../controllers/contentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/content', listAdminContent);
router.post('/content', createAdminContent);
router.patch('/content/:id', updateAdminContent);
router.delete('/content/:id', archiveAdminContent);

export default router;
