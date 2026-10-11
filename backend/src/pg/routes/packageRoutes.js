import { Router } from 'express';
import {
  listHealthPackages, getHealthPackage,
  createHealthPackage, updateHealthPackage, deactivateHealthPackage,
  bookHealthPackage, listMyHealthPackageBookings,
} from '../controllers/packageController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Public — same class of non-sensitive data as the lab-test catalog.
router.get('/', listHealthPackages);
router.get('/:id', getHealthPackage);

router.use(requireAuth);

router.post('/', requireRole('admin', 'hospital'), createHealthPackage);
router.patch('/:id', requireRole('admin', 'hospital'), updateHealthPackage);
router.patch('/:id/deactivate', requireRole('admin', 'hospital'), deactivateHealthPackage);
router.post('/:id/book', requireRole('patient'), bookHealthPackage);
router.get('/bookings/mine', requireRole('patient'), listMyHealthPackageBookings);

export default router;
