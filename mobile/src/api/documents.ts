import * as FileSystem from 'expo-file-system';
import apiClient from './client';
import { useAuthStore } from '../store/authStore';
import { MedicalDocument, DocumentType } from '../types';

export interface DocumentGrant {
  id: string;
  documentId: string;
  recipientId: string;
  expiresAt?: string | null;
  recipient?: {
    id: string;
    name: string;
    role: string;
  };
}

export interface DocumentAccessLog {
  id: string;
  documentId: string;
  accessorId: string;
  action: string;
  accessedAt: string;
  accessor?: {
    id: string;
    name: string;
    role: string;
  };
}

export const documentsApi = {
  // List patient's medical vault documents
  listMyDocuments: async (): Promise<{ documents: MedicalDocument[] }> => {
    const res = await apiClient.get<{ documents: MedicalDocument[] }>('/documents/mine');
    return res.data;
  },

  // Get single document metadata
  getDocument: async (id: string): Promise<{ document: MedicalDocument }> => {
    const res = await apiClient.get<{ document: MedicalDocument }>(`/documents/${id}`);
    return res.data;
  },

  // Upload document multipart (file, docType, appointmentId?)
  uploadDocument: async (formData: FormData): Promise<{ document: MedicalDocument }> => {
    const res = await apiClient.post<{ document: MedicalDocument }>('/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  // Soft delete document
  deleteDocument: async (id: string): Promise<{ message: string }> => {
    const res = await apiClient.delete<{ message: string }>(`/documents/${id}`);
    return res.data;
  },

  // Create temporary access grant for a doctor
  createGrant: async (id: string, recipientId: string, ttlHours: number = 72) => {
    const res = await apiClient.post<{ grant: DocumentGrant }>(`/documents/${id}/grants`, {
      recipientId,
      ttlHours,
    });
    return res.data;
  },

  // List grants for document
  listGrants: async (id: string): Promise<{ grants: DocumentGrant[] }> => {
    const res = await apiClient.get<{ grants: DocumentGrant[] }>(`/documents/${id}/grants`);
    return res.data;
  },

  // Revoke grant
  revokeGrant: async (id: string, grantId: string) => {
    const res = await apiClient.delete(`/documents/${id}/grants/${grantId}`);
    return res.data;
  },

  // Audit trail: who viewed this record
  getAccessLogs: async (id: string): Promise<{ logs: DocumentAccessLog[] }> => {
    const res = await apiClient.get<{ logs: DocumentAccessLog[] }>(`/documents/${id}/access-logs`);
    return res.data;
  },

  // Download authenticated document file to device cache with Bearer auth
  downloadDocumentFile: async (id: string, fileName?: string): Promise<string> => {
    const token = useAuthStore.getState().token;
    const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:6060/api/pg';
    const fileUri = `${FileSystem.cacheDirectory}${fileName || `doc_${id}.pdf`}`;

    const downloadRes = await FileSystem.downloadAsync(
      `${baseUrl}/documents/${id}/file`,
      fileUri,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Client': 'mobile',
        },
      }
    );
    return downloadRes.uri;
  },
};
