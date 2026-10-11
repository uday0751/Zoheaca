import { prisma } from '../../config/prisma.js';

// Mirrors the PermissionKey enum in schema.prisma. Kept as a constant
// rather than queried per-request — it only changes with a migration.
export const ALL_PERMISSION_KEYS = [
  'assign_doctor',
  'accept_appointment',
  'reject_appointment',
  'block_appointment',
  'manage_staff',
  'manage_doctors',
];

export const STAFF_ROLES = ['receptionist', 'coordinator', 'manager', 'nurse'];

// A hospital-role user owns their organization outright (every permission,
// implicitly — mirrors resolveHospitalActor in the Mongo hospitalController).
// A staff-role user's grants come only from their UserPermission rows,
// scoped to the organization they're a member of.
export async function resolveActor(user) {
  if (user.role === 'hospital') {
    const organization = await prisma.organization.findUnique({ where: { ownerId: user.id } });
    if (!organization) return null;
    return { organizationId: organization.id, isOwner: true, permissions: ALL_PERMISSION_KEYS };
  }
  if (user.role === 'staff') {
    const member = await prisma.organizationMember.findUnique({ where: { userId: user.id } });
    if (!member) return null;
    const grants = await prisma.userPermission.findMany({ where: { userId: user.id }, include: { permission: true } });
    return { organizationId: member.organizationId, isOwner: false, permissions: grants.map((g) => g.permission.key) };
  }
  return null;
}

export function can(actor, permissionKey) {
  return Boolean(actor) && (actor.isOwner || actor.permissions.includes(permissionKey));
}

// Resolves the caller's org actor once per request and attaches it to
// req.orgActor — route handlers use it both for permission checks and for
// scoping queries to "my organization only" (e.g. "staff of org A may not
// touch org B"). 404, not 403: a non-member has no visibility into whether
// an org-scoped route even exists for them.
export function attachActor() {
  return async (req, res, next) => {
    try {
      const actor = await resolveActor(req.user);
      if (!actor) return res.status(404).json({ message: 'No organization membership found for this account' });
      req.orgActor = actor;
      next();
    } catch (err) {
      next(err);
    }
  };
}

// Must run after attachActor() in the middleware chain. Holding the
// permission is necessary but never sufficient on its own — the route
// handler still scopes every query to req.orgActor.organizationId.
export function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (!can(req.orgActor, permissionKey)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
}
