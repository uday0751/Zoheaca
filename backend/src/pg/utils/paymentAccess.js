import { resolveActor } from './permissions.js';

export async function isAuthorizedForPayment(req, payment) {
  const { id: uid, role } = req.user;
  if (role === 'admin') return true;
  if (role === 'patient') return payment.patientId === uid;
  if (role === 'hospital' || role === 'staff') {
    const actor = await resolveActor(req.user);
    return Boolean(actor) && Boolean(payment.organizationId) && actor.organizationId === payment.organizationId;
  }
  return false;
}
