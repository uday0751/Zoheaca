import { describe, it } from 'node:test';
import assert from 'node:assert';
import { apiClient } from '../api/client';
import { useAuthStore } from '../store/authStore';

describe('API Client Configuration & Headers', () => {
  it('should include the mandatory X-Client: mobile header by default', () => {
    assert.strictEqual(
      apiClient.defaults.headers['X-Client'],
      'mobile',
      'apiClient must supply X-Client: mobile for mobile refresh token payload'
    );
  });

  it('should default to JSON Content-Type and 15s timeout', () => {
    assert.strictEqual(apiClient.defaults.headers['Content-Type'], 'application/json');
    assert.strictEqual(apiClient.defaults.timeout, 15000);
  });

  it('should inject Bearer token from authStore via request interceptor', async () => {
    // Set a test token in authStore
    await useAuthStore.getState().setTokens('jwt_test_bearer_token');

    // Run request interceptor manually to test injection
    const interceptor = (apiClient.interceptors.request as any).handlers[0].fulfilled;
    const config = { headers: {} };
    const resolvedConfig = await interceptor(config);

    assert.strictEqual(
      resolvedConfig.headers.Authorization,
      'Bearer jwt_test_bearer_token',
      'Request interceptor must attach Bearer <token>'
    );

    // Clean up
    await useAuthStore.getState().logout();
  });
});
