import { create } from 'zustand';
import { storage } from '../lib/storage';
import { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;

  setTokens: (accessToken: string, refreshToken?: string) => Promise<void>;
  setUser: (user: User) => void;
  loginSuccess: (accessToken: string, user: User, refreshToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => Promise<void>;
}

const TOKEN_KEY = 'zoheaca_mobile_token';
const REFRESH_TOKEN_KEY = 'zoheaca_mobile_refresh_token';
const USER_KEY = 'zoheaca_mobile_user';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  refreshToken: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,

  setTokens: async (accessToken: string, refreshToken?: string) => {
    await storage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) {
      await storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
    set({ token: accessToken, ...(refreshToken ? { refreshToken } : {}) });
  },

  setUser: (user: User) => {
    set({ user, isAuthenticated: true });
    storage.setItem(USER_KEY, JSON.stringify(user));
  },

  loginSuccess: async (accessToken: string, user: User, refreshToken?: string) => {
    await storage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) {
      await storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
    await storage.setItem(USER_KEY, JSON.stringify(user));
    set({
      token: accessToken,
      refreshToken: refreshToken || null,
      user,
      isAuthenticated: true,
      isLoading: false,
      error: null,
    });
  },

  logout: async () => {
    try {
      const refreshToken = useAuthStore.getState().refreshToken;
      if (refreshToken) {
        const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:6060/api/pg';
        fetch(`${baseUrl}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Client': 'mobile' },
          body: JSON.stringify({ refreshToken }),
        }).catch(() => {});
      }
    } catch {
      // Ignore network errors on logout
    }

    await storage.removeItem(TOKEN_KEY);
    await storage.removeItem(REFRESH_TOKEN_KEY);
    await storage.removeItem(USER_KEY);
    set({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  },

  initialize: async () => {
    try {
      const [token, refreshToken, userJson] = await Promise.all([
        storage.getItem(TOKEN_KEY),
        storage.getItem(REFRESH_TOKEN_KEY),
        storage.getItem(USER_KEY),
      ]);

      if (token && userJson) {
        const user = JSON.parse(userJson) as User;
        if (user && user.role) {
          set({
            token,
            refreshToken,
            user,
            isAuthenticated: true,
            isLoading: false,
          });
          return;
        }
      }
      set({ isLoading: false, isAuthenticated: false });
    } catch (err) {
      console.warn('Failed to restore mobile auth session:', err);
      set({ isLoading: false, isAuthenticated: false });
    }
  },
}));
