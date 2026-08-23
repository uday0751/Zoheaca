import apiClient from './client';

export const listMyPatients = (params) =>
  apiClient.get('/doctors/patients', { params }).then((r) => r.data.patients);

export const getPatientDetail = (id) =>
  apiClient.get(`/doctors/patients/${id}`).then((r) => r.data);
