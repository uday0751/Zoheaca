import { Router } from 'express';
import { listSystemSettings, upsertSystemSetting, listFeatureFlags, upsertFeatureFlag } from '../controllers/settingsController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/settings', listSystemSettings);
router.put('/settings/:key', upsertSystemSetting);
router.get('/feature-flags', listFeatureFlags);
router.put('/feature-flags/:key', upsertFeatureFlag);

export default router;
