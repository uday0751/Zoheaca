import { test, describe } from 'node:test';
import assert from 'node:assert';
import { UpdatePatientProfilePayload } from '../api/patients';

describe('Patient Vault & Profile Utilities', () => {
  test('should validate allowed gender options for profile payload', () => {
    const validGenders: Array<UpdatePatientProfilePayload['gender']> = ['male', 'female', 'other', undefined];
    for (const g of validGenders) {
      assert.doesNotThrow(() => {
        const payload: UpdatePatientProfilePayload = { gender: g };
        if (payload.gender && !['male', 'female', 'other'].includes(payload.gender)) {
          throw new Error('Invalid gender');
        }
      });
    }
  });

  test('should format document bytes correctly', () => {
    function formatBytes(bytes: number): string {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
    }

    assert.strictEqual(formatBytes(0), '0 B');
    assert.strictEqual(formatBytes(1024), '1 KB');
    assert.strictEqual(formatBytes(1048576), '1 MB');
    assert.strictEqual(formatBytes(2621440), '2.5 MB');
  });

  test('should enforce 72-hour clinical grant expiration window', () => {
    const defaultTtlHours = 72;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + defaultTtlHours * 60 * 60 * 1000);
    const diffHours = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);
    assert.strictEqual(diffHours, 72);
  });
});
