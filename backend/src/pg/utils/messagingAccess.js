import { prisma } from '../../config/prisma.js';

// Whether a user is legitimately "on the team" of an organization — the
// owning hospital account, a staff member, or an affiliated doctor. Used
// only to validate org-scoped GROUP conversations at creation time; it
// never grants visibility into a conversation someone isn't a participant
// of (see isConversationParticipant / the controller's read checks).
export async function isOrgAffiliated(user, organizationId) {
  if (user.role === 'hospital') {
    const org = await prisma.organization.findUnique({ where: { id: organizationId } });
    return Boolean(org) && org.ownerId === user.id;
  }
  if (user.role === 'staff') {
    const member = await prisma.organizationMember.findUnique({ where: { userId: user.id } });
    return Boolean(member) && member.organizationId === organizationId;
  }
  if (user.role === 'doctor') {
    const link = await prisma.doctorOrganization.findUnique({
      where: { doctorId_organizationId: { doctorId: user.id, organizationId } },
    });
    return Boolean(link);
  }
  return false; // patients and admins are never "org affiliated" for this purpose
}

export async function hasDoctorPatientRelationship(doctorId, patientId) {
  const appointment = await prisma.appointment.findFirst({ where: { doctorId, patientId } });
  return Boolean(appointment);
}

export async function isConversationParticipant(userId, conversationId) {
  const row = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
  });
  return Boolean(row);
}
