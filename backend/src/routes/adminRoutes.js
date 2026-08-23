import { Router } from 'express';
import {
  createHospital, getGrowthAnalytics, getLocationAnalytics, getOverview, getUserDetail,
  listAdminAuditLogs, listAllAppointments, listHospitals, listSecurityEvents, listUnverifiedDoctors,
  listUsers, reviewSecurityEvent, runRiskDetection, updateUserAccess, verifyDoctor,
} from '../controllers/adminController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));
router.get('/overview', getOverview);
router.get('/users', listUsers);
router.get('/users/:id', getUserDetail);
router.patch('/users/:id/access', updateUserAccess);
router.get('/hospitals', listHospitals);
router.post('/hospitals', createHospital);
router.get('/security-events', listSecurityEvents);
router.patch('/security-events/:id', reviewSecurityEvent);
router.post('/security-events/detect', runRiskDetection);
router.get('/analytics/growth', getGrowthAnalytics);
router.get('/analytics/locations', getLocationAnalytics);
router.get('/audit-logs', listAdminAuditLogs);
router.get('/doctors/unverified', listUnverifiedDoctors);
router.patch('/doctors/:id/verify', verifyDoctor);
router.get('/appointments', listAllAppointments);
export default router;
