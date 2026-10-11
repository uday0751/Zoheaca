import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient, { clearSession } from '../../api/client';

const storedUser = localStorage.getItem('user');

const initialState = {
  user: storedUser ? JSON.parse(storedUser) : null,
  token: localStorage.getItem('token') || null,
  status: 'idle',
  error: null,
};

// Authenticates against the PostgreSQL backend (/api/pg/auth/login) —
// the operational source of truth for every portal since the cutover.
// Response shape is { accessToken, user }, not Mongo's { token, user };
// normalized to { token, user } below so every existing consumer of
// state.auth.token/.user (ProtectedRoute, every portal layout, ...)
// keeps working unchanged.
export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await apiClient.post('/auth/login', credentials);
    return { token: data.accessToken, user: data.user };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed');
  }
});

// Postgres only allows public self-registration as 'patient' or
// 'hospital' (doctors/staff are provisioned by their hospital) — same
// restriction the Mongo backend enforced; register.jsx's role choices are
// unaffected.
export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await apiClient.post('/auth/register', payload);
    return { token: data.accessToken, user: data.user };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Registration failed');
  }
});

export const updateMe = createAsyncThunk('auth/updateMe', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await apiClient.patch('/auth/me', payload);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Update failed');
  }
});

// Postgres tracks real, revocable server-side sessions (Phase 3's
// RefreshToken table) — unlike the old Mongo flow, "logout" now has
// something real to tell the server. Best-effort and fire-and-forget: the
// UI clears local state immediately either way (same instant-logout feel
// every portal layout already has), but this closes the gap where a
// stolen refresh-token cookie would otherwise still work after logout.
export const logoutAsync = () => (dispatch) => {
  apiClient.post('/auth/logout').catch(() => {});
  dispatch(logout());
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      clearSession();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload.user;
        state.token = action.payload.token;
        localStorage.setItem('token', action.payload.token);
        localStorage.setItem('user', JSON.stringify(action.payload.user));
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(register.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload.user;
        state.token = action.payload.token;
        localStorage.setItem('token', action.payload.token);
        localStorage.setItem('user', JSON.stringify(action.payload.user));
      })
      .addCase(register.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(updateMe.fulfilled, (state, action) => {
        state.user = { ...state.user, ...action.payload.user };
        localStorage.setItem('user', JSON.stringify(state.user));
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
