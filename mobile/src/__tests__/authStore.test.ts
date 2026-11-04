import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { useAuthStore } from '../store/authStore';
import { getHomeRouteForRole } from '../lib/roleNavigation';
import { User } from '../types';

const mockPatient: User = {
  id: 'usr_pat_123',
  name: 'Aarav Sharma',
  email: 'aarav.sharma@example.com',
  role: 'patient',
  accountStatus: 'active',
  phone: '+91 98765 43210',
  createdAt: new Date().toISOString(),
};

const mockDoctor: User = {
  id: 'usr_doc_456',
  name: 'Dr. Priya Mehta',
  email: 'dr.priya@example.com',
  role: 'doctor',
  accountStatus: 'active',
  createdAt: new Date().toISOString(),
};

describe('AuthStore Session & Role Scoping', () => {
  beforeEach(async () => {
    await useAuthStore.getState().logout();
  });

  it('should initialize in an unauthenticated guest state after logout', () => {
    const state = useAuthStore.getState();
    assert.strictEqual(state.isAuthenticated, false);
    assert.strictEqual(state.user, null);
    assert.strictEqual(state.token, null);
    assert.strictEqual(state.refreshToken, null);
  });

  it('should successfully establish session when logging in as a patient', async () => {
    await useAuthStore.getState().loginSuccess(
      'mock_access_token_patient',
      mockPatient,
      'mock_refresh_token_patient'
    );

    const state = useAuthStore.getState();
    assert.strictEqual(state.isAuthenticated, true);
    assert.strictEqual(state.user?.name, 'Aarav Sharma');
    assert.strictEqual(state.user?.role, 'patient');
    assert.strictEqual(state.token, 'mock_access_token_patient');
    assert.strictEqual(state.refreshToken, 'mock_refresh_token_patient');
  });

  it('should successfully establish session when logging in as a doctor', async () => {
    await useAuthStore.getState().loginSuccess(
      'mock_doctor_token',
      mockDoctor,
      'mock_doctor_refresh'
    );

    const state = useAuthStore.getState();
    assert.strictEqual(state.isAuthenticated, true);
    assert.strictEqual(state.user?.name, 'Dr. Priya Mehta');
    assert.strictEqual(state.user?.role, 'doctor');
    assert.strictEqual(state.token, 'mock_doctor_token');
    assert.strictEqual(state.refreshToken, 'mock_doctor_refresh');
  });

  it('should route each role to its dedicated portal shell', () => {
    assert.strictEqual(getHomeRouteForRole('patient'), '/(patient)');
    assert.strictEqual(getHomeRouteForRole('doctor'), '/(doctor)');
    assert.strictEqual(getHomeRouteForRole('hospital'), '/(hospital)');
    assert.strictEqual(getHomeRouteForRole('staff'), '/(hospital)');
    assert.strictEqual(getHomeRouteForRole('admin'), '/(admin)');
  });

  it('should update access and refresh tokens via setTokens', async () => {
    await useAuthStore.getState().loginSuccess(
      'initial_access_token',
      mockPatient,
      'initial_refresh_token'
    );

    await useAuthStore.getState().setTokens('rotated_access_token', 'rotated_refresh_token');

    const state = useAuthStore.getState();
    assert.strictEqual(state.token, 'rotated_access_token');
    assert.strictEqual(state.refreshToken, 'rotated_refresh_token');
  });

  it('should clear all tokens and user details on logout', async () => {
    await useAuthStore.getState().loginSuccess(
      'access_token',
      mockPatient,
      'refresh_token'
    );
    assert.strictEqual(useAuthStore.getState().isAuthenticated, true);

    await useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    assert.strictEqual(state.isAuthenticated, false);
    assert.strictEqual(state.user, null);
    assert.strictEqual(state.token, null);
    assert.strictEqual(state.refreshToken, null);
  });
});
