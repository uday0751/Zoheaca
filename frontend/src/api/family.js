import apiClient from './client';

function withId(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  return { ...obj, _id: obj.id };
}

export const createFamilyRelationship = (relatedUserEmail, relationshipType) =>
  apiClient.post('/family/relationships', { relatedUserEmail, relationshipType }).then((r) => withId(r.data.relationship));

export const listMyFamilyRelationships = () =>
  apiClient.get('/family/relationships/mine').then((r) => r.data.relationships.map(withId));

export const acceptFamilyRelationship = (id) =>
  apiClient.patch(`/family/relationships/${id}/accept`).then((r) => withId(r.data.relationship));

export const revokeFamilyRelationship = (id) =>
  apiClient.patch(`/family/relationships/${id}/revoke`).then((r) => withId(r.data.relationship));
