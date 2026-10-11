import apiClient from './client';

// Postgres's doctor response is nested: { ...user, profile: DoctorProfile,
// organizations: DoctorOrganization[], availability: DoctorAvailability[] }.
// DoctorProfile.jsx expects a single flat object (specialty, experienceYears,
// consultationFee, clinicName, clinicAddress, bio, verified, status,
// workingHours: [{day,start,end}]) — all real fields, just spread across
// three Postgres tables instead of one Mongo subdocument. clinicName/
// clinicAddress/consultationFee/status live on the doctor's PRIMARY
// organization affiliation (doctorOrganizations[0], ordered isPrimary
// desc by the backend); workingHours is the doctor's real weekly
// DoctorAvailability rows (Phase 5), not a fabricated schedule.
function toFlatDoctorProfile(doctor) {
  if (!doctor) return null;
  // organizations[] comes back unsorted from the backend — the primary
  // affiliation is whichever row has isPrimary:true, not necessarily [0].
  const primaryOrg = doctor.organizations?.find((o) => o.isPrimary) || doctor.organizations?.[0];
  return {
    _id: doctor.id,
    id: doctor.id,
    name: doctor.name,
    email: doctor.email,
    phone: doctor.phone,
    specialty: doctor.profile?.specialty,
    experienceYears: doctor.profile?.experienceYears,
    bio: doctor.profile?.bio,
    verified: doctor.profile?.verified,
    consultationFee: primaryOrg ? Number(primaryOrg.consultationFee) : undefined,
    clinicName: primaryOrg?.clinicName,
    clinicAddress: primaryOrg?.clinicAddress,
    status: primaryOrg?.status,
    workingHours: (doctor.availability || []).map((a) => ({ day: a.dayOfWeek, start: a.startTime, end: a.endTime })),
  };
}

// Public listing — used by the Home/Find-Doctors pages. Returns the full
// paginated envelope ({doctors, total, page, limit, totalPages}) since
// those pages page/count against a potentially large public directory.
export const listDoctors = (params) =>
  apiClient.get('/doctors', { params }).then((r) => ({ ...r.data, doctors: r.data.doctors.map((d) => ({ ...d, _id: d.id })) }));
export const getDoctor = (id) => apiClient.get(`/doctors/${id}`).then((r) => ({ ...r.data.doctor, _id: r.data.doctor.id }));
// Public — real, already-generated open slots for one doctor on one date
// (YYYY-MM-DD). This is what a real booking flow must pick a slotId from;
// there is no "type in any date/time" booking path server-side.
export const getDoctorAvailability = (doctorId, date, organizationId) =>
  apiClient
    .get(`/doctors/${doctorId}/availability`, { params: { date, organizationId } })
    .then((r) => r.data.slots.map((s) => ({ ...s, _id: s.id })));
export const getOwnDoctorProfile = () => apiClient.get('/doctors/profile/me').then((r) => toFlatDoctorProfile(r.data.doctor));
// clinicName/clinicAddress/consultationFee are only actually persisted if
// the doctor already has a primary organization affiliation (a hospital
// must provision that link first — same rule Mongo enforced); the profile
// fields (specialty/experienceYears/bio) and workingHours always save.
export const saveOwnDoctorProfile = (payload) =>
  apiClient.put('/doctors/profile/me', payload).then((r) => toFlatDoctorProfile(r.data.doctor));
export const updateOwnDoctorStatus = (status) =>
  apiClient.patch('/doctors/profile/status', { status }).then((r) => r.data.doctorOrganization);

export const listMyRecentPrescriptions = (limit) =>
  apiClient.get('/doctors/me/prescriptions/recent', { params: { limit } }).then((r) =>
    r.data.prescriptions.map((p) => ({ ...p, _id: p.id, patient: p.patient ? { ...p.patient, _id: p.patient.id } : p.patient })),
  );

export const listMyRecentDocuments = (limit) =>
  apiClient.get('/doctors/me/documents/recent', { params: { limit } }).then((r) =>
    r.data.documents.map((d) => ({ ...d, _id: d.id, patient: d.patient ? { ...d.patient, _id: d.patient.id } : d.patient })),
  );

// Real revenue only — see getMyEarnings in doctorController.js. month is
// optional 'YYYY-MM'; omitted defaults to the current calendar month.
export const getMyEarnings = (month) =>
  apiClient.get('/doctors/me/earnings', { params: month ? { month } : undefined }).then((r) => r.data);
