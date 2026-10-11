import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { resolveActor } from '../utils/permissions.js';

const PACKAGE_INCLUDE = {
  organization: { select: { id: true, name: true } },
  items: { include: { test: { select: { id: true, name: true, category: true, price: true } } } },
};

// Public — a package's name/description/price/included tests is the same
// class of non-sensitive data as a public doctor or lab-test listing.
export const listHealthPackages = asyncHandler(async (req, res) => {
  const { organizationId, page, limit } = req.query;
  const where = { active: true };
  if (organizationId) where.organizationId = organizationId;

  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : null;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  const total = await prisma.healthPackage.count({ where });
  const packages = await prisma.healthPackage.findMany({
    where,
    include: PACKAGE_INCLUDE,
    orderBy: { createdAt: 'desc' },
    ...(limitNum ? { skip: (pageNum - 1) * limitNum, take: limitNum } : {}),
  });

  res.json({
    packages, total, page: pageNum, limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
  });
});

export const getHealthPackage = asyncHandler(async (req, res) => {
  const pkg = await prisma.healthPackage.findUnique({ where: { id: req.params.id }, include: PACKAGE_INCLUDE });
  if (!pkg || !pkg.active) return res.status(404).json({ message: 'Package not found' });
  res.json({ package: pkg });
});

// A platform-wide package (organizationId null) may only be created/edited
// by an admin; an org-specific package only by that org's own hospital
// owner (staff are not given package-authoring authority here — narrower
// than the general org-permission set, a deliberate default).
async function resolvePackageAuthority(req) {
  if (req.user.role === 'admin') return { organizationId: null, isAdmin: true };
  if (req.user.role === 'hospital') {
    const actor = await resolveActor(req.user);
    if (!actor) return null;
    return { organizationId: actor.organizationId, isAdmin: false };
  }
  return null;
}

async function validateTestIds(testIds, organizationId) {
  if (!Array.isArray(testIds) || testIds.length === 0) return 'testIds must be a non-empty array';
  const tests = await prisma.labTestCatalog.findMany({ where: { id: { in: testIds } } });
  const foundIds = new Set(tests.map((t) => t.id));
  const missing = testIds.filter((id) => !foundIds.has(id));
  if (missing.length) return `The following test ids do not exist: ${missing.join(', ')}`;
  // An org-specific package can only bundle its own facility's tests; a
  // platform-wide (admin) package may draw from any organization's catalog.
  if (organizationId) {
    const foreign = tests.filter((t) => t.organizationId !== organizationId);
    if (foreign.length) return `The following tests do not belong to your organization: ${foreign.map((t) => t.id).join(', ')}`;
  }
  return null;
}

export const createHealthPackage = asyncHandler(async (req, res) => {
  const authority = await resolvePackageAuthority(req);
  if (!authority) return res.status(403).json({ message: 'Forbidden' });

  const { name, description, price, testIds } = req.body;
  if (!name || price === undefined) return res.status(400).json({ message: 'name and price are required' });

  const validationError = await validateTestIds(testIds, authority.organizationId);
  if (validationError) return res.status(400).json({ message: validationError });

  const pkg = await prisma.healthPackage.create({
    data: {
      organizationId: authority.organizationId,
      name, description: description || '', price,
      items: { create: testIds.map((testId) => ({ testId })) },
    },
    include: PACKAGE_INCLUDE,
  });
  res.status(201).json({ package: pkg });
});

async function loadOwnedPackage(req) {
  const pkg = await prisma.healthPackage.findUnique({ where: { id: req.params.id } });
  if (!pkg) { const e = new Error('Package not found'); e.status = 404; throw e; }
  const authority = await resolvePackageAuthority(req);
  if (!authority) { const e = new Error('Forbidden'); e.status = 403; throw e; }
  // Neither side may touch the other's package: an admin's platform-wide
  // package (organizationId null) is off-limits to any hospital, and a
  // hospital may never touch a package outside its own organization.
  if (pkg.organizationId !== authority.organizationId) { const e = new Error('Forbidden'); e.status = 403; throw e; }
  return pkg;
}

export const updateHealthPackage = asyncHandler(async (req, res) => {
  let pkg;
  try {
    pkg = await loadOwnedPackage(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  const { name, description, price, testIds } = req.body;
  if (testIds !== undefined) {
    const validationError = await validateTestIds(testIds, pkg.organizationId);
    if (validationError) return res.status(400).json({ message: validationError });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (testIds !== undefined) {
      await tx.healthPackageItem.deleteMany({ where: { packageId: pkg.id } });
      await tx.healthPackageItem.createMany({ data: testIds.map((testId) => ({ packageId: pkg.id, testId })) });
    }
    return tx.healthPackage.update({
      where: { id: pkg.id },
      data: {
        name: name !== undefined ? name : pkg.name,
        description: description !== undefined ? description : pkg.description,
        price: price !== undefined ? price : pkg.price,
      },
      include: PACKAGE_INCLUDE,
    });
  });
  res.json({ package: updated });
});

export const deactivateHealthPackage = asyncHandler(async (req, res) => {
  let pkg;
  try {
    pkg = await loadOwnedPackage(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const updated = await prisma.healthPackage.update({ where: { id: pkg.id }, data: { active: false } });
  res.json({ package: updated });
});

export const bookHealthPackage = asyncHandler(async (req, res) => {
  const pkg = await prisma.healthPackage.findUnique({ where: { id: req.params.id } });
  if (!pkg || !pkg.active) return res.status(404).json({ message: 'Package not found' });

  const booking = await prisma.healthPackageBooking.create({
    data: { patientId: req.user.id, packageId: pkg.id },
    include: { package: { select: { id: true, name: true, price: true } } },
  });
  res.status(201).json({ booking });
});

export const listMyHealthPackageBookings = asyncHandler(async (req, res) => {
  const bookings = await prisma.healthPackageBooking.findMany({
    where: { patientId: req.user.id },
    include: { package: { include: PACKAGE_INCLUDE } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ bookings });
});
