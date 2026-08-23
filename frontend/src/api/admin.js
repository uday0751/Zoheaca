import apiClient from './client';

export const getAdminOverview = () => apiClient.get('/admin/overview').then((response) => response.data);
export const listUsers = (params) => apiClient.get('/admin/users', { params }).then((response) => response.data);
export const getUserDetail = (id) => apiClient.get(`/admin/users/${id}`).then((response) => response.data);
export const updateUserAccess = (id, payload) => apiClient.patch(`/admin/users/${id}/access`, payload).then((response) => response.data.user);
export const listHospitals = (params) => apiClient.get('/admin/hospitals', { params }).then((response) => response.data);
export const createHospital = (payload) => apiClient.post('/admin/hospitals', payload).then((response) => response.data.hospital);
export const listSecurityEvents = (params) => apiClient.get('/admin/security-events', { params }).then((response) => response.data);
export const reviewSecurityEvent = (id, payload) => apiClient.patch(`/admin/security-events/${id}`, payload).then((response) => response.data.event);
export const runRiskDetection = () => apiClient.post('/admin/security-events/detect').then((response) => response.data);
export const getGrowthAnalytics = (days = 90) => apiClient.get('/admin/analytics/growth', { params: { days } }).then((response) => response.data);
export const getLocationAnalytics = () => apiClient.get('/admin/analytics/locations').then((response) => response.data);
export const listAdminAuditLogs = (params) => apiClient.get('/admin/audit-logs', { params }).then((response) => response.data);
export const listUnverifiedDoctors = () => apiClient.get('/admin/doctors/unverified').then((response) => response.data.doctors);
export const verifyDoctor = (id) => apiClient.patch(`/admin/doctors/${id}/verify`).then((response) => response.data.doctor);
export const listAllAppointments = (params) => apiClient.get('/admin/appointments', { params }).then((response) => response.data);
