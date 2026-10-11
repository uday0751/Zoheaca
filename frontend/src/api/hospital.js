import apiClient from './client';

// PostgreSQL cutover adapters. Every function here still returns data
// shaped the way the Mongo-era pages already expect — same field names,
// same `._id` primary-key convention (Postgres's real key is `id`; every
// object below gets `_id` aliased onto it, recursively wherever a page
// reads a nested `.something._id`) — so no page component needed to
// change. Only the underlying HTTP calls point at /api/pg/hospital/* now.

function withId(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  return { ...obj, _id: obj.id };
}

// listHospitalDoctors (pg) returns each row as a DoctorOrganization link
// — { id, doctorId, organizationId, clinicName, clinicAddress,
// consultationFee, status, isPrimary, createdAt, doctor: {id,name,email,
// phone}, profile: {specialty, experienceYears, bio, verified, ...} } —
// the pages expect the nested user under `.user`, not `.doctor` (Mongo's
// naming), plus the profile's specialty/experienceYears/bio flattened
// onto the row itself (that's how DoctorDetail.jsx/HospitalDoctors.jsx
// read them: `doctor.specialty`, not `doctor.profile.specialty`).
function mapDoctorRow(row) {
  return {
    ...withId(row),
    user: row.doctor ? withId(row.doctor) : null,
    specialty: row.profile?.specialty ?? row.specialty,
    experienceYears: row.profile?.experienceYears ?? row.experienceYears,
    bio: row.profile?.bio ?? row.bio,
    verified: row.profile?.verified,
  };
}

function mapStaffRow(row) {
  return { ...withId(row), user: row.user ? withId(row.user) : null };
}

function mapAppointmentRow(row) {
  return {
    ...withId(row),
    patient: row.patient ? withId(row.patient) : null,
    doctor: row.doctor ? withId(row.doctor) : null,
    requestedDoctor: row.requestedDoctor ? withId(row.requestedDoctor) : null,
  };
}

// createDoctor's response is already flat — {id, name, email, phone,
// specialty, experienceYears, bio, organization} — unlike the list
// endpoint's nested {doctor, profile} shape, so it only needs the plain
// _id alias, not the full mapDoctorRow reshape.
export const createHospitalDoctor = (payload) =>
  apiClient.post('/hospital/doctors', payload).then((r) => withId(r.data.doctor));

export const listHospitalDoctors = () =>
  apiClient.get('/hospital/doctors').then((r) => r.data.doctors.map(mapDoctorRow));
// Returns the full paginated envelope ({ doctors, total, page, limit, totalPages })
// instead of just the array, for UIs that search/paginate against large rosters.
// The real backend already returns this exact envelope shape.
export const searchHospitalDoctors = (params) =>
  apiClient.get('/hospital/doctors', { params }).then((r) => ({ ...r.data, doctors: r.data.doctors.map(mapDoctorRow) }));

export const createHospitalStaff = (payload) =>
  apiClient.post('/hospital/staff', payload).then((r) => mapStaffRow(r.data.staff));
export const listHospitalStaff = () =>
  apiClient.get('/hospital/staff').then((r) => r.data.staff.map(mapStaffRow));
export const getStaffActivity = (id) =>
  apiClient.get(`/hospital/staff/${id}/activity`).then((r) => r.data.logs.map(withId));
export const getHospitalActivity = () =>
  apiClient.get('/hospital/activity').then((r) => r.data.logs.map(withId));

export const listHospitalAppointments = (params) =>
  apiClient.get('/hospital/appointments', { params }).then((r) => r.data.appointments.map(mapAppointmentRow));
// Returns the full paginated envelope ({ appointments, total, page, limit, totalPages, statusCounts })
// for the inbox view, which pages/searches server-side against large queues.
// The real backend already returns this exact envelope shape.
export const listHospitalAppointmentsPage = (params) =>
  apiClient.get('/hospital/appointments', { params }).then((r) => ({ ...r.data, appointments: r.data.appointments.map(mapAppointmentRow) }));

// PostgreSQL's booking model has no "unassigned, pick any doctor later"
// state — every real appointment is booked directly against a specific
// doctor's specific open slot at creation time (see bookAppointment in
// backend/src/pg/controllers/appointmentController.js: doctorId comes
// from the slot itself, unconditionally). There is nothing for a
// staff-assign action to legitimately act on, and no backend endpoint
// exists for it — adding one would mean restructuring the booking flow
// itself, out of scope for this cutover. In practice this means
// HospitalAppointments.jsx's `canAssign` (`!appointment.doctor`) will
// simply never be true for real data, so the "Assign Doctor" button
// naturally never appears — this function exists only as a defensive
// honest rejection if it's ever reached some other way, never a fake
// local-state success.
export const assignAppointmentDoctor = () =>
  Promise.reject({
    response: {
      status: 400,
      data: { message: 'Doctor assignment is not applicable — PostgreSQL appointments are always booked against a specific doctor\'s slot from the start, so there is never an unassigned appointment to assign.' },
    },
  });

export const acceptAppointment = (id) =>
  apiClient.patch(`/hospital/appointments/${id}/accept`).then((r) => mapAppointmentRow(r.data.appointment));
export const rejectAppointment = (id) =>
  apiClient.patch(`/hospital/appointments/${id}/reject`).then((r) => mapAppointmentRow(r.data.appointment));
export const blockAppointment = (id) =>
  apiClient.patch(`/hospital/appointments/${id}/block`).then((r) => mapAppointmentRow(r.data.appointment));

// The caller's own real Organization record. An org may now also have real
// OrganizationBranch rows (see api/organizations.js's listMyBranches) — a
// hospital account still maps to exactly one root Organization, with
// branches as real child locations under it, not a second organization.
export const getMyHospitalOrganization = () =>
  apiClient.get('/organizations/me').then((r) => ({ ...withId(r.data.organization), isOwner: r.data.isOwner }));

// Departments — org-scoped, mounted under /hospital/departments.
export const listHospitalDepartments = () =>
  apiClient.get('/hospital/departments/mine').then((r) => r.data.departments.map(withId));
export const createHospitalDepartment = (payload) =>
  apiClient.post('/hospital/departments', payload).then((r) => withId(r.data.department));
export const updateHospitalDepartment = (id, payload) =>
  apiClient.patch(`/hospital/departments/${id}`, payload).then((r) => withId(r.data.department));
export const setHospitalDepartmentActive = (id, active) =>
  apiClient.patch(`/hospital/departments/${id}/${active ? 'reactivate' : 'deactivate'}`).then((r) => withId(r.data.department));
export const setDoctorDepartment = (doctorOrgId, departmentId) =>
  apiClient.patch(`/hospital/departments/doctors/${doctorOrgId}/department`, { departmentId }).then((r) => r.data.doctorOrganization);

// Real weekly DoctorAvailability rows per doctor affiliated with this org.
export const listHospitalAvailability = () =>
  apiClient.get('/hospital/availability').then((r) => r.data.doctors.map((d) => ({ ...d, availability: d.availability.map(withId) })));

function mapInvoiceRow(row) {
  return {
    ...withId(row),
    items: (row.items || []).map(withId),
    appointment: row.appointment
      ? { ...withId(row.appointment), patient: row.appointment.patient ? withId(row.appointment.patient) : null, doctor: row.appointment.doctor ? withId(row.appointment.doctor) : null }
      : null,
  };
}
export const listHospitalInvoices = (params) =>
  apiClient.get('/hospital/billing', { params }).then((r) => ({ ...r.data, invoices: r.data.invoices.map(mapInvoiceRow) }));

function mapConsultationRow(row) {
  return {
    ...withId(row),
    prescriptions: (row.prescriptions || []).map(withId),
    appointment: row.appointment
      ? { ...withId(row.appointment), patient: row.appointment.patient ? withId(row.appointment.patient) : null, doctor: row.appointment.doctor ? withId(row.appointment.doctor) : null }
      : null,
  };
}
export const listHospitalConsultations = (params) =>
  apiClient.get('/hospital/consultations', { params }).then((r) => ({ ...r.data, consultations: r.data.consultations.map(mapConsultationRow) }));

function mapPrescriptionRow(row) {
  return {
    ...withId(row),
    consultation: row.consultation
      ? { ...row.consultation, appointment: row.consultation.appointment ? { ...withId(row.consultation.appointment), patient: row.consultation.appointment.patient ? withId(row.consultation.appointment.patient) : null, doctor: row.consultation.appointment.doctor ? withId(row.consultation.appointment.doctor) : null } : null }
      : null,
  };
}
export const listHospitalPrescriptions = (params) =>
  apiClient.get('/hospital/prescriptions', { params }).then((r) => ({ ...r.data, prescriptions: r.data.prescriptions.map(mapPrescriptionRow) }));

export const listHospitalPatients = (params) =>
  apiClient.get('/hospital/patients', { params }).then((r) => r.data.patients.map(withId));

export const getHospitalDashboardSummary = () =>
  apiClient.get('/hospital/dashboard').then((r) => r.data);

// Org-wide medical documents (no patientId narrowing) — the real backend
// endpoint already supported per-patient lookups for doctor/staff/admin;
// it now also allows hospital/staff to omit patientId and see their whole
// organization's documents, since their scoping is already org-wide.
export const listHospitalDocuments = () =>
  apiClient.get('/documents').then((r) => r.data.documents.map((d) => ({
    ...withId(d),
    patient: d.patient ? withId(d.patient) : null,
    uploadedBy: d.uploadedBy ? withId(d.uploadedBy) : null,
    appointment: d.appointment ? withId(d.appointment) : null,
  })));

// Payments already has a real org-scoped endpoint (paymentController.js's
// listOrganizationPayments) — this just gives hospital.js's callers the
// same _id-aliasing convention as everything else in this file.
export const listHospitalPayments = (params) =>
  apiClient.get('/payments', { params }).then((r) => r.data.payments.map((p) => ({ ...withId(p), patient: p.patient ? withId(p.patient) : null })));

// ---------------------------------------------------------------------------
// Wards / Beds / Admissions / Reception queue
// (backend/src/pg/controllers/inpatientController.js, mounted under /hospital)
// ---------------------------------------------------------------------------

function mapWardRow(row) {
  return { ...withId(row), beds: (row.beds || []).map(withId) };
}
export const listHospitalWards = (params) =>
  apiClient.get('/hospital/wards', { params }).then((r) => r.data.wards.map(mapWardRow));
export const createHospitalWard = (payload) =>
  apiClient.post('/hospital/wards', payload).then((r) => withId(r.data.ward));
export const addHospitalBed = (wardId, bedNumber) =>
  apiClient.post(`/hospital/wards/${wardId}/beds`, { bedNumber }).then((r) => withId(r.data.bed));
// status: 'available' | 'maintenance' only — the backend rejects a direct
// attempt to set 'occupied' (that only ever happens as a side effect of a
// real admission).
export const setHospitalBedStatus = (bedId, status) =>
  apiClient.patch(`/hospital/beds/${bedId}/status`, { status }).then((r) => withId(r.data.bed));
// Live-derived every call, never cached — matches "don't claim real-time
// bed availability until the data is actually maintained."
export const getHospitalBedAvailability = (params) =>
  apiClient.get('/hospital/beds/availability', { params }).then((r) => r.data);

function mapAdmissionRow(row) {
  return {
    ...withId(row),
    patient: row.patient ? withId(row.patient) : null,
    doctor: row.doctor ? withId(row.doctor) : null,
    ward: row.ward ? withId(row.ward) : null,
    bed: row.bed ? withId(row.bed) : null,
    branch: row.branch ? withId(row.branch) : null,
    statusHistory: (row.statusHistory || []).map(withId),
  };
}
export const admitHospitalPatient = (payload) =>
  apiClient.post('/hospital/admissions', payload).then((r) => mapAdmissionRow(r.data.admission));
export const listHospitalAdmissions = (params) =>
  apiClient.get('/hospital/admissions', { params }).then((r) => ({ ...r.data, admissions: r.data.admissions.map(mapAdmissionRow) }));
export const getHospitalAdmission = (id) =>
  apiClient.get(`/hospital/admissions/${id}`).then((r) => mapAdmissionRow(r.data.admission));
export const transferHospitalAdmission = (id, payload) =>
  apiClient.patch(`/hospital/admissions/${id}/transfer`, payload).then((r) => mapAdmissionRow(r.data.admission));
export const dischargeHospitalAdmission = (id) =>
  apiClient.patch(`/hospital/admissions/${id}/discharge`).then((r) => mapAdmissionRow(r.data.admission));

function mapQueueEntryRow(row) {
  return {
    ...withId(row),
    patient: row.patient ? withId(row.patient) : null,
    appointment: row.appointment ? withId(row.appointment) : null,
  };
}
export const checkInPatient = (payload) =>
  apiClient.post('/hospital/reception/checkin', payload).then((r) => mapQueueEntryRow(r.data.entry));
export const updateQueueEntryStatus = (id, status) =>
  apiClient.patch(`/hospital/reception/${id}/status`, { status }).then((r) => mapQueueEntryRow(r.data.entry));
export const getHospitalQueue = (params) =>
  apiClient.get('/hospital/reception/queue', { params }).then((r) => r.data.entries.map(mapQueueEntryRow));
