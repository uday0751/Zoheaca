import apiClient from './client';

export const hospitalApi = {
  // List hospital doctors
  listDoctors: async () => {
    const res = await apiClient.get('/hospital/doctors');
    return res.data;
  },

  // List hospital staff
  listStaff: async () => {
    const res = await apiClient.get('/hospital/staff');
    return res.data;
  },

  // List hospital appointments
  listAppointments: async (params?: any) => {
    const res = await apiClient.get('/hospital/appointments', { params });
    return res.data;
  },

  // Get hospital activity / logs
  getActivity: async () => {
    const res = await apiClient.get('/hospital/activity');
    return res.data;
  },

  // List patients registered or visited at hospital
  listPatients: async (params?: any) => {
    const res = await apiClient.get('/hospital/patients', { params });
    return res.data;
  },

  // List billing & invoices
  listInvoices: async (params?: any) => {
    const res = await apiClient.get('/hospital/billing', { params });
    return res.data;
  },

  // List consultations
  listConsultations: async (params?: any) => {
    const res = await apiClient.get('/hospital/consultations', { params });
    return res.data;
  },

  // List prescriptions
  listPrescriptions: async (params?: any) => {
    const res = await apiClient.get('/hospital/prescriptions', { params });
    return res.data;
  },

  // Inpatient Wards & Beds
  listWards: async (params?: any) => {
    const res = await apiClient.get('/hospital/wards', { params });
    return res.data;
  },

  getBedAvailability: async (params?: any) => {
    const res = await apiClient.get('/hospital/beds/availability', { params });
    return res.data;
  },

  setBedStatus: async (bedId: string, status: 'available' | 'maintenance') => {
    const res = await apiClient.patch(`/hospital/beds/${bedId}/status`, { status });
    return res.data;
  },

  // Inpatient Admissions
  listAdmissions: async (params?: any) => {
    const res = await apiClient.get('/hospital/admissions', { params });
    return res.data;
  },

  admitPatient: async (payload: any) => {
    const res = await apiClient.post('/hospital/admissions', payload);
    return res.data;
  },

  dischargeAdmission: async (id: string) => {
    const res = await apiClient.patch(`/hospital/admissions/${id}/discharge`);
    return res.data;
  },

  // Departments
  listDepartments: async () => {
    const res = await apiClient.get('/hospital/departments/mine');
    return res.data;
  },

  // Dashboard Summary KPIs
  getDashboardSummary: async () => {
    const res = await apiClient.get('/hospital/dashboard');
    return res.data;
  },
};

