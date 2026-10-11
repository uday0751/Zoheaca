import apiClient from './client';

function withId(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  return { ...obj, _id: obj.id };
}

export const listHealthPackages = (params) =>
  apiClient.get('/packages', { params }).then((r) => ({ ...r.data, packages: r.data.packages.map(withId) }));

export const getHealthPackage = (id) =>
  apiClient.get(`/packages/${id}`).then((r) => withId(r.data.package));

export const bookHealthPackage = (id) =>
  apiClient.post(`/packages/${id}/book`).then((r) => withId(r.data.booking));

export const listMyHealthPackageBookings = () =>
  apiClient.get('/packages/bookings/mine').then((r) => r.data.bookings.map(withId));
