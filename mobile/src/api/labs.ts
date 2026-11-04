import apiClient from './client';
import { LabTest, LabBooking } from '../types';

export const labsApi = {
  // Catalog of diagnostic tests
  listCatalog: async (params?: { category?: string; search?: string }): Promise<{ tests: LabTest[] }> => {
    const res = await apiClient.get<{ tests: LabTest[] }>('/labs/catalog', { params });
    return res.data;
  },

  // Single test detail
  getTest: async (id: string): Promise<{ test: LabTest }> => {
    const res = await apiClient.get<{ test: LabTest }>(`/labs/catalog/${id}`);
    return res.data;
  },

  // Book lab test
  createBooking: async (payload: {
    testId: string;
    collectionType: 'home' | 'lab';
    address?: string;
    date: string;
  }): Promise<{ booking: LabBooking }> => {
    const res = await apiClient.post<{ booking: LabBooking }>('/labs/bookings', payload);
    return res.data;
  },

  // Patient's lab bookings
  listMyBookings: async (): Promise<{ bookings: LabBooking[] }> => {
    const res = await apiClient.get<{ bookings: LabBooking[] }>('/labs/bookings/mine');
    return res.data;
  },

  // Booking detail with clinical results
  getBooking: async (id: string): Promise<{ booking: LabBooking }> => {
    const res = await apiClient.get<{ booking: LabBooking }>(`/labs/bookings/${id}`);
    return res.data;
  },
};
