import apiClient from './client';

export interface UpdatePatientProfilePayload {
  dob?: string;
  gender?: 'male' | 'female' | 'other';
  bloodGroup?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

export interface PatientProfileData {
  id: string;
  userId: string;
  dob?: string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
}

export interface PatientProfileResponse {
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  profile: PatientProfileData | null;
}

export const patientsApi = {
  getMyProfile: async (): Promise<PatientProfileResponse> => {
    const res = await apiClient.get<PatientProfileResponse>('/patients/me');
    return res.data;
  },

  updateMyProfile: async (payload: UpdatePatientProfilePayload): Promise<{ profile: PatientProfileData }> => {
    const res = await apiClient.put<{ profile: PatientProfileData }>('/patients/me', payload);
    return res.data;
  },

  getPatientById: async (id: string): Promise<PatientProfileResponse> => {
    const res = await apiClient.get<PatientProfileResponse>(`/patients/${id}`);
    return res.data;
  },
};

