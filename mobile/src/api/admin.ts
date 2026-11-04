import apiClient from './client';

export const adminApi = {
  // System telemetry overview
  getOverview: async () => {
    const res = await apiClient.get('/admin/overview');
    return res.data;
  },

  // User management
  listUsers: async (params?: { role?: string; page?: number; limit?: number }) => {
    const res = await apiClient.get('/admin/users', { params });
    return res.data;
  },

  // Security audit events
  listSecurityEvents: async () => {
    const res = await apiClient.get('/admin/security-events');
    return res.data;
  },

  // Unverified doctors awaiting approval
  listUnverifiedDoctors: async () => {
    const res = await apiClient.get('/admin/doctors/unverified');
    return res.data;
  },

  // Verify doctor license
  verifyDoctor: async (doctorId: string) => {
    const res = await apiClient.patch(`/admin/doctors/${doctorId}/verify`);
    return res.data;
  },

  // Platform audit logs
  listAuditLogs: async () => {
    const res = await apiClient.get('/admin/audit-logs');
    return res.data;
  },

  // Activity logs across platform
  listActivityLogs: async () => {
    const res = await apiClient.get('/admin/activity-logs');
    return res.data;
  },

  // Hospitals directory
  listHospitals: async (params?: any) => {
    const res = await apiClient.get('/admin/hospitals', { params });
    return res.data;
  },

  // Platform appointments
  listAppointments: async (params?: any) => {
    const res = await apiClient.get('/admin/appointments', { params });
    return res.data;
  },

  // Platform payments
  listPayments: async (params?: any) => {
    const res = await apiClient.get('/admin/payments', { params });
    return res.data;
  },

  // Platform health & telemetry
  getPlatformHealth: async () => {
    const res = await apiClient.get('/admin/platform-health');
    return res.data;
  },
};

