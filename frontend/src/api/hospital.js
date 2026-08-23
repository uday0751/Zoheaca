import apiClient from './client';

export const createHospitalDoctor = (payload) =>
  apiClient.post('/hospital/doctors', payload).then((r) => r.data.doctor);
export const listHospitalDoctors = () => apiClient.get('/hospital/doctors').then((r) => r.data.doctors);
// Returns the full paginated envelope ({ doctors, total, page, limit, totalPages })
// instead of just the array, for UIs that search/paginate against large rosters.
export const searchHospitalDoctors = (params) =>
  apiClient.get('/hospital/doctors', { params }).then((r) => r.data);

export const createHospitalStaff = (payload) =>
  apiClient.post('/hospital/staff', payload).then((r) => r.data.staff);
export const listHospitalStaff = () => apiClient.get('/hospital/staff').then((r) => r.data.staff);
export const getStaffActivity = (id) => apiClient.get(`/hospital/staff/${id}/activity`).then((r) => r.data.logs);
export const getHospitalActivity = () => apiClient.get('/hospital/activity').then((r) => r.data.logs);

export const listHospitalAppointments = (params) =>
  apiClient.get('/hospital/appointments', { params }).then((r) => r.data.appointments);
// Returns the full paginated envelope ({ appointments, total, page, limit, totalPages })
// for the inbox view, which pages/searches server-side against large queues.
export const listHospitalAppointmentsPage = (params) =>
  apiClient.get('/hospital/appointments', { params }).then((r) => r.data);
export const assignAppointmentDoctor = (id, doctorId) =>
  apiClient.patch(`/hospital/appointments/${id}/assign`, { doctorId }).then((r) => r.data.appointment);
export const acceptAppointment = (id) =>
  apiClient.patch(`/hospital/appointments/${id}/accept`).then((r) => r.data.appointment);
export const rejectAppointment = (id) =>
  apiClient.patch(`/hospital/appointments/${id}/reject`).then((r) => r.data.appointment);
export const blockAppointment = (id) =>
  apiClient.patch(`/hospital/appointments/${id}/block`).then((r) => r.data.appointment);
