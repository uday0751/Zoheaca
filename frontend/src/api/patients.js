import apiClient from './client';
import { myAppointments } from './appointments';

function toClientPatient(p) {
  if (!p) return p;
  return { ...p, _id: p.id };
}

function toClientAppointment(a) {
  if (!a) return a;
  return { ...a, _id: a.id };
}

// listMyPatients returns bare {id,name,email,phone} rows — no visit stats.
// Real stats are derived by cross-referencing the doctor's own appointment
// list (already relationship-verified) rather than adding backend surface
// for something computable client-side from data already being fetched.
export const listMyPatients = async () => {
  const [{ data }, appointments] = await Promise.all([
    apiClient.get('/doctors/patients'),
    myAppointments(),
  ]);

  return data.patients.map((patient) => {
    const own = appointments.filter((a) => a.patient?._id === patient.id);
    const lastVisit = own
      .map((a) => a.date)
      .filter(Boolean)
      .sort()
      .at(-1);
    return {
      ...toClientPatient(patient),
      totalAppointments: own.length,
      pending: own.filter((a) => a.status === 'pending').length,
      confirmed: own.filter((a) => a.status === 'confirmed').length,
      completed: own.filter((a) => a.status === 'completed').length,
      lastVisit,
    };
  });
};

// A patient's own profile — {user, profile}, profile is null if the
// patient has never saved one (dob/gender/bloodGroup/emergency contact
// are all opt-in fields, never fabricated when absent).
export const getMyPatientProfile = () =>
  apiClient.get('/patients/me').then((r) => ({ user: r.data.user, profile: r.data.profile }));

export const updateMyPatientProfile = (payload) =>
  apiClient.put('/patients/me', payload).then((r) => r.data.profile);

// patient + profile + appointments come back as three separate top-level
// keys (relationship-derived — 404 if this doctor has no real appointment
// with this patient) — flatten into one Mongo-shaped patient object.
export const getPatientDetail = (id) =>
  apiClient.get(`/doctors/patients/${id}`).then((r) => {
    const { patient, profile, appointments } = r.data;
    return {
      patient: {
        ...toClientPatient(patient),
        ...(profile ? { dob: profile.dob, gender: profile.gender, bloodGroup: profile.bloodGroup, address: profile.address } : {}),
      },
      appointments: appointments.map(toClientAppointment),
    };
  });
