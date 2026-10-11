import { resolveActor } from './permissions.js';

// Shared by appointment detail/history/consultation endpoints and by the
// document controller (a document tied to an appointment inherits that
// appointment's authorized-viewer set).
export async function isAuthorizedForAppointment(req, appointment) {
  const { id: uid, role } = req.user;
  if (role === 'admin') return true;
  if (role === 'patient') return appointment.patientId === uid;
  if (role === 'doctor') return appointment.doctorId === uid;
  if (role === 'hospital' || role === 'staff') {
    const actor = await resolveActor(req.user);
    return Boolean(actor) && actor.organizationId === appointment.organizationId;
  }
  return false;
}
