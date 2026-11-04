import apiClient from './client';
import { FamilyRelationship } from '../types';

export const familyApi = {
  // List all relationships (both primary links and received invites)
  listMyRelationships: async (): Promise<{ relationships: FamilyRelationship[] }> => {
    const res = await apiClient.get<{ relationships: FamilyRelationship[] }>('/family/relationships/mine');
    return res.data;
  },

  // Send family relationship invitation by email
  createRelationship: async (
    relatedUserEmail: string,
    relationshipType: 'spouse' | 'child' | 'parent' | 'sibling' | 'other',
  ): Promise<{ relationship: FamilyRelationship }> => {
    const res = await apiClient.post<{ relationship: FamilyRelationship }>('/family/relationships', {
      relatedUserEmail,
      relationshipType,
    });
    return res.data;
  },

  // Accept a received relationship request
  acceptRelationship: async (id: string): Promise<{ relationship: FamilyRelationship }> => {
    const res = await apiClient.patch<{ relationship: FamilyRelationship }>(`/family/relationships/${id}/accept`);
    return res.data;
  },

  // Revoke/cancel relationship
  revokeRelationship: async (id: string): Promise<{ relationship: FamilyRelationship }> => {
    const res = await apiClient.patch<{ relationship: FamilyRelationship }>(`/family/relationships/${id}/revoke`);
    return res.data;
  },
};
