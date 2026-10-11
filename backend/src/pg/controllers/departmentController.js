import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { can } from '../utils/permissions.js';

// Public — active-only, no internal doctor roster attached. Same
// transparency level as an org's public branch list.
export const listPublicDepartments = asyncHandler(async (req, res) => {
  const organization = await prisma.organization.findUnique({ where: { id: req.params.orgId }, select: { verified: true } });
  if (!organization || !organization.verified) return res.status(404).json({ message: 'Organization not found' });
  const departments = await prisma.department.findMany({
    where: { organizationId: req.params.orgId, active: true },
    select: { id: true, name: true, description: true },
    orderBy: { name: 'asc' },
  });
  res.json({ departments });
});

// Authenticated — the caller's own org, every department including inactive.
export const listMyDepartments = asyncHandler(async (req, res) => {
  const departments = await prisma.department.findMany({
    where: { organizationId: req.orgActor.organizationId },
    orderBy: { name: 'asc' },
  });
  res.json({ departments });
});

// A department is closer to doctor-roster management than general staff
// admin — gated on manage_doctors (which the owner always implicitly holds).
export const createDepartment = asyncHandler(async (req, res) => {
  if (!can(req.orgActor, 'manage_doctors')) return res.status(403).json({ message: 'Forbidden' });
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });

  try {
    const department = await prisma.department.create({
      data: { organizationId: req.orgActor.organizationId, name, description: description || '' },
    });
    res.status(201).json({ department });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ message: 'A department with this name already exists' });
    throw err;
  }
});

async function loadOwnDepartment(req) {
  const department = await prisma.department.findUnique({ where: { id: req.params.id } });
  if (!department || department.organizationId !== req.orgActor.organizationId) {
    const err = new Error('Department not found');
    err.status = 404;
    throw err;
  }
  return department;
}

export const updateDepartment = asyncHandler(async (req, res) => {
  if (!can(req.orgActor, 'manage_doctors')) return res.status(403).json({ message: 'Forbidden' });
  let department;
  try {
    department = await loadOwnDepartment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const { name, description } = req.body;
  try {
    const updated = await prisma.department.update({
      where: { id: department.id },
      data: { ...(name !== undefined ? { name } : {}), ...(description !== undefined ? { description } : {}) },
    });
    res.json({ department: updated });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ message: 'A department with this name already exists' });
    throw err;
  }
});

// Deactivating never removes or reassigns any doctor's departmentId — that
// field is nullable specifically so a deactivated department's history
// stays intact on any affiliation that already pointed at it.
export const setDepartmentActive = asyncHandler(async (req, res) => {
  if (!can(req.orgActor, 'manage_doctors')) return res.status(403).json({ message: 'Forbidden' });
  let department;
  try {
    department = await loadOwnDepartment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const active = req.path.endsWith('/reactivate');
  const updated = await prisma.department.update({ where: { id: department.id }, data: { active } });
  res.json({ department: updated });
});

// Assigns a doctor's org-affiliation row to a department — validated to
// belong to the SAME organization as the doctor affiliation, so a doctor
// can never be pinned to another org's department.
export const setDoctorDepartment = asyncHandler(async (req, res) => {
  if (!can(req.orgActor, 'manage_doctors')) return res.status(403).json({ message: 'Forbidden' });
  const link = await prisma.doctorOrganization.findUnique({ where: { id: req.params.doctorOrgId } });
  if (!link || link.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Doctor affiliation not found' });
  }
  const { departmentId } = req.body;
  if (departmentId) {
    const department = await prisma.department.findUnique({ where: { id: departmentId } });
    if (!department || department.organizationId !== req.orgActor.organizationId) {
      return res.status(400).json({ message: 'departmentId must belong to your own organization' });
    }
  }
  const updated = await prisma.doctorOrganization.update({ where: { id: link.id }, data: { departmentId: departmentId || null } });
  res.json({ doctorOrganization: updated });
});
