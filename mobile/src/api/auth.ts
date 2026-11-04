import apiClient from './client';
import { User } from '../types';

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface RegisterPatientPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  dob?: string;
  role: 'patient';
}

export interface RegisterDoctorPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: 'doctor';
  specialty: string;
  licenseNumber?: string;
  experienceYears?: number;
  bio?: string;
}

export interface RegisterHospitalPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: 'hospital';
  profileType: 'hospital' | 'clinic';
  facilityName: string;
  address: string;
  city?: string;
  state?: string;
  registrationNumber?: string;
}

export type RegisterPayload = RegisterPatientPayload | RegisterDoctorPayload | RegisterHospitalPayload;

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  user: User;
}

export const authApi = {
  // Standard email/password login
  login: async (payload: { email: string; password: string }): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>('/auth/login', payload);
    return res.data;
  },

  // User registration (patient, doctor, hospital)
  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>('/auth/register', payload);
    return res.data;
  },

  // OTP Request (purpose: 'login' | 'verify_email' | 'verify_phone' | 'reset_password')
  requestOtp: async (destination: string, purpose: 'login' | 'verify_email' | 'verify_phone' | 'reset_password' = 'login') => {
    const res = await apiClient.post<{ message: string; ttlMinutes?: number }>('/auth/otp/request', {
      destination,
      purpose,
    });
    return res.data;
  },

  // OTP Verification
  verifyOtp: async (
    destination: string,
    code: string,
    purpose: 'login' | 'verify_email' | 'verify_phone' | 'reset_password' = 'login',
  ): Promise<AuthResponse> => {
    const res = await apiClient.post<AuthResponse>('/auth/otp/verify', {
      destination,
      code,
      purpose,
    });
    return res.data;
  },

  // Forgot password link
  forgotPassword: async (email: string) => {
    const res = await apiClient.post<{ message: string }>('/auth/password/forgot', { email });
    return res.data;
  },

  // Reset password
  resetPassword: async (token: string, password: string) => {
    const res = await apiClient.post<{ message: string }>('/auth/password/reset', { token, password });
    return res.data;
  },

  // Get current user profile
  getMe: async (): Promise<{ user: User }> => {
    const res = await apiClient.get<{ user: User }>('/auth/me');
    return res.data;
  },

  // Update name/phone
  updateMe: async (payload: { name?: string; phone?: string }): Promise<{ user: User }> => {
    const res = await apiClient.patch<{ user: User }>('/auth/me', payload);
    return res.data;
  },

  // Logout session
  logout: async (refreshToken?: string) => {
    const res = await apiClient.post<{ message: string }>('/auth/logout', { refreshToken });
    return res.data;
  },
};
