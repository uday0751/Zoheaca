import apiClient from './client';
import { Appointment } from '../types';

export const appointmentsApi = {
  // Book an appointment by claiming a real open slot
  bookAppointment: async (slotId: string): Promise<{ appointment: Appointment }> => {
    const res = await apiClient.post<{ appointment: Appointment }>('/appointments', { slotId });
    return res.data;
  },

  // Patient's appointments
  listMyAppointments: async (): Promise<{ appointments: Appointment[] }> => {
    const res = await apiClient.get<{ appointments: Appointment[] }>('/appointments/mine');
    return res.data;
  },

  // Get appointment details
  getAppointment: async (id: string): Promise<{ appointment: Appointment }> => {
    const res = await apiClient.get<{ appointment: Appointment }>(`/appointments/${id}`);
    return res.data;
  },

  // Cancel appointment
  cancelAppointment: async (id: string): Promise<{ appointment: Appointment }> => {
    const res = await apiClient.patch<{ appointment: Appointment }>(`/appointments/${id}/status`, {
      status: 'cancelled',
    });
    return res.data;
  },

  // Reschedule to a new slot
  rescheduleAppointment: async (id: string, slotId: string): Promise<{ appointment: Appointment }> => {
    const res = await apiClient.patch<{ appointment: Appointment }>(`/appointments/${id}/reschedule`, {
      slotId,
    });
    return res.data;
  },

  // Get consultation notes & prescription
  getConsultation: async (id: string) => {
    const res = await apiClient.get(`/appointments/${id}/consultation`);
    return res.data;
  },

  // Get appointment billing invoice
  getInvoice: async (id: string) => {
    const res = await apiClient.get(`/appointments/${id}/invoice`);
    return res.data;
  },

  // Get appointment status change history
  getHistory: async (id: string) => {
    const res = await apiClient.get(`/appointments/${id}/history`);
    return res.data;
  },
};
