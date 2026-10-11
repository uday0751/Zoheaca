import pgClient from './pgClient';

// PostgreSQL-backed mirror of api/admin.js (Mongo). Same function names
// and return shapes wherever the two backends overlap, so admin pages can
// switch data sources by swapping the import. See backend/src/pg/routes/
// adminRoutes.js and backend/src/pg/controllers/adminController.js.

export const getAdminOverview = () => pgClient.get('/admin/overview').then((response) => response.data);

export const listUsers = (params) => pgClient.get('/admin/users', { params }).then((response) => response.data);
export const getUserMetrics = (role) => pgClient.get('/admin/users/metrics', { params: { role } }).then((response) => response.data);
export const listUserCities = (role) => pgClient.get('/admin/users/cities', { params: { role } }).then((response) => response.data.cities);
export const getUserDetail = (id) => pgClient.get(`/admin/users/${id}`).then((response) => response.data);
export const updateUserAccess = (id, payload) =>
  pgClient.patch(`/admin/users/${id}/access`, payload).then((response) => response.data.user);
export const updateStaffPermissions = (id, permissionKeys) =>
  pgClient.patch(`/admin/users/${id}/permissions`, { permissionKeys }).then((response) => response.data.permissions);
export const getUserSessions = (id) => pgClient.get(`/admin/users/${id}/sessions`).then((response) => response.data.sessions);
export const revokeUserSession = (id, sessionId) =>
  pgClient.delete(`/admin/users/${id}/sessions/${sessionId}`).then((response) => response.data);
export const ALL_PERMISSION_KEYS = ['assign_doctor', 'accept_appointment', 'reject_appointment', 'block_appointment', 'manage_staff', 'manage_doctors'];

export const listHospitals = (params) => pgClient.get('/admin/hospitals', { params }).then((response) => response.data);
export const createHospital = (payload) =>
  pgClient.post('/admin/hospitals', payload).then((response) => response.data.organization);
export const getHospitalMetrics = () => pgClient.get('/admin/hospitals/metrics').then((response) => response.data);
export const listOrganizationCities = () => pgClient.get('/admin/hospitals/cities').then((response) => response.data.cities);
export const getHospitalDetail = (id) => pgClient.get(`/admin/hospitals/${id}`).then((response) => response.data);
export const reviewHospitalVerification = (id, verified) =>
  pgClient.patch(`/admin/hospitals/${id}/verification`, { verified }).then((response) => response.data.organization);

export const listUnverifiedDoctors = () =>
  pgClient.get('/admin/doctors/unverified').then((response) => response.data.doctors);
export const verifyDoctor = (id) => pgClient.patch(`/admin/doctors/${id}/verify`).then((response) => response.data.doctor);
export const getDoctorAvailability = (id) => pgClient.get(`/admin/doctors/${id}/availability`).then((response) => response.data.availability);
export const listDoctorSpecialties = () =>
  pgClient.get('/admin/doctors/specialties').then((response) => response.data.specialties);

export const listSecurityEvents = (params) => pgClient.get('/admin/security-events', { params }).then((response) => response.data);
export const createSecurityEvent = (payload) =>
  pgClient.post('/admin/security-events', payload).then((response) => response.data.event);
export const reviewSecurityEvent = (id, payload) =>
  pgClient.patch(`/admin/security-events/${id}`, payload).then((response) => response.data.event);
export const SECURITY_EVENT_TYPES = ['fake_profile', 'spam', 'misbehavior', 'unusual_activity', 'access_violation'];

export const listAllSessions = (params) => pgClient.get('/admin/sessions', { params }).then((response) => response.data);

export const listAdminAuditLogs = (params) => pgClient.get('/admin/audit-logs', { params }).then((response) => response.data);
export const listActivityLogs = (params) => pgClient.get('/admin/activity-logs', { params }).then((response) => response.data);

export const listAllAppointments = (params) => pgClient.get('/admin/appointments', { params }).then((response) => response.data);
export const getAppointmentMetrics = () => pgClient.get('/admin/appointments/metrics').then((response) => response.data);
export const updateAppointmentStatusAsAdmin = (id, status, reason) =>
  pgClient.patch(`/admin/appointments/${id}/status`, { status, reason }).then((response) => response.data.appointment);
// Real AppointmentStatus enum values an admin can transition into —
// 'pending'/'assigned' are initial states only, never manually set.
export const ADMIN_APPOINTMENT_STATUSES = ['confirmed', 'completed', 'cancelled', 'rejected', 'blocked', 'no_show'];
export const listAllPayments = (params) => pgClient.get('/admin/payments', { params }).then((response) => response.data);
export const getPaymentMetrics = () => pgClient.get('/admin/payments/metrics').then((response) => response.data);
export const refundPaymentAsAdmin = (id, amount) =>
  pgClient.post(`/admin/payments/${id}/refund`, amount != null ? { amount } : {}).then((response) => response.data.payment);
// Individual payment detail/events (Phase 10 endpoints — admin is
// already universally authorized by isAuthorizedForPayment, no admin-
// prefixed duplicate needed).
export const getPayment = (id) => pgClient.get(`/payments/${id}`).then((response) => response.data.payment);
export const getPaymentEvents = (id) => pgClient.get(`/payments/${id}/events`).then((response) => response.data.events);

export const listAllDocuments = (params) => pgClient.get('/admin/documents', { params }).then((response) => response.data);
export const getDocumentForAdmin = (id) => pgClient.get(`/admin/documents/${id}`).then((response) => response.data.document);

export const listAllWhatsAppMessages = (params) => pgClient.get('/admin/whatsapp/messages', { params }).then((response) => response.data);
export const listAllWhatsAppTemplates = () => pgClient.get('/admin/whatsapp/templates').then((response) => response.data.templates);
export const listAllWhatsAppContacts = (params) => pgClient.get('/admin/whatsapp/contacts', { params }).then((response) => response.data);
// Not admin-prefixed — mounted at /api/pg/whatsapp/provider-status,
// already open to admin/hospital/staff roles. Reports only whether
// credentials are present, never the credentials themselves.
export const getWhatsAppProviderStatus = () => pgClient.get('/whatsapp/provider-status').then((response) => response.data);
export const WHATSAPP_DELIVERY_STATUSES = ['queued', 'sent', 'delivered', 'read', 'failed'];
export const WHATSAPP_OPT_IN_STATUSES = ['opted_in', 'opted_out', 'pending'];

// Real in-app broadcast (Phase 7's notifyUsers) — every recipient gets a
// genuine Notification + NotificationDelivery row, not a fabricated
// "campaign" record.
export const broadcastNotification = (payload) =>
  pgClient.post('/admin/notifications/broadcast', payload).then((response) => response.data);
export const listAllNotificationDeliveries = (params) =>
  pgClient.get('/admin/notifications/deliveries', { params }).then((response) => response.data);
export const BROADCAST_AUDIENCES = ['all', 'patient', 'doctor', 'hospital', 'staff'];

// Convenience composite: a single user's admin-audit history (account
// status/access changes, doctor verification, etc.) — used by profile
// drawers' Activity tab across pages.
export const listAuditLogsForTarget = (targetId) =>
  pgClient.get('/admin/audit-logs', { params: { targetId, limit: 50 } }).then((response) => response.data.logs);

// Real aggregation over Postgres — see getAnalytics in adminController.js
// for exactly which figures are genuinely derivable vs. intentionally
// absent (response.notAvailable names each section with no real backing,
// e.g. booking-source channel mix, ABHA linking, payment-method split —
// AdminAnalytics.jsx must render those as honest empty states, never a
// fabricated number).
export const getAdminAnalytics = () => pgClient.get('/admin/analytics').then((response) => response.data);

// Cross-entity search — admin sees everything, so there's no per-caller
// authorization filter beyond the route's requireRole('admin').
export const adminSearch = (q) => pgClient.get('/admin/search', { params: { q } }).then((response) => response.data);

// Real, synchronous CSV exports over data the admin can already see
// elsewhere — never a fabricated "export job" with a fake progress state.
// Both endpoints require the admin's auth token, so a plain <a href> won't
// work — fetch as an authenticated blob and hand the browser a same-origin
// object URL to download instead.
export const downloadUsersCsv = (params) =>
  pgClient.get('/admin/exports/users.csv', { params, responseType: 'blob' }).then((r) => r.data);
export const downloadAppointmentsCsv = (params) =>
  pgClient.get('/admin/exports/appointments.csv', { params, responseType: 'blob' }).then((r) => r.data);

// Dashboard widgets — real PostgreSQL-derived data only (mock-data cleanup
// pass). getPlatformHealth's teleconsult/compliance fields are honestly
// absent (see notAvailable in the response) rather than fabricated.
export const getPlatformHealth = () => pgClient.get('/admin/platform-health').then((r) => r.data);
export const getAppointmentChart = (range) => pgClient.get('/admin/appointments/chart', { params: { range } }).then((r) => r.data);
export const getAttentionRequired = () => pgClient.get('/admin/attention-required').then((r) => r.data.items);
