import apiClient from './client';
import { HealthPackage } from '../types';

export interface PackageBooking {
  id: string;
  packageId: string;
  patientId: string;
  status: string;
  createdAt: string;
  package?: HealthPackage;
}

export const packagesApi = {
  // Catalog of full-body & specialized health checkup packages
  listPackages: async (params?: { category?: string }): Promise<{ packages: HealthPackage[] }> => {
    const res = await apiClient.get<{ packages: HealthPackage[] }>('/packages', { params });
    return res.data;
  },

  // Package detail with included tests
  getPackage: async (id: string): Promise<{ package: HealthPackage }> => {
    const res = await apiClient.get<{ package: HealthPackage }>(`/packages/${id}`);
    return res.data;
  },

  // Book a checkup package
  bookPackage: async (id: string): Promise<{ booking: PackageBooking }> => {
    const res = await apiClient.post<{ booking: PackageBooking }>(`/packages/${id}/book`);
    return res.data;
  },

  // Patient's package bookings
  listMyBookings: async (): Promise<{ bookings: PackageBooking[] }> => {
    const res = await apiClient.get<{ bookings: PackageBooking[] }>('/packages/bookings/mine');
    return res.data;
  },
};
