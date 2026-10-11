import apiClient from './client';

const DOCTYPE_LABELS = {
  prescription: 'Prescription',
  report: 'Report',
  lab_result: 'Lab Result',
  scan: 'Scan',
  document: 'Document',
  other: 'Other',
};

function toClientAppointment(appt) {
  if (!appt) return appt;
  return {
    ...appt,
    _id: appt.id,
    patient: appt.patient ? { ...appt.patient, _id: appt.patient.id } : appt.patient,
    doctor: appt.doctor ? { ...appt.doctor, _id: appt.doctor.id } : appt.doctor,
  };
}

// Postgres's Prescription rows use `medicineName`; AppointmentDetailDrawer's
// consultation editor (and its cleanMedicines payload) uses `name` — remap
// both directions so neither side needs to know about the other's naming.
function toClientMedicine(p) {
  return { _id: p.id, name: p.medicineName, dosage: p.dosage, frequency: p.frequency, duration: p.duration };
}

function toClientConsultation(c) {
  if (!c) return null;
  return { ...c, medicines: (c.prescriptions || []).map(toClientMedicine) };
}

// MedicalDocument has no filename/label field (Mongo's embedded attachment
// subdocument did) — derive a readable name from the real docType rather
// than fabricating one.
function toClientAttachment(doc) {
  return {
    _id: doc.id,
    type: doc.docType,
    name: DOCTYPE_LABELS[doc.docType] || 'Document',
    uploadedAt: doc.createdAt,
    mime: doc.fileMime,
    size: doc.fileSize,
  };
}

function toClientInvoice(inv) {
  if (!inv) return null;
  return {
    ...inv,
    _id: inv.id,
    items: (inv.items || []).map((it) => ({ _id: it.id, description: it.description, amount: it.amount, quantity: it.quantity })),
  };
}

function fetchConsultation(id) {
  return apiClient.get(`/appointments/${id}/consultation`).then((r) => r.data.consultation)
    .catch((e) => (e.response?.status === 404 ? null : Promise.reject(e)));
}

function fetchInvoice(id) {
  return apiClient.get(`/appointments/${id}/invoice`).then((r) => r.data.invoice)
    .catch((e) => (e.response?.status === 404 ? null : Promise.reject(e)));
}

// AppointmentDetailDrawer's tab handlers (applyUpdate/onSaved) REPLACE the
// whole `appt` state object rather than merging into it, so every mutation
// below must hand back one full, Mongo-shaped appointment — base fields +
// consultation + invoice + attachments — even though the real endpoint
// that made the change only returns its own sub-resource.
async function composeFullAppointment(id) {
  const base = await apiClient.get(`/appointments/${id}`).then((r) => r.data.appointment);
  const patientId = base.patient?.id || base.patientId;

  const [consultation, invoice, documents] = await Promise.all([
    fetchConsultation(id),
    fetchInvoice(id),
    apiClient.get('/documents', { params: { patientId } }).then((r) => r.data.documents),
  ]);

  return {
    ...toClientAppointment(base),
    consultation: toClientConsultation(consultation),
    invoice: toClientInvoice(invoice),
    attachments: documents.filter((d) => d.appointmentId === id).map(toClientAttachment),
  };
}

export const bookAppointment = (payload) =>
  apiClient.post('/appointments', payload).then((r) => toClientAppointment(r.data.appointment));

export const myAppointments = () =>
  apiClient.get('/appointments/mine').then((r) => r.data.appointments.map(toClientAppointment));

export const getAppointmentDetail = (id) =>
  apiClient.get(`/appointments/${id}`).then((r) => toClientAppointment(r.data.appointment));

export const updateAppointmentStatus = (id, status) =>
  apiClient.patch(`/appointments/${id}/status`, { status }).then((r) => toClientAppointment(r.data.appointment));

// Patient-only — must stay with the same doctor's slot. The server
// re-validates the slot is real and open; a stale/already-taken slot
// returns 409/400, which this adapter lets propagate untouched.
export const rescheduleAppointment = (id, slotId) =>
  apiClient.patch(`/appointments/${id}/reschedule`, { slotId }).then((r) => toClientAppointment(r.data.appointment));

// Read-only patient-facing views of an appointment's consultation/invoice
// (if a doctor has recorded one yet) — a 404 honestly means "none exists
// yet", not an error, same convention as the internal fetch helpers above.
export const getAppointmentConsultation = (id) => fetchConsultation(id).then(toClientConsultation);
export const getAppointmentInvoice = (id) => fetchInvoice(id).then(toClientInvoice);

export const saveConsultation = (id, payload) =>
  apiClient
    .put(`/appointments/${id}/consultation`, {
      diagnosis: payload.diagnosis,
      precautions: payload.precautions,
      summary: payload.summary,
      medicines: (payload.medicines || []).map((m) => ({ name: m.name, dosage: m.dosage, frequency: m.frequency, duration: m.duration })),
    })
    .then(() => composeFullAppointment(id));

// The page's call site doesn't know the patientId the real upload endpoint
// requires for a doctor uploader — resolve it here from the appointment
// itself before uploading, so the calling code doesn't need to change.
export const addAttachment = async (appointmentId, file, uploadType) => {
  const appt = await apiClient.get(`/appointments/${appointmentId}`).then((r) => r.data.appointment);
  const patientId = appt.patient?.id || appt.patientId;

  const form = new FormData();
  form.append('file', file);
  form.append('docType', uploadType || 'document');
  form.append('patientId', patientId);
  form.append('appointmentId', appointmentId);
  // Let the browser set Content-Type itself (multipart/form-data with the
  // boundary param) — overriding it here would strip the boundary and
  // break multer's parsing server-side.
  await apiClient.post('/documents', form);

  return composeFullAppointment(appointmentId);
};

export const deleteAttachment = (appointmentId, attachmentId) =>
  apiClient.delete(`/documents/${attachmentId}`).then(() => composeFullAppointment(appointmentId));

export const viewAttachmentFile = (appointmentId, attachmentId) =>
  apiClient.get(`/documents/${attachmentId}/file`, { responseType: 'blob' }).then((r) => URL.createObjectURL(r.data));

export const saveInvoice = (appointmentId, payload) =>
  apiClient
    .put(`/appointments/${appointmentId}/invoice`, {
      items: (payload.items || []).map((i) => ({ description: i.description, amount: i.amount, quantity: i.quantity })),
      dueDate: payload.dueDate,
      notes: payload.notes,
      status: payload.status,
    })
    .then(() => composeFullAppointment(appointmentId));

// The real endpoint permanently rejects a doctor setting status:'paid' with
// a 400 (paid is only reachable via a verified payment webhook — see
// upsertInvoice in the backend). That's an intentional, permanent security
// rule, not a bug — this adapter must NOT swallow or fake around it. The
// 400 propagates untouched so InvoiceTab's existing error handling (the
// same try/catch it already uses for any failed save) surfaces it.
export const updateInvoiceStatus = (appointmentId, status) =>
  apiClient.put(`/appointments/${appointmentId}/invoice`, { status }).then(() => composeFullAppointment(appointmentId));
