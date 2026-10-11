import apiClient from './client';

function toClientDocument(d) {
  if (!d) return d;
  return { ...d, _id: d.id };
}

// A patient's own medical documents — real MedicalDocument rows, never a
// fabricated "discharge summary" or "scan report" with invented findings.
export const listMyDocuments = () =>
  apiClient.get('/documents/mine').then((r) => r.data.documents.map(toClientDocument));

// Requires the Authorization header, so this must go through apiClient as
// a blob fetch rather than a plain <a href> — same pattern as the Doctor
// portal's viewAttachmentFile.
export const viewDocumentFile = (id) =>
  apiClient.get(`/documents/${id}/file`, { responseType: 'blob' }).then((r) => URL.createObjectURL(r.data));
