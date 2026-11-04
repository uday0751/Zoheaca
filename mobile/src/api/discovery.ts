import apiClient from './client';

export interface DiscoveryDoctor {
  id: string;
  name: string;
  specialty: string;
  city: string;
  experienceYears?: number;
  consultationFee?: number;
  organizationName?: string;
}

export interface DiscoveryHospital {
  id: string;
  name: string;
  type: 'hospital' | 'clinic';
  city: string;
  address: string;
}

export interface DiscoveryLab {
  id: string;
  name: string;
  city: string;
  address?: string;
}

export const discoveryApi = {
  // Cities list
  listCities: async (): Promise<string[]> => {
    const res = await apiClient.get<{ cities: string[] }>('/search/cities');
    return res.data.cities;
  },

  // Search doctors
  searchDoctors: async (params?: { q?: string; city?: string; specialty?: string }) => {
    const res = await apiClient.get<{ doctors: DiscoveryDoctor[] }>('/search/doctors', { params });
    return res.data.doctors;
  },

  // Search hospitals
  searchHospitals: async (params?: { q?: string; city?: string; type?: string }) => {
    const res = await apiClient.get<{ hospitals?: DiscoveryHospital[]; facilities?: DiscoveryHospital[] }>(
      '/search/hospitals',
      { params },
    );
    return res.data.hospitals || res.data.facilities || [];
  },

  // Search labs
  searchLabs: async (params?: { q?: string; city?: string }) => {
    const res = await apiClient.get<{ labs?: DiscoveryLab[]; facilities?: DiscoveryLab[] }>(
      '/search/labs',
      { params },
    );
    return res.data.labs || res.data.facilities || [];
  },

  // Search tests
  searchTests: async (params?: { q?: string; category?: string }) => {
    const res = await apiClient.get<{ tests: any[] }>('/search/tests', { params });
    return res.data.tests;
  },
};
