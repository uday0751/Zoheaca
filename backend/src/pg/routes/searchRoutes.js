import { Router } from 'express';
import { listDiscoveryCities, searchDoctors, searchHospitals, searchLabs, searchTests } from '../controllers/searchController.js';

// Entirely public (unauthenticated) — this is the Home page's provider
// discovery search. No requireAuth/requireRole anywhere in this file.
const router = Router();

router.get('/cities', listDiscoveryCities);
router.get('/doctors', searchDoctors);
router.get('/hospitals', searchHospitals);
router.get('/labs', searchLabs);
router.get('/tests', searchTests);

export default router;
