import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { can } from '../utils/permissions.js';

// Public fields only — never anything internal (staff rosters, financial
// data, owner identity). Mirrors the same public/private field split
// doctorController.js already uses for listDoctors/getDoctor.
const PUBLIC_ORG_SELECT = {
  id: true, type: true, name: true, address: true, city: true, state: true,
  country: true, lat: true, lng: true, departments: true, bedCapacity: true,
  verified: true,
};

// Public — any visitor browsing the hospital/clinic directory. Only ever
// lists verified organizations, same safety rule listDoctors applies to
// unverified doctors: an unvetted facility must never appear in a public
// listing.
export const listOrganizations = asyncHandler(async (req, res) => {
  const { city, state, type, page, limit } = req.query;
  // Always true, never client-controlled — an unauthenticated caller
  // must never be able to flip this to see unvetted facilities by
  // passing ?verified=false.
  const where = { verified: true };
  if (city) where.city = { equals: city, mode: 'insensitive' };
  if (state) where.state = { equals: state, mode: 'insensitive' };
  if (type) {
    if (!['hospital', 'clinic'].includes(type)) {
      return res.status(400).json({ message: 'type must be one of: hospital, clinic' });
    }
    where.type = type;
  }

  const parsedLimit = parseInt(limit, 10);
  const limitNum = limit && Number.isFinite(parsedLimit) ? Math.max(1, Math.min(100, parsedLimit)) : null;
  const parsedPage = parseInt(page, 10);
  const pageNum = page && Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;

  const total = await prisma.organization.count({ where });
  const organizations = await prisma.organization.findMany({
    where,
    select: PUBLIC_ORG_SELECT,
    orderBy: { createdAt: 'desc' },
    ...(limitNum ? { skip: (pageNum - 1) * limitNum, take: limitNum } : {}),
  });

  res.json({
    organizations, total, page: pageNum, limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
  });
});

// Public — :id is the Organization id. 404s for an unverified org, same
// as getDoctor 404s for an unverified doctor, so a direct-id probe can't
// be used to peek at an org that isn't public yet.
export const getOrganization = asyncHandler(async (req, res) => {
  const organization = await prisma.organization.findUnique({
    where: { id: req.params.id },
    select: PUBLIC_ORG_SELECT,
  });
  if (!organization || !organization.verified) {
    return res.status(404).json({ message: 'Organization not found' });
  }
  res.json({ organization });
});

// Public — safe aggregate counts only. Never per-user data, never
// financial figures, never anything that could fingerprint an individual.
export const getPublicStats = asyncHandler(async (req, res) => {
  const [verifiedDoctors, verifiedOrganizations, completedAppointments, totalAppointments] = await Promise.all([
    prisma.user.count({ where: { role: 'doctor', doctorProfile: { verified: true } } }),
    prisma.organization.count({ where: { verified: true } }),
    prisma.appointment.count({ where: { status: 'completed' } }),
    prisma.appointment.count(),
  ]);
  res.json({ verifiedDoctors, verifiedOrganizations, completedAppointments, totalAppointments });
});

export const getMyOrganization = asyncHandler(async (req, res) => {
  const organization = await prisma.organization.findUnique({ where: { id: req.orgActor.organizationId } });
  res.json({ organization, isOwner: req.orgActor.isOwner, permissions: req.orgActor.permissions });
});

// Owner-only — the org's own editable identity fields. Only what actually
// exists on the Organization model (no GSTIN/PAN/tagline/medical-director —
// those fields were never added to the schema, so the Settings page must
// not pretend to edit them).
export const updateMyOrganization = asyncHandler(async (req, res) => {
  if (!req.orgActor.isOwner) return res.status(403).json({ message: 'Only the organization owner can update facility details' });
  const { name, address, city, state, country, registrationNumber, bedCapacity } = req.body;
  const data = {};
  if (name !== undefined) data.name = name;
  if (address !== undefined) data.address = address;
  if (city !== undefined) data.city = city;
  if (state !== undefined) data.state = state;
  if (country !== undefined) data.country = country;
  if (registrationNumber !== undefined) data.registrationNumber = registrationNumber;
  if (bedCapacity !== undefined) data.bedCapacity = Number(bedCapacity) || 0;

  const organization = await prisma.organization.update({ where: { id: req.orgActor.organizationId }, data });
  res.json({ organization });
});

// ---------------------------------------------------------------------------
// Branches (Phase 2 — multi-branch organizations)
// ---------------------------------------------------------------------------

const PUBLIC_BRANCH_SELECT = {
  id: true, name: true, address: true, city: true, state: true, country: true,
  lat: true, lng: true, phone: true, bedCapacity: true,
};

// Public — an org's branch list is exactly as public as its own profile
// (same visibility rule as the org directory itself: only what a visitor
// browsing hospitals should see). Only active branches, never internal
// staff/doctor rosters.
export const listPublicBranches = asyncHandler(async (req, res) => {
  const organization = await prisma.organization.findUnique({ where: { id: req.params.orgId }, select: { verified: true } });
  if (!organization || !organization.verified) return res.status(404).json({ message: 'Organization not found' });
  const branches = await prisma.organizationBranch.findMany({
    where: { organizationId: req.params.orgId, active: true },
    select: PUBLIC_BRANCH_SELECT,
    orderBy: { createdAt: 'asc' },
  });
  res.json({ branches });
});

// Authenticated — the caller's own org, every branch including inactive.
export const listMyBranches = asyncHandler(async (req, res) => {
  const branches = await prisma.organizationBranch.findMany({
    where: { organizationId: req.orgActor.organizationId },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ branches });
});

// Owner-only: creating a location under the org is a structural decision,
// not a day-to-day staff action.
export const createBranch = asyncHandler(async (req, res) => {
  if (!req.orgActor.isOwner) return res.status(403).json({ message: 'Only the organization owner can create a branch' });
  const { name, address, city, state, country, lat, lng, phone, bedCapacity } = req.body;
  if (!name || !address) return res.status(400).json({ message: 'name and address are required' });

  const branch = await prisma.organizationBranch.create({
    data: {
      organizationId: req.orgActor.organizationId,
      name, address,
      city: city || null, state: state || null, country: country || null,
      lat: lat != null ? Number(lat) : null, lng: lng != null ? Number(lng) : null,
      phone: phone || null, bedCapacity: bedCapacity != null ? Number(bedCapacity) : 0,
    },
  });
  res.status(201).json({ branch });
});

async function loadOwnBranch(req) {
  const branch = await prisma.organizationBranch.findUnique({ where: { id: req.params.id } });
  // 404, not 403 — a non-owner org must not learn whether a given branch id
  // exists at all.
  if (!branch || branch.organizationId !== req.orgActor.organizationId) {
    const err = new Error('Branch not found');
    err.status = 404;
    throw err;
  }
  return branch;
}

export const updateBranch = asyncHandler(async (req, res) => {
  if (!req.orgActor.isOwner) return res.status(403).json({ message: 'Only the organization owner can edit a branch' });
  let branch;
  try {
    branch = await loadOwnBranch(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const { name, address, city, state, country, lat, lng, phone, bedCapacity } = req.body;
  const updated = await prisma.organizationBranch.update({
    where: { id: branch.id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(address !== undefined ? { address } : {}),
      ...(city !== undefined ? { city: city || null } : {}),
      ...(state !== undefined ? { state: state || null } : {}),
      ...(country !== undefined ? { country: country || null } : {}),
      ...(lat !== undefined ? { lat: lat != null ? Number(lat) : null } : {}),
      ...(lng !== undefined ? { lng: lng != null ? Number(lng) : null } : {}),
      ...(phone !== undefined ? { phone: phone || null } : {}),
      ...(bedCapacity !== undefined ? { bedCapacity: Number(bedCapacity) } : {}),
    },
  });
  res.json({ branch: updated });
});

// Deactivating/reactivating never touches any doctor/staff/appointment row
// referencing this branch — branchId is nullable everywhere specifically so
// a deactivated branch's history stays intact rather than being cascaded
// away.
export const setBranchActive = asyncHandler(async (req, res) => {
  if (!req.orgActor.isOwner) return res.status(403).json({ message: 'Only the organization owner can change a branch\'s status' });
  let branch;
  try {
    branch = await loadOwnBranch(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const active = req.path.endsWith('/reactivate');
  const updated = await prisma.organizationBranch.update({ where: { id: branch.id }, data: { active } });
  res.json({ branch: updated });
});

// ---------------------------------------------------------------------------
// Doctor / staff branch affiliation (Phase 2)
// ---------------------------------------------------------------------------

// Assigning a doctor or staff member to a specific branch is a
// manage_doctors / manage_staff action respectively, not owner-exclusive —
// mirrors the permission granularity hospitalController.js already uses
// for creating those same records.
export const setDoctorBranch = asyncHandler(async (req, res) => {
  if (!can(req.orgActor, 'manage_doctors')) return res.status(403).json({ message: 'Forbidden' });
  const link = await prisma.doctorOrganization.findUnique({ where: { id: req.params.doctorOrgId } });
  if (!link || link.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Doctor affiliation not found' });
  }
  const { branchId } = req.body;
  if (branchId) {
    const branch = await prisma.organizationBranch.findUnique({ where: { id: branchId } });
    if (!branch || branch.organizationId !== req.orgActor.organizationId) {
      return res.status(400).json({ message: 'branchId must belong to your own organization' });
    }
  }
  const updated = await prisma.doctorOrganization.update({ where: { id: link.id }, data: { branchId: branchId || null } });
  res.json({ doctorOrganization: updated });
});

export const setStaffBranch = asyncHandler(async (req, res) => {
  if (!can(req.orgActor, 'manage_staff')) return res.status(403).json({ message: 'Forbidden' });
  const member = await prisma.organizationMember.findUnique({ where: { id: req.params.memberId } });
  if (!member || member.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Staff member not found' });
  }
  const { branchId } = req.body;
  if (branchId) {
    const branch = await prisma.organizationBranch.findUnique({ where: { id: branchId } });
    if (!branch || branch.organizationId !== req.orgActor.organizationId) {
      return res.status(400).json({ message: 'branchId must belong to your own organization' });
    }
  }
  const updated = await prisma.organizationMember.update({ where: { id: member.id }, data: { branchId: branchId || null } });
  res.json({ member: updated });
});

// Ownership check: holding manage_staff is necessary but not sufficient —
// staff of organization A must not be able to list staff of organization B
// just by putting B's id in the URL, even though they hold the permission.
export const listOrganizationStaff = asyncHandler(async (req, res) => {
  if (req.orgActor.organizationId !== req.params.id) {
    return res.status(404).json({ message: 'Organization not found' });
  }
  const members = await prisma.organizationMember.findMany({
    where: { organizationId: req.params.id },
    include: { user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } } },
  });
  res.json({ staff: members });
});
