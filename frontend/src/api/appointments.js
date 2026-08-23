import apiClient from './client';

export const bookAppointment = (payload) =>
  apiClient.post('/appointments', payload).then((r) => r.data.appointment);
export const myAppointments = () => apiClient.get('/appointments/mine').then((r) => r.data.appointments);
export const updateAppointmentStatus = (id, status) =>
  apiClient.patch(`/appointments/${id}/status`, { status }).then((r) => r.data.appointment);

export const saveConsultation = (id, payload) =>
  apiClient.patch(`/appointments/${id}/consultation`, payload).then((r) => r.data.appointment);

export const addAttachment = (id, file, type) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);
  return apiClient
    .post(`/appointments/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data.appointment);
};
export const deleteAttachment = (id, attachmentId) =>
  apiClient.delete(`/appointments/${id}/attachments/${attachmentId}`).then((r) => r.data.appointment);

export const saveInvoice = (id, payload) =>
  apiClient.put(`/appointments/${id}/invoice`, payload).then((r) => r.data.appointment);
export const updateInvoiceStatus = (id, status) =>
  apiClient.patch(`/appointments/${id}/invoice/status`, { status }).then((r) => r.data.appointment);
