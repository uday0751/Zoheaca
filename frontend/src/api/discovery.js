import apiClient from './client';

// Public, unauthenticated provider-discovery search (Home page's Doctors /
// Hospitals / Labs & Tests search) — backed by the Discovery* Postgres
// catalogue (backend/src/pg/controllers/searchController.js), a real,
// source-attributed directory that is entirely separate from the
// authenticated doctors.js/organizations.js/labs.js APIs above.

export const listDiscoveryCities = () => apiClient.get('/search/cities').then((r) => r.data.cities);

export const searchDiscoveryDoctors = (params) => apiClient.get('/search/doctors', { params }).then((r) => r.data);

export const searchDiscoveryHospitals = (params) => apiClient.get('/search/hospitals', { params }).then((r) => r.data);

export const searchDiscoveryLabs = (params) => apiClient.get('/search/labs', { params }).then((r) => r.data);

export const searchDiscoveryTests = (params) => apiClient.get('/search/tests', { params }).then((r) => r.data);
