import { Router } from 'express';
import {
  createHospital, listHospitals, listUnverifiedDoctors, verifyDoctor,
  getOverview, listUsers, getUserMetrics, listUserCities, getUserDetail, updateUserAccess, updateStaffPermissions,
  getUserSessions, revokeUserSession, getDoctorAvailabilityForAdmin, listDoctorSpecialties,
  listOrganizationCities, getHospitalMetrics, getHospitalDetail, reviewHospitalVerification,
  listSecurityEvents, reviewSecurityEvent, createSecurityEvent, listAllSessions, listAdminAuditLogs, listActivityLogs,
  listAllAppointments, getAppointmentMetrics, updateAppointmentStatusForAdmin, listAllPayments, getPaymentMetrics, refundPaymentForAdmin, listAllDocuments, getDocumentForAdmin,
  listAllWhatsAppMessages, listAllWhatsAppTemplates, listAllWhatsAppContacts,
  broadcastNotification, listAllNotificationDeliveries,
  getAnalytics, adminSearch, exportUsersCsv, exportAppointmentsCsv,
  getPlatformHealth, getAppointmentChart, getAttentionRequired,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { broadcastLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/overview', getOverview);

router.get('/users', listUsers);
router.get('/users/metrics', getUserMetrics);
router.get('/users/cities', listUserCities);
router.get('/users/:id', getUserDetail);
router.patch('/users/:id/access', updateUserAccess);
router.patch('/users/:id/permissions', updateStaffPermissions);
router.get('/users/:id/sessions', getUserSessions);
router.delete('/users/:id/sessions/:sessionId', revokeUserSession);

router.post('/hospitals', createHospital);
router.get('/hospitals', listHospitals);
router.get('/hospitals/metrics', getHospitalMetrics);
router.get('/hospitals/cities', listOrganizationCities);
router.get('/hospitals/:id', getHospitalDetail);
router.patch('/hospitals/:id/verification', reviewHospitalVerification);

router.get('/doctors/unverified', listUnverifiedDoctors);
router.get('/doctors/specialties', listDoctorSpecialties);
router.patch('/doctors/:id/verify', verifyDoctor);
router.get('/doctors/:id/availability', getDoctorAvailabilityForAdmin);

router.get('/security-events', listSecurityEvents);
router.post('/security-events', createSecurityEvent);
router.patch('/security-events/:id', reviewSecurityEvent);

router.get('/sessions', listAllSessions);

router.get('/audit-logs', listAdminAuditLogs);
router.get('/activity-logs', listActivityLogs);

router.get('/appointments', listAllAppointments);
router.get('/appointments/metrics', getAppointmentMetrics);
router.patch('/appointments/:id/status', updateAppointmentStatusForAdmin);
router.get('/payments', listAllPayments);
router.get('/payments/metrics', getPaymentMetrics);
router.post('/payments/:id/refund', refundPaymentForAdmin);

router.get('/documents', listAllDocuments);
router.get('/documents/:id', getDocumentForAdmin);

router.get('/whatsapp/messages', listAllWhatsAppMessages);
router.get('/whatsapp/templates', listAllWhatsAppTemplates);
router.get('/whatsapp/contacts', listAllWhatsAppContacts);

router.post('/notifications/broadcast', broadcastLimiter, broadcastNotification);
router.get('/notifications/deliveries', listAllNotificationDeliveries);

router.get('/analytics', getAnalytics);
router.get('/search', adminSearch);
router.get('/exports/users.csv', exportUsersCsv);
router.get('/exports/appointments.csv', exportAppointmentsCsv);

router.get('/platform-health', getPlatformHealth);
router.get('/appointments/chart', getAppointmentChart);
router.get('/attention-required', getAttentionRequired);

export default router;
