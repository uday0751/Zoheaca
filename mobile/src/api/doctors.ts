import apiClient from './client';
import { Doctor, AppointmentSlot } from '../types';

export interface ListDoctorsResponse {
  doctors: Doctor[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DoctorAvailabilityResponse {
  doctorId: string;
  organizationId: string;
  date: string;
  slots: AppointmentSlot[];
}

export const doctorsApi = {
  // Public directory of verified doctors
  listDoctors: async (params?: {
    specialty?: string;
    maxFee?: number;
    page?: number;
    limit?: number;
  }): Promise<ListDoctorsResponse> => {
    const res = await apiClient.get<ListDoctorsResponse>('/doctors', { params });
    return res.data;
  },

  // Get single verified doctor details
  getDoctor: async (id: string): Promise<{ doctor: Doctor }> => {
    const res = await apiClient.get<{ doctor: Doctor }>(`/doctors/${id}`);
    return res.data;
  },

  // Query live slots for a doctor on a specific date
  getAvailability: async (
    doctorId: string,
    date: string,
    organizationId?: string,
  ): Promise<DoctorAvailabilityResponse> => {
    const res = await apiClient.get<DoctorAvailabilityResponse>(
      `/doctors/${doctorId}/availability`,
      { params: { date, organizationId } },
    );
    return res.data;
  },

  // Get own doctor profile
  getOwnProfile: async (): Promise<any> => {
    const res = await apiClient.get('/doctors/profile/me');
    return res.data;
  },

  // Update own clinical status
  updateStatus: async (status: string): Promise<any> => {
    const res = await apiClient.patch('/doctors/profile/status', { status });
    return res.data;
  },

  // List doctor's consulting patients
  listMyPatients: async (): Promise<{ patients: any[] }> => {
    const res = await apiClient.get('/doctors/patients');
    return res.data;
  },
};
