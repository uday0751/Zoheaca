import apiClient from './client';

export const listSystemSettings = () => apiClient.get('/admin/settings').then((r) => r.data.settings);
export const upsertSystemSetting = (key, value, description) =>
  apiClient.put(`/admin/settings/${encodeURIComponent(key)}`, { value, description }).then((r) => r.data.setting);

export const listFeatureFlags = () => apiClient.get('/admin/feature-flags').then((r) => r.data.flags);
export const upsertFeatureFlag = (key, enabled, description) =>
  apiClient.put(`/admin/feature-flags/${encodeURIComponent(key)}`, { enabled, description }).then((r) => r.data.flag);
