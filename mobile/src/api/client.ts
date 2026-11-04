import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/authStore';

// Default to local backend if env var is missing
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:6060/api/pg';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'X-Client': 'mobile',
  },
});

// Attach Bearer token to all outgoing requests
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().token;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string> | null = null;

// Handle 401: Refresh token rotation with deduplication
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (!originalRequest || !error.response) {
      return Promise.reject(error);
    }

    const isAuthRoute =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/register');

    if (error.response.status === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = useAuthStore.getState().refreshToken;
            if (!refreshToken) {
              throw new Error('No refresh token available');
            }

            const res = await axios.post(
              `${API_BASE_URL}/auth/refresh`,
              { refreshToken },
              { headers: { 'X-Client': 'mobile' } },
            );

            const newAccessToken = res.data.accessToken;
            const newRefreshToken = res.data.refreshToken;

            await useAuthStore.getState().setTokens(newAccessToken, newRefreshToken);
            return newAccessToken;
          })().finally(() => {
            refreshPromise = null;
          });
        }

        const newToken = await refreshPromise;
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshErr) {
        // Refresh failed: session expired or revoked
        await useAuthStore.getState().logout();
        return Promise.reject(refreshErr);
      }
    }

    // Friendly message for feature-flag 403s
    if (error.response.status === 403) {
      const msg = (error.response.data as { message?: string })?.message;
      if (msg?.toLowerCase().includes('restriction') || msg?.toLowerCase().includes('feature')) {
        console.warn('Feature restricted by policy:', msg);
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;
