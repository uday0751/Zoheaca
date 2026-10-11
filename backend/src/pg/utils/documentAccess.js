import { prisma } from '../../config/prisma.js';
import { resolveActor } from './permissions.js';

// Never leak the internal storage key (a local filesystem path today, an
// S3 object key tomorrow) to the client — bytes are only ever reachable
// through the authenticated /file endpoint.
export function toSafeDocument(document) {
  const { fileUrl, ...safe } = document;
  return safe;
}

// The authorization matrix for a single medical document:
//   - admin: always
//   - the patient it belongs to: always (they own their own record)
//   - whoever uploaded it (e.g. the treating doctor): always
//   - a doctor, if the document is tied to an appointment where they are
//     the treating doctor (Phase 5's legitimate-relationship rule)
//   - hospital/staff, if the document belongs to their own organization
//   - anyone else: only via an explicit, unexpired DocumentAccessGrant
// A doctor with no appointment tie to a self-uploaded/patient-uploaded
// document falls through to the same explicit-grant check — appointment
// relationship and explicit grants are two independent paths in, neither
// implies blanket access to everything else about that patient.
export async function authorizeDocumentAccess(req, document) {
  const { id: uid, role } = req.user;
  if (role === 'admin') return true;
  if (document.patientId === uid) return true;
  if (document.uploadedById === uid) return true;

  if (role === 'doctor' && document.appointmentId) {
    const appointment = await prisma.appointment.findUnique({ where: { id: document.appointmentId } });
    if (appointment && appointment.doctorId === uid) return true;
  }
  if ((role === 'hospital' || role === 'staff') && document.organizationId) {
    const actor = await resolveActor(req.user);
    if (actor && actor.organizationId === document.organizationId) return true;
  }

  const grant = await prisma.documentAccessGrant.findFirst({
    where: {
      documentId: document.id,
      grantedToId: uid,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
  });
  return Boolean(grant);
}
