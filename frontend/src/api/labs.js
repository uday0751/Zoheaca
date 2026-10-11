import apiClient from './client';

// LabTestCatalog/LabBooking had zero backend surface before this phase —
// no _id-aliasing legacy to preserve here, pages read `.id` directly.
export const listLabCatalog = (params) =>
  apiClient.get('/labs/catalog', { params }).then((r) => r.data);

export const getLabTest = (id) =>
  apiClient.get(`/labs/catalog/${id}`).then((r) => r.data.test);

export const createLabBooking = (payload) =>
  apiClient.post('/labs/bookings', payload).then((r) => r.data.booking);

export const listMyLabBookings = () =>
  apiClient.get('/labs/bookings/mine').then((r) => r.data.bookings);

export const listOrganizationLabBookings = (params) =>
  apiClient.get('/labs/bookings', { params }).then((r) => r.data.bookings);

export const getLabBooking = (id) =>
  apiClient.get(`/labs/bookings/${id}`).then((r) => r.data.booking);

export const updateLabBookingStatus = (id, status) =>
  apiClient.patch(`/labs/bookings/${id}/status`, { status }).then((r) => r.data.booking);

// Org-side only — records real result values/findings against a booking,
// which also completes it. payload: {resultSummary, items: [{parameterName, value, unit, referenceRange, flag}], resultDocumentId}
export const updateLabBookingResult = (id, payload) =>
  apiClient.put(`/labs/bookings/${id}/result`, payload).then((r) => r.data.booking);
