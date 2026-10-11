import apiClient from './client';

function withId(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  return { ...obj, _id: obj.id };
}

export const listAdminContent = (params) =>
  apiClient.get('/admin/content', { params }).then((r) => ({ ...r.data, items: r.data.items.map(withId) }));

export const createAdminContent = (payload) =>
  apiClient.post('/admin/content', payload).then((r) => withId(r.data.item));

export const updateAdminContent = (id, payload) =>
  apiClient.patch(`/admin/content/${id}`, payload).then((r) => withId(r.data.item));

export const archiveAdminContent = (id) =>
  apiClient.delete(`/admin/content/${id}`).then((r) => withId(r.data.item));

export const listPublicContent = (params) =>
  apiClient.get('/content/public', { params }).then((r) => ({ ...r.data, items: r.data.items.map(withId) }));
