import apiClient from './client';

export const listDoctors = (params) => apiClient.get('/doctors', { params }).then((r) => r.data.doctors);
export const getDoctor = (id) => apiClient.get(`/doctors/${id}`).then((r) => r.data.doctor);
export const getOwnDoctorProfile = () => apiClient.get('/doctors/profile/me').then((r) => r.data.doctor);
export const saveOwnDoctorProfile = (payload) =>
  apiClient.post('/doctors/profile', payload).then((r) => r.data.doctor);
export const updateOwnDoctorStatus = (status) =>
  apiClient.patch('/doctors/profile/status', { status }).then((r) => r.data.doctor);
