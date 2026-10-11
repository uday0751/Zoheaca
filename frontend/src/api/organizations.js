import apiClient from './client';

// Public — no auth. Every org aliased with _id for pages that read Mongo's
// convention directly.
function toClientOrg(o) {
  if (!o) return o;
  return { ...o, _id: o.id };
}

// Authenticated (hospital owner) — update the org's own editable identity
// fields (name/address/city/state/country/registrationNumber/bedCapacity).
export const updateMyOrganization = (payload) =>
  apiClient.patch('/organizations/me', payload).then((r) => toClientOrg(r.data.organization));

export const listOrganizations = (params) =>
  apiClient.get('/organizations', { params }).then((r) => ({ ...r.data, organizations: r.data.organizations.map(toClientOrg) }));

export const getOrganization = (id) =>
  apiClient.get(`/organizations/${id}`).then((r) => toClientOrg(r.data.organization));

export const getPublicStats = () => apiClient.get('/organizations/stats/public').then((r) => r.data);

// Public — an org's real branches/departments, safe fields only.
export const listPublicBranches = (orgId) =>
  apiClient.get(`/organizations/${orgId}/branches`).then((r) => r.data.branches.map(toClientOrg));
export const listPublicDepartments = (orgId) =>
  apiClient.get(`/organizations/${orgId}/departments`).then((r) => r.data.departments.map(toClientOrg));

// Authenticated (hospital/staff) — the caller's own organization's real
// branches, every one including inactive.
export const listMyBranches = () =>
  apiClient.get('/organizations/branches/mine').then((r) => r.data.branches.map(toClientOrg));
export const createBranch = (payload) =>
  apiClient.post('/organizations/branches', payload).then((r) => toClientOrg(r.data.branch));
export const updateBranch = (id, payload) =>
  apiClient.patch(`/organizations/branches/${id}`, payload).then((r) => toClientOrg(r.data.branch));
export const setBranchActive = (id, active) =>
  apiClient.patch(`/organizations/branches/${id}/${active ? 'reactivate' : 'deactivate'}`).then((r) => toClientOrg(r.data.branch));
export const setDoctorBranch = (doctorOrgId, branchId) =>
  apiClient.patch(`/organizations/doctors/${doctorOrgId}/branch`, { branchId }).then((r) => r.data.doctorOrganization);
export const setStaffBranch = (memberId, branchId) =>
  apiClient.patch(`/organizations/staff/${memberId}/branch`, { branchId }).then((r) => r.data.member);
