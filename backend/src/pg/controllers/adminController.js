import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notifyUser, notifyUsers } from '../services/notifications/index.js';
import { toSafeDocument } from '../utils/documentAccess.js';
import { ALL_PERMISSION_KEYS, STAFF_ROLES } from '../utils/permissions.js';
import { getProvider } from '../services/payments/index.js';
import { reconcilePaymentRefunded } from '../services/payments/reconciliation.js';
import { getProvider as getWhatsAppProvider } from '../services/whatsapp/index.js';

// Same threshold as authController.js's self-registration path — an
// admin-created account should never be allowed a weaker password than
// one a user could set for themselves.
const MIN_PASSWORD_LENGTH = 8;

function pagination(query, defaultLimit = 20) {
  // parseInt on a non-numeric limit/page (e.g. "?limit=abc") yields NaN,
  // which would silently propagate into Prisma's take/skip — guard both
  // against that explicitly rather than trusting the client-supplied
  // string is well-formed.
  const parsedLimit = parseInt(query.limit, 10);
  const limitNum = query.limit && Number.isFinite(parsedLimit) ? Math.max(1, Math.min(100, parsedLimit)) : defaultLimit;
  const parsedPage = parseInt(query.page, 10);
  const pageNum = query.page && Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;
  return { limitNum, pageNum, skip: (pageNum - 1) * limitNum, take: limitNum };
}
function pageMeta(total, pageNum, limitNum) {
  return { total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) };
}

export const createHospital = asyncHandler(async (req, res) => {
  const { name, email, password, phone, profileType, address } = req.body;
  if (!name || !email || !password || !profileType || !address) {
    return res.status(400).json({ message: 'name, email, password, profileType, and address are required' });
  }
  if (!['hospital', 'clinic'].includes(profileType)) {
    return res.status(400).json({ message: 'profileType must be hospital or clinic' });
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return res.status(409).json({ message: 'Email already registered' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { name, email: email.toLowerCase(), passwordHash, phone, role: 'hospital' } });
  const organization = await prisma.organization.create({
    data: { ownerId: user.id, type: profileType, name, address, verified: true, verifiedAt: new Date(), verifiedById: req.user.id },
  });
  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'create_hospital', targetType: 'hospital', targetId: organization.id, description: `Created facility profile for ${name}` },
  });

  res.status(201).json({ organization, owner: { id: user.id, name: user.name, email: user.email } });
});

const ORG_SORT_MAP = {
  name_asc: { name: 'asc' },
  name_desc: { name: 'desc' },
  joined_asc: { createdAt: 'asc' },
  joined_desc: { createdAt: 'desc' },
};

export const listHospitals = asyncHandler(async (req, res) => {
  const { search, type, city, verified, status, sortBy } = req.query;
  const where = {};
  if (search) where.name = { contains: search, mode: 'insensitive' };
  if (type) where.type = type;
  if (city) where.city = { equals: city, mode: 'insensitive' };
  if (verified !== undefined) where.verified = verified === 'true';
  if (status) where.owner = { accountStatus: status };

  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const orderBy = ORG_SORT_MAP[sortBy] || { createdAt: 'desc' };
  const [total, organizations] = await Promise.all([
    prisma.organization.count({ where }),
    prisma.organization.findMany({
      where,
      include: {
        owner: { select: { id: true, name: true, email: true, accountStatus: true } },
        _count: { select: { doctorAffiliations: true, members: true } },
      },
      orderBy,
      skip, take,
    }),
  ]);

  // Real appointment volume/completion per facility this month — same
  // grouped-query-over-the-current-page approach as the doctor/patient
  // enrichment in listUsers, to avoid ever fabricating this on the
  // frontend.
  let statsByOrgId = new Map();
  if (organizations.length) {
    const orgIds = organizations.map((o) => o.id);
    const startOfMonth = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString().slice(0, 10);
    const [statusCounts, thisMonthCounts] = await Promise.all([
      prisma.appointment.groupBy({ by: ['organizationId', 'status'], where: { organizationId: { in: orgIds } }, _count: true }),
      prisma.appointment.groupBy({ by: ['organizationId'], where: { organizationId: { in: orgIds }, date: { gte: startOfMonth } }, _count: true }),
    ]);
    const thisMonthByOrgId = new Map(thisMonthCounts.map((c) => [c.organizationId, c._count]));
    const tallyByOrgId = new Map();
    for (const row of statusCounts) {
      const t = tallyByOrgId.get(row.organizationId) || { total: 0, completed: 0 };
      t.total += row._count;
      if (row.status === 'completed') t.completed += row._count;
      tallyByOrgId.set(row.organizationId, t);
    }
    statsByOrgId = new Map(
      organizations.map((o) => {
        const t = tallyByOrgId.get(o.id) || { total: 0, completed: 0 };
        return [o.id, {
          appointmentsThisMonth: thisMonthByOrgId.get(o.id) || 0,
          completionRatePct: t.total > 0 ? Math.round((t.completed / t.total) * 1000) / 10 : null,
        }];
      }),
    );
  }

  res.json({
    organizations: organizations.map((o) => ({ ...o, ...(statsByOrgId.get(o.id) || {}) })),
    ...pageMeta(total, pageNum, limitNum),
  });
});

export const listOrganizationCities = asyncHandler(async (req, res) => {
  const rows = await prisma.organization.findMany({
    where: { city: { not: null } },
    select: { city: true },
    distinct: ['city'],
    orderBy: { city: 'asc' },
  });
  res.json({ cities: rows.map((r) => r.city).filter(Boolean) });
});

export const getHospitalMetrics = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfThisMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [total, verifiedCount, activeAccounts, pendingVerification, newThisMonth, needsAttention, doctorLinkTotal] = await Promise.all([
    prisma.organization.count(),
    prisma.organization.count({ where: { verified: true } }),
    prisma.organization.count({ where: { owner: { accountStatus: 'active' } } }),
    prisma.organization.count({ where: { verified: false } }),
    prisma.organization.count({ where: { createdAt: { gte: startOfThisMonth } } }),
    prisma.organization.count({ where: { OR: [{ verified: false }, { owner: { accountStatus: { in: ['restricted', 'blocked'] } } }] } }),
    prisma.doctorOrganization.count(),
  ]);
  const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);
  res.json({
    total, verified: verifiedCount, activeAccounts, pendingVerification, newThisMonth, needsAttention,
    totalDoctorsLinked: doctorLinkTotal,
    verifiedRatioPct: pct(verifiedCount, total), activeRatioPct: pct(activeAccounts, total),
  });
});

export const getHospitalDetail = asyncHandler(async (req, res) => {
  const organization = await prisma.organization.findUnique({
    where: { id: req.params.id },
    include: {
      owner: { select: { id: true, name: true, email: true, phone: true, accountStatus: true, moderationReason: true } },
      verifiedBy: { select: { id: true, name: true } },
      _count: { select: { doctorAffiliations: true, members: true, appointments: true } },
    },
  });
  if (!organization) return res.status(404).json({ message: 'Organization not found' });

  const [doctors, staff] = await Promise.all([
    prisma.doctorOrganization.findMany({
      where: { organizationId: organization.id },
      include: { doctor: { select: { id: true, name: true, email: true, doctorProfile: { select: { specialty: true, verified: true, avgRating: true } } } } },
    }),
    prisma.organizationMember.findMany({
      where: { organizationId: organization.id },
      include: { user: { select: { id: true, name: true, email: true, accountStatus: true } } },
    }),
  ]);

  res.json({ organization, doctors, staff });
});

export const reviewHospitalVerification = asyncHandler(async (req, res) => {
  const { verified } = req.body;
  if (typeof verified !== 'boolean') return res.status(400).json({ message: 'verified (boolean) is required' });

  const organization = await prisma.organization.findUnique({ where: { id: req.params.id } });
  if (!organization) return res.status(404).json({ message: 'Organization not found' });

  const updated = await prisma.organization.update({
    where: { id: req.params.id },
    data: verified
      ? { verified: true, verifiedAt: new Date(), verifiedById: req.user.id }
      : { verified: false, verifiedAt: null, verifiedById: null },
  });
  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: verified ? 'verify_hospital' : 'unverify_hospital',
      targetType: 'hospital', targetId: organization.id, description: `${verified ? 'Verified' : 'Un-verified'} facility ${organization.name}`,
    },
  });

  res.json({ organization: updated });

  notifyUser(organization.ownerId, {
    actor: req.user.id, type: verified ? 'hospital_verified' : 'hospital_unverified', category: 'account', priority: 'normal',
    title: verified ? 'Facility profile verified' : 'Facility verification revoked',
    message: verified ? 'Your facility profile has been verified and is now visible to patients.' : 'Your facility verification has been revoked pending review.',
    entityType: 'organization', entityId: organization.id,
  }).catch((err) => console.error('Hospital-verification notification failed:', err));
});

export const listUnverifiedDoctors = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    where: { role: 'doctor', doctorProfile: { verified: false } },
    select: {
      id: true, name: true, email: true, phone: true, createdAt: true,
      doctorProfile: true,
      doctorOrganizations: { include: { organization: { select: { id: true, name: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ doctors: users });
});

export const verifyDoctor = asyncHandler(async (req, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.params.id } });
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

  const updated = await prisma.doctorProfile.update({
    where: { userId: req.params.id },
    data: { verified: true, verifiedAt: new Date(), verifiedById: req.user.id },
  });
  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'verify_doctor', targetType: 'doctor', targetId: req.params.id, description: 'Verified doctor profile' },
  });

  const user = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, name: true, email: true } });
  res.json({ doctor: updated, user });

  notifyUser(req.params.id, {
    actor: req.user.id, type: 'doctor_verified', category: 'account', priority: 'normal',
    title: 'Doctor profile verified',
    message: 'Your profile has been verified and is now visible to patients.',
    entityType: 'doctor', entityId: req.params.id, actionUrl: '/doctor/profile',
  }).catch((err) => console.error('Doctor-verification notification failed:', err));
});

// --- Platform overview (dashboard metrics) -----------------------------------

export const getOverview = asyncHandler(async (req, res) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const [
    roleCounts, appointmentCounts, orgCount, doctorCount, unverifiedDoctorCount,
    recentSecurityEvents, recentAuditLogs, paymentStats, appointmentsToday,
  ] = await Promise.all([
    prisma.user.groupBy({ by: ['role'], _count: true }),
    prisma.appointment.groupBy({ by: ['status'], _count: true }),
    prisma.organization.count(),
    prisma.doctorProfile.count(),
    prisma.doctorProfile.count({ where: { verified: false } }),
    prisma.securityEvent.findMany({ where: { status: 'open' }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.adminAuditLog.findMany({ include: { admin: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.payment.groupBy({ by: ['status'], _count: true, _sum: { amount: true } }),
    prisma.appointment.count({ where: { date: todayKey } }),
  ]);

  res.json({
    roleCounts: Object.fromEntries(roleCounts.map((r) => [r.role, r._count])),
    appointmentCounts: Object.fromEntries(appointmentCounts.map((a) => [a.status, a._count])),
    appointmentsToday,
    organizations: orgCount,
    doctors: doctorCount,
    unverifiedDoctors: unverifiedDoctorCount,
    recentSecurityEvents,
    recentAuditLogs,
    paymentStats: paymentStats.map((p) => ({ status: p.status, count: p._count, totalAmount: p._sum.amount })),
  });
});

// --- Users --------------------------------------------------------------------

const USER_LIST_SELECT = {
  id: true, name: true, email: true, phone: true, role: true, accountStatus: true,
  riskScore: true, riskLevel: true, createdAt: true, lastLoginAt: true,
  locationCity: true, locationState: true,
  doctorProfile: { select: { specialty: true, experienceYears: true, verified: true, avgRating: true, ratingCount: true } },
  doctorOrganizations: { select: { organization: { select: { id: true, name: true } } } },
  organizationMemberships: { select: { staffRole: true, organization: { select: { id: true, name: true } } } },
};

const USER_SORT_MAP = {
  name_asc: { name: 'asc' },
  name_desc: { name: 'desc' },
  joined_asc: { createdAt: 'asc' },
  joined_desc: { createdAt: 'desc' },
  risk_desc: { riskScore: 'desc' },
};

export const listUsers = asyncHandler(async (req, res) => {
  const { role, status, search, city, sortBy, verified, specialty, staffRole, organizationId } = req.query;
  const where = {};
  if (role) where.role = role;
  if (status) where.accountStatus = status;
  if (city) where.locationCity = { equals: city, mode: 'insensitive' };
  // Doctor-only: filter on DoctorProfile fields via the relation.
  if (verified !== undefined || specialty) {
    where.doctorProfile = {
      ...(verified !== undefined ? { verified: verified === 'true' } : {}),
      ...(specialty ? { specialty } : {}),
    };
  }
  // Staff-only: filter on OrganizationMember fields via the relation.
  if (staffRole || organizationId) {
    if (staffRole && !STAFF_ROLES.includes(staffRole)) {
      return res.status(400).json({ message: `staffRole must be one of: ${STAFF_ROLES.join(', ')}` });
    }
    where.organizationMemberships = {
      some: { ...(staffRole ? { staffRole } : {}), ...(organizationId ? { organizationId } : {}) },
    };
  }
  if (search) {
    const like = { contains: search, mode: 'insensitive' };
    where.OR = [{ name: like }, { email: like }, { phone: like }];
  }
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const orderBy = USER_SORT_MAP[sortBy] || { createdAt: 'desc' };
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, select: USER_LIST_SELECT, orderBy, skip, take }),
  ]);

  // For patient rows only: enrich with a real appointment count and most
  // recent appointment, in two grouped queries rather than one per row —
  // cheap at list-page scale (<=100 ids) and avoids ever fabricating this
  // data on the frontend.
  let appointmentSummaryByPatientId = new Map();
  if (role === 'patient' && users.length) {
    const patientIds = users.map((u) => u.id);
    const [counts, recent] = await Promise.all([
      prisma.appointment.groupBy({ by: ['patientId'], where: { patientId: { in: patientIds } }, _count: true }),
      prisma.appointment.findMany({
        where: { patientId: { in: patientIds } },
        select: { patientId: true, date: true, timeSlot: true, doctor: { select: { name: true } } },
        orderBy: [{ date: 'desc' }, { timeSlot: 'desc' }],
      }),
    ]);
    const countByPatientId = new Map(counts.map((c) => [c.patientId, c._count]));
    for (const appt of recent) {
      if (!appointmentSummaryByPatientId.has(appt.patientId)) {
        appointmentSummaryByPatientId.set(appt.patientId, {
          date: appt.date, doctorName: appt.doctor?.name || null,
        });
      }
    }
    appointmentSummaryByPatientId = new Map(
      users.map((u) => [
        u.id,
        { appointmentsCount: countByPatientId.get(u.id) || 0, lastAppointment: appointmentSummaryByPatientId.get(u.id) || null },
      ]),
    );
  }

  // For doctor rows only: enrich with real appointment volume/completion
  // stats and the doctor's next open slot — same "grouped queries over
  // the current page's ids" approach as the patient enrichment above.
  let doctorStatsById = new Map();
  if (role === 'doctor' && users.length) {
    const doctorIds = users.map((u) => u.id);
    const startOfMonth = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString().slice(0, 10);
    const now = new Date();
    const [statusCounts, thisMonthCounts, nextSlots] = await Promise.all([
      prisma.appointment.groupBy({ by: ['doctorId', 'status'], where: { doctorId: { in: doctorIds } }, _count: true }),
      prisma.appointment.groupBy({ by: ['doctorId'], where: { doctorId: { in: doctorIds }, date: { gte: startOfMonth } }, _count: true }),
      prisma.appointmentSlot.findMany({
        where: { doctorId: { in: doctorIds }, status: 'open', slotStart: { gte: now } },
        select: { doctorId: true, slotStart: true },
        orderBy: { slotStart: 'asc' },
      }),
    ]);
    const thisMonthByDoctorId = new Map(thisMonthCounts.map((c) => [c.doctorId, c._count]));
    const nextSlotByDoctorId = new Map();
    for (const slot of nextSlots) {
      if (!nextSlotByDoctorId.has(slot.doctorId)) nextSlotByDoctorId.set(slot.doctorId, slot.slotStart);
    }
    const tallyByDoctorId = new Map();
    for (const row of statusCounts) {
      const t = tallyByDoctorId.get(row.doctorId) || { total: 0, completed: 0, cancelledLike: 0 };
      t.total += row._count;
      if (row.status === 'completed') t.completed += row._count;
      if (['cancelled', 'rejected', 'blocked'].includes(row.status)) t.cancelledLike += row._count;
      tallyByDoctorId.set(row.doctorId, t);
    }
    doctorStatsById = new Map(
      users.map((u) => {
        const t = tallyByDoctorId.get(u.id) || { total: 0, completed: 0, cancelledLike: 0 };
        return [u.id, {
          appointmentsThisMonth: thisMonthByDoctorId.get(u.id) || 0,
          totalConsults: t.completed,
          completionRatePct: t.total > 0 ? Math.round((t.completed / t.total) * 1000) / 10 : null,
          nextAvailableSlot: nextSlotByDoctorId.get(u.id) || null,
        }];
      }),
    );
  }

  res.json({
    users: users.map((u) => ({
      ...u,
      ...(appointmentSummaryByPatientId.has(u.id) ? appointmentSummaryByPatientId.get(u.id) : {}),
      ...(doctorStatsById.has(u.id) ? doctorStatsById.get(u.id) : {}),
    })),
    ...pageMeta(total, pageNum, limitNum),
  });
});

export const listUserCities = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const rows = await prisma.user.findMany({
    where: { ...(role ? { role } : {}), locationCity: { not: null } },
    select: { locationCity: true },
    distinct: ['locationCity'],
    orderBy: { locationCity: 'asc' },
  });
  res.json({ cities: rows.map((r) => r.locationCity).filter(Boolean) });
});

export const listDoctorSpecialties = asyncHandler(async (req, res) => {
  const rows = await prisma.doctorProfile.findMany({
    select: { specialty: true },
    distinct: ['specialty'],
    orderBy: { specialty: 'asc' },
  });
  res.json({ specialties: rows.map((r) => r.specialty).filter(Boolean) });
});

// A doctor's real weekly working-hours schedule (Phase 5's
// DoctorAvailability model) — reused by the Doctors admin page's
// schedule tab instead of any fabricated slot list.
export const getDoctorAvailabilityForAdmin = asyncHandler(async (req, res) => {
  const rows = await prisma.doctorAvailability.findMany({
    where: { doctorId: req.params.id },
    include: { organization: { select: { id: true, name: true } } },
    orderBy: { dayOfWeek: 'asc' },
  });
  res.json({ availability: rows });
});

// Generic KPI-card summary for a role, reused by the Users/Doctors/
// Hospitals/Staff admin pages (they all render the same 4-card layout).
// Growth percentages compare this-calendar-month signups against last
// calendar month's — real counts, not simulated deltas.
export const getUserMetrics = asyncHandler(async (req, res) => {
  const { role } = req.query;
  if (!role) return res.status(400).json({ message: 'role is required' });

  const now = new Date();
  const startOfThisMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const startOfLastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

  const [total, active, newThisMonth, newLastMonth, needsAttention] = await Promise.all([
    prisma.user.count({ where: { role } }),
    prisma.user.count({ where: { role, accountStatus: 'active' } }),
    prisma.user.count({ where: { role, createdAt: { gte: startOfThisMonth } } }),
    prisma.user.count({ where: { role, createdAt: { gte: startOfLastMonth, lt: startOfThisMonth } } }),
    prisma.user.count({ where: { role, accountStatus: { in: ['restricted', 'blocked'] } } }),
  ]);

  const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);
  const metrics = {
    total, active, newThisMonth, needsAttention,
    activeRatioPct: pct(active, total),
    newGrowthPct: newLastMonth > 0 ? pct(newThisMonth - newLastMonth, newLastMonth) : null,
    totalGrowthPct: null,
  };

  // Doctor-only extras: pending-verification count and a real platform-
  // wide appointment-completion rate (used by the Doctors KPI cards).
  if (role === 'doctor') {
    const [pendingVerification, statusCounts] = await Promise.all([
      prisma.doctorProfile.count({ where: { verified: false } }),
      prisma.appointment.groupBy({ by: ['status'], _count: true }),
    ]);
    const totalAppts = statusCounts.reduce((sum, s) => sum + s._count, 0);
    const completedAppts = statusCounts.find((s) => s.status === 'completed')?._count || 0;
    metrics.pendingVerification = pendingVerification;
    metrics.avgCompletionRatePct = pct(completedAppts, totalAppts);
  }

  res.json(metrics);
});

export const getUserDetail = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: {
      id: true, name: true, email: true, phone: true, role: true, accountStatus: true,
      accessRestrictions: true, moderationReason: true, riskScore: true, riskLevel: true,
      locationCity: true, locationState: true, locationCountry: true,
      createdAt: true, lastLoginAt: true, loginCount: true,
    },
  });
  if (!user) return res.status(404).json({ message: 'User not found' });

  let profile = null;
  let permissions = null;
  if (user.role === 'patient') profile = await prisma.patientProfile.findUnique({ where: { userId: user.id } });
  else if (user.role === 'doctor') profile = await prisma.doctorProfile.findUnique({ where: { userId: user.id } });
  else if (user.role === 'hospital') profile = await prisma.organization.findUnique({ where: { ownerId: user.id } });
  else if (user.role === 'staff') {
    profile = await prisma.organizationMember.findUnique({
      where: { userId: user.id },
      include: { organization: { select: { id: true, name: true } } },
    });
    const grants = await prisma.userPermission.findMany({ where: { userId: user.id }, include: { permission: true } });
    permissions = grants.map((g) => g.permission.key);
  }

  const securityEvents = await prisma.securityEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 10 });
  res.json({ user, profile, permissions, securityEvents });
});

export const updateStaffPermissions = asyncHandler(async (req, res) => {
  const { permissionKeys } = req.body;
  if (!Array.isArray(permissionKeys) || permissionKeys.some((k) => !ALL_PERMISSION_KEYS.includes(k))) {
    return res.status(400).json({ message: `permissionKeys must be an array of: ${ALL_PERMISSION_KEYS.join(', ')}` });
  }
  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target || target.role !== 'staff') return res.status(404).json({ message: 'Staff member not found' });

  const permissionRows = await prisma.permission.findMany({ where: { key: { in: permissionKeys } } });
  await prisma.$transaction([
    prisma.userPermission.deleteMany({ where: { userId: req.params.id } }),
    ...permissionRows.map((p) =>
      prisma.userPermission.create({ data: { userId: req.params.id, permissionId: p.id, grantedById: req.user.id } }),
    ),
  ]);
  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'update_staff_permissions', targetType: 'user', targetId: req.params.id,
      description: `Updated permissions for ${target.email}`, metadata: { permissionKeys },
    },
  });

  res.json({ permissions: permissionKeys });

  notifyUser(req.params.id, {
    actor: req.user.id, type: 'permissions_updated', category: 'account', priority: 'normal',
    title: 'Access permissions updated', message: 'Your staff access permissions were updated by an administrator.',
    entityType: 'user', entityId: req.params.id,
  }).catch((err) => console.error('Staff-permission notification failed:', err));
});

// Real session/device metadata (Phase 3's RefreshToken rows) — never the
// token hash itself, just who/when/where a session was issued from and
// whether it's still active. Reused by the Staff and Security admin
// pages for "active sessions" style views instead of fabricating one.
export const getUserSessions = asyncHandler(async (req, res) => {
  const sessions = await prisma.refreshToken.findMany({
    where: { userId: req.params.id },
    select: { id: true, userAgent: true, ip: true, createdAt: true, expiresAt: true, revokedAt: true },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  res.json({
    sessions: sessions.map((s) => ({
      ...s,
      status: s.revokedAt ? 'revoked' : new Date(s.expiresAt) < new Date() ? 'expired' : 'active',
    })),
  });
});

export const revokeUserSession = asyncHandler(async (req, res) => {
  const session = await prisma.refreshToken.findUnique({ where: { id: req.params.sessionId } });
  if (!session || session.userId !== req.params.id) return res.status(404).json({ message: 'Session not found' });

  await prisma.refreshToken.update({ where: { id: req.params.sessionId }, data: { revokedAt: new Date() } });
  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'revoke_session', targetType: 'user', targetId: req.params.id, description: 'Revoked an active session' },
  });

  res.json({ message: 'Session revoked' });
});

const ALLOWED_RESTRICTIONS = ['appointment_booking', 'appointment_management', 'profile_management', 'user_management', 'billing', 'medical_records'];

export const updateUserAccess = asyncHandler(async (req, res) => {
  const { accountStatus, accessRestrictions, moderationReason } = req.body;
  if (req.params.id === req.user.id) return res.status(400).json({ message: 'Cannot modify your own account' });

  const target = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!target) return res.status(404).json({ message: 'User not found' });
  if (target.role === 'admin') return res.status(403).json({ message: 'Cannot moderate another admin' });

  if (accountStatus !== undefined && !['active', 'restricted', 'blocked'].includes(accountStatus)) {
    return res.status(400).json({ message: 'accountStatus must be active, restricted, or blocked' });
  }
  if (accessRestrictions !== undefined) {
    if (!Array.isArray(accessRestrictions) || accessRestrictions.some((r) => !ALLOWED_RESTRICTIONS.includes(r))) {
      return res.status(400).json({ message: `accessRestrictions must be an array of: ${ALLOWED_RESTRICTIONS.join(', ')}` });
    }
  }

  const updated = await prisma.user.update({
    where: { id: req.params.id },
    data: {
      ...(accountStatus !== undefined ? { accountStatus } : {}),
      ...(accessRestrictions !== undefined ? { accessRestrictions } : {}),
      ...(moderationReason !== undefined ? { moderationReason } : {}),
    },
    select: { ...USER_LIST_SELECT, accessRestrictions: true, moderationReason: true },
  });
  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'update_user_access', targetType: 'user', targetId: req.params.id,
      description: `Updated access for ${target.email}`, metadata: { accountStatus, accessRestrictions, moderationReason },
    },
  });

  res.json({ user: updated });

  notifyUser(req.params.id, {
    actor: req.user.id, type: 'account_access_updated', category: 'account', priority: 'high',
    title: 'Account access updated',
    message: accountStatus === 'blocked' ? 'Your account has been blocked by an administrator.' : 'Your account access settings were updated by an administrator.',
    entityType: 'user', entityId: req.params.id,
  }).catch((err) => console.error('Account-access notification failed:', err));
});

// --- Security events ------------------------------------------------------------

export const listSecurityEvents = asyncHandler(async (req, res) => {
  const { status, severity } = req.query;
  const where = {};
  if (status) where.status = status;
  if (severity) where.severity = severity;
  const { limitNum, pageNum, skip, take } = pagination(req.query);

  const [total, events] = await Promise.all([
    prisma.securityEvent.count({ where }),
    prisma.securityEvent.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
  ]);
  const userIds = [...new Set(events.map((e) => e.userId).filter(Boolean))];
  const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true, role: true } });
  const userById = new Map(users.map((u) => [u.id, u]));

  res.json({ events: events.map((e) => ({ ...e, user: e.userId ? userById.get(e.userId) || null : null })), ...pageMeta(total, pageNum, limitNum) });
});

const SECURITY_EVENT_TYPES = ['fake_profile', 'spam', 'misbehavior', 'unusual_activity', 'access_violation'];
const SEVERITIES = ['low', 'medium', 'high', 'critical'];

// Manually-logged incidents (the "Create Incident" flow) become real
// SecurityEvent rows — same model automated risk detection writes to —
// rather than a fake client-only record, so they show up in the same
// queue and audit trail as every other security event.
export const createSecurityEvent = asyncHandler(async (req, res) => {
  const { type, severity, title, description, userId } = req.body;
  if (!SECURITY_EVENT_TYPES.includes(type)) return res.status(400).json({ message: `type must be one of: ${SECURITY_EVENT_TYPES.join(', ')}` });
  if (!SEVERITIES.includes(severity)) return res.status(400).json({ message: `severity must be one of: ${SEVERITIES.join(', ')}` });
  if (!title?.trim() || !description?.trim()) return res.status(400).json({ message: 'title and description are required' });

  if (userId) {
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) return res.status(404).json({ message: 'userId does not match an existing user' });
  }

  const event = await prisma.securityEvent.create({
    data: {
      type, severity, title: title.trim(), description: description.trim(), userId: userId || null,
      status: 'open', score: { low: 20, medium: 40, high: 65, critical: 90 }[severity],
      signals: ['Manually logged by administrator'], evidence: { source: 'manual_admin_entry', createdBy: req.user.id },
    },
  });
  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'create_security_incident', targetType: 'security_event', targetId: event.id, description: `Logged incident: ${title.trim()}` },
  });

  res.status(201).json({ event });
});

// Cross-user session directory (Phase 3's RefreshToken rows) — the
// Security page's "Active Sessions" tab. Same underlying data as
// getUserSessions, just not scoped to one user.
export const listAllSessions = asyncHandler(async (req, res) => {
  const { status, role } = req.query;
  const where = {};
  if (status === 'active') { where.revokedAt = null; where.expiresAt = { gt: new Date() }; }
  else if (status === 'revoked') where.revokedAt = { not: null };
  else if (status === 'expired') { where.revokedAt = null; where.expiresAt = { lte: new Date() }; }
  if (role) where.user = { role };

  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const [total, sessions] = await Promise.all([
    prisma.refreshToken.count({ where }),
    prisma.refreshToken.findMany({
      where,
      select: {
        id: true, userAgent: true, ip: true, createdAt: true, expiresAt: true, revokedAt: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' }, skip, take,
    }),
  ]);

  res.json({
    sessions: sessions.map((s) => ({
      ...s, status: s.revokedAt ? 'revoked' : new Date(s.expiresAt) < new Date() ? 'expired' : 'active',
    })),
    ...pageMeta(total, pageNum, limitNum),
  });
});

export const reviewSecurityEvent = asyncHandler(async (req, res) => {
  const { status, resolutionNote } = req.body;
  if (!['open', 'investigating', 'resolved', 'dismissed'].includes(status)) {
    return res.status(400).json({ message: 'status must be one of: open, investigating, resolved, dismissed' });
  }
  const event = await prisma.securityEvent.findUnique({ where: { id: req.params.id } });
  if (!event) return res.status(404).json({ message: 'Security event not found' });

  const updated = await prisma.securityEvent.update({
    where: { id: req.params.id },
    data: { status, resolutionNote: resolutionNote ?? event.resolutionNote, reviewedById: req.user.id, reviewedAt: new Date() },
  });
  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'review_security_event', targetType: 'security_event', targetId: req.params.id, description: `Marked security event as ${status}` },
  });

  res.json({ event: updated });
});

// --- Admin audit logs -----------------------------------------------------------

export const listAdminAuditLogs = asyncHandler(async (req, res) => {
  const { targetId, targetType, actions } = req.query;
  const where = {};
  if (targetId) where.targetId = targetId;
  if (targetType) where.targetType = targetType;
  if (actions) where.action = { in: actions.split(',').map((a) => a.trim()).filter(Boolean) };
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const [total, logs] = await Promise.all([
    prisma.adminAuditLog.count({ where }),
    prisma.adminAuditLog.findMany({ where, include: { admin: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
  ]);
  res.json({ logs, ...pageMeta(total, pageNum, limitNum) });
});

// --- Cross-org activity logs (hospital/staff operational actions) ---------------

export const listActivityLogs = asyncHandler(async (req, res) => {
  const { organizationId } = req.query;
  const where = {};
  if (organizationId) where.organizationId = organizationId;
  const { limitNum, pageNum, skip, take } = pagination(req.query);

  const [total, logs] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({ where, include: { organization: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
  ]);
  res.json({ logs, ...pageMeta(total, pageNum, limitNum) });
});

// --- Cross-org appointments -------------------------------------------------------

export const getAppointmentMetrics = asyncHandler(async (req, res) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const [todayAppointments, pendingConfirmation, completedToday, cancellationsToday, stalePending, unassigned] = await Promise.all([
    prisma.appointment.count({ where: { date: todayKey } }),
    prisma.appointment.count({ where: { date: todayKey, status: 'pending' } }),
    prisma.appointment.count({ where: { date: todayKey, status: 'completed' } }),
    prisma.appointment.count({ where: { date: todayKey, status: { in: ['cancelled', 'rejected'] } } }),
    prisma.appointment.count({ where: { status: 'pending', createdAt: { lt: twoHoursAgo } } }),
    prisma.appointment.count({ where: { status: 'pending', doctorId: null } }),
  ]);
  res.json({
    todayAppointments, pendingConfirmation, completedToday, cancellationsToday,
    requiringAttention: stalePending + unassigned, stalePending, unassigned,
  });
});

export const listAllAppointments = asyncHandler(async (req, res) => {
  const { status, patientId, doctorId, organizationId, type, specialty, dateFrom, dateTo, search, invoiceStatus, sortBy } = req.query;
  const where = {};
  if (status) {
    const statuses = status.split(',').map((s) => s.trim()).filter(Boolean);
    if (statuses.length) where.status = { in: statuses };
  }
  if (patientId) where.patientId = patientId;
  if (doctorId) where.doctorId = doctorId;
  if (organizationId) where.organizationId = organizationId;
  if (type) {
    const types = type.split(',').map((t) => t.trim()).filter(Boolean);
    if (types.length) where.type = { in: types };
  }
  if (specialty) where.doctor = { doctorProfile: { specialty } };
  if (dateFrom || dateTo) {
    where.date = {};
    if (dateFrom) where.date.gte = dateFrom;
    if (dateTo) where.date.lte = dateTo;
  }
  if (invoiceStatus) where.invoice = { status: invoiceStatus };
  if (search) {
    const like = { contains: search, mode: 'insensitive' };
    where.OR = [{ patient: { name: like } }, { doctor: { name: like } }, { organization: { name: like } }];
  }
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const orderBy = sortBy === 'time_asc' ? [{ date: 'asc' }, { timeSlot: 'asc' }] : sortBy === 'time_desc' ? [{ date: 'desc' }, { timeSlot: 'desc' }] : { createdAt: 'desc' };

  const [total, appointments] = await Promise.all([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      include: {
        patient: { select: { id: true, name: true, email: true, phone: true } },
        doctor: { select: { id: true, name: true, email: true, doctorProfile: { select: { specialty: true } } } },
        organization: { select: { id: true, name: true } },
        // One Invoice per appointment (Invoice.appointmentId is unique);
        // an invoice can have multiple Payment attempts (retries) — most
        // recent first, so payments[0] is the appointment's current
        // effective payment state (Invoice.status alone can't show
        // 'refunded', that only lives on Payment.status).
        invoice: {
          select: { id: true, status: true, totalAmount: true, payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
        },
      },
      orderBy, skip, take,
    }),
  ]);
  res.json({ appointments, ...pageMeta(total, pageNum, limitNum) });
});

// Admin-scoped status transition — unlike appointmentController.js's
// updateStatus (patient/doctor-owned, ownership-checked), an admin needs
// to act on any appointment regardless of who it belongs to, same
// precedent as refundPaymentForAdmin bypassing org-ownership for
// payments. Only real AppointmentStatus enum values are accepted here —
// there is no 'checked_in' or 'rescheduled' pseudo-status in the schema,
// so this endpoint can never produce one. 'no_show' keeps the same
// business rule as the patient/doctor-facing endpoint (only after the
// slot's end time has passed).
const ADMIN_APPOINTMENT_TRANSITIONS = ['confirmed', 'completed', 'cancelled', 'rejected', 'blocked', 'no_show'];

export const updateAppointmentStatusForAdmin = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  if (!ADMIN_APPOINTMENT_TRANSITIONS.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${ADMIN_APPOINTMENT_TRANSITIONS.join(', ')}` });
  }
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

  if (status === 'no_show') {
    const slot = appointment.slotId ? await prisma.appointmentSlot.findUnique({ where: { id: appointment.slotId } }) : null;
    if (slot && slot.slotEnd > new Date()) {
      return res.status(400).json({ message: 'Cannot mark no-show before the appointment time has passed' });
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.appointment.update({
      where: { id: appointment.id },
      data: { status },
      include: {
        patient: { select: { id: true, name: true, email: true } },
        doctor: { select: { id: true, name: true, email: true } },
        organization: { select: { id: true, name: true } },
      },
    });
    await tx.appointmentStatusHistory.create({
      data: { appointmentId: appointment.id, fromStatus: appointment.status, toStatus: status, changedById: req.user.id, reason: reason || '' },
    });
    // Cancelling releases the slot back to the pool, same as the normal
    // patient/doctor-facing transition.
    if (status === 'cancelled' && appointment.slotId) {
      await tx.appointmentSlot.update({ where: { id: appointment.slotId }, data: { status: 'open' } });
    }
    return next;
  });

  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'update_appointment_status', targetType: 'appointment', targetId: appointment.id,
      description: `Changed appointment status from ${appointment.status} to ${status}`,
      metadata: { fromStatus: appointment.status, toStatus: status, reason },
    },
  });

  res.json({ appointment: updated });

  notifyUser(updated.patientId, {
    actor: req.user.id, type: 'appointment_status_changed', category: 'appointment', priority: 'normal',
    title: 'Appointment status updated',
    message: `Your ${updated.date} appointment status was updated to ${status} by an administrator.`,
    entityType: 'appointment', entityId: updated.id,
  }).catch((err) => console.error('Appointment-status admin notification failed:', err));
});

// --- Cross-org payments -----------------------------------------------------------

export const listAllPayments = asyncHandler(async (req, res) => {
  const { status, patientId, organizationId, search } = req.query;
  const where = {};
  if (status) where.status = status;
  if (patientId) where.patientId = patientId;
  if (organizationId) where.organizationId = organizationId;
  if (search) {
    const like = { contains: search, mode: 'insensitive' };
    where.OR = [
      { id: like }, { providerPaymentId: like }, { providerOrderId: like },
      { patient: { name: like } }, { patient: { email: like } }, { patient: { phone: like } },
    ];
  }
  const { limitNum, pageNum, skip, take } = pagination(req.query);

  const [total, payments] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      include: {
        patient: { select: { id: true, name: true, email: true, phone: true } },
        organization: { select: { id: true, name: true } },
        refundedBy: { select: { id: true, name: true } },
        invoice: {
          select: {
            id: true,
            appointment: { select: { id: true, doctor: { select: { id: true, name: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' }, skip, take,
    }),
  ]);
  res.json({ payments, ...pageMeta(total, pageNum, limitNum) });
});

export const getPaymentMetrics = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfThisMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [byStatus, thisMonth, refundedCount] = await Promise.all([
    prisma.payment.groupBy({ by: ['status'], _count: true, _sum: { amount: true } }),
    prisma.payment.aggregate({ where: { createdAt: { gte: startOfThisMonth }, status: 'paid' }, _sum: { amount: true }, _count: true }),
    prisma.payment.count({ where: { status: 'refunded' } }),
  ]);
  res.json({
    byStatus: byStatus.map((s) => ({ status: s.status, count: s._count, totalAmount: s._sum.amount })),
    paidThisMonth: { count: thisMonth._count, totalAmount: thisMonth._sum.amount || 0 },
    refundedCount,
  });
});

// Admin refund — unlike the org-side refundPayment (hospital/staff,
// scoped to req.orgActor.organizationId), an admin has no organization of
// their own and needs to refund a payment on ANY org's behalf (dispute
// resolution). Same provider call and reconciliation path, just without
// the org-ownership gate — isAuthorizedForPayment already treats admin
// as universally authorized, so this mirrors that.
export const refundPaymentForAdmin = asyncHandler(async (req, res) => {
  const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
  if (!payment) return res.status(404).json({ message: 'Payment not found' });
  if (payment.status !== 'paid') {
    return res.status(400).json({ message: `Cannot refund a payment with status ${payment.status}` });
  }

  const provider = getProvider(payment.provider);
  const result = await provider.createRefund({ providerPaymentId: payment.providerPaymentId, amount: req.body.amount });

  if (result.status !== 'refunded') {
    await prisma.paymentEvent.create({
      data: { paymentId: payment.id, providerEventId: `refund_fail:${payment.id}:${Date.now()}`, eventType: 'refund.failed', payload: result },
    });
    return res.status(400).json({ message: result.errorMessage || 'Refund failed' });
  }

  const updated = await reconcilePaymentRefunded(payment.id, req.user.id);
  await prisma.paymentEvent.create({
    data: { paymentId: payment.id, providerEventId: `refund:${payment.id}:${result.providerRefundId || Date.now()}`, eventType: 'refund.processed', payload: result },
  });
  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'admin_refund_payment', targetType: 'payment', targetId: payment.id, description: `Refunded payment ${payment.id} on behalf of the platform` },
  });

  res.json({ payment: updated });
});

// --- Medical document oversight ---------------------------------------------------
// Every access here is logged as an audit entry — sensitive medical
// documents being browsed by an admin is exactly the kind of access
// Phase 6's DocumentAccessLog model exists for, so we write one per
// document actually opened, same as any other viewer.

export const listAllDocuments = asyncHandler(async (req, res) => {
  const { patientId, docType } = req.query;
  const where = {};
  if (patientId) where.patientId = patientId;
  if (docType) where.docType = docType;
  const { limitNum, pageNum, skip, take } = pagination(req.query);

  const [total, documents] = await Promise.all([
    prisma.medicalDocument.count({ where }),
    prisma.medicalDocument.findMany({
      where,
      include: {
        patient: { select: { id: true, name: true, email: true } },
        uploadedBy: { select: { id: true, name: true, role: true } },
        organization: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' }, skip, take,
    }),
  ]);
  res.json({ documents: documents.map(toSafeDocument), ...pageMeta(total, pageNum, limitNum) });
});

export const getDocumentForAdmin = asyncHandler(async (req, res) => {
  const document = await prisma.medicalDocument.findUnique({ where: { id: req.params.id } });
  if (!document) return res.status(404).json({ message: 'Document not found' });

  await prisma.documentAccessLog.create({ data: { documentId: document.id, accessedById: req.user.id, action: 'view' } });
  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'view_medical_document', targetType: 'medical_document', targetId: document.id, description: 'Viewed a patient medical document via admin oversight' },
  });

  res.json({ document: toSafeDocument(document) });
});

// --- WhatsApp activity oversight ---------------------------------------------------

export const listAllWhatsAppMessages = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = {};
  if (status) where.status = status;
  const { limitNum, pageNum, skip, take } = pagination(req.query);

  const [total, messages] = await Promise.all([
    prisma.whatsAppMessageMap.count({ where }),
    prisma.whatsAppMessageMap.findMany({
      where,
      include: { contact: { select: { id: true, displayName: true, phoneE164: true, organizationId: true } } },
      orderBy: { createdAt: 'desc' }, skip, take,
    }),
  ]);
  res.json({ messages, ...pageMeta(total, pageNum, limitNum) });
});

export const listAllWhatsAppTemplates = asyncHandler(async (req, res) => {
  const templates = await prisma.whatsAppTemplate.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ templates });
});

// Consent/opt-in oversight — cross-org, unlike the org-scoped
// listContacts a hospital/staff manager uses.
export const listAllWhatsAppContacts = asyncHandler(async (req, res) => {
  const { optInStatus, organizationId } = req.query;
  const where = {};
  if (optInStatus) where.optInStatus = optInStatus;
  if (organizationId) where.organizationId = organizationId;
  const { limitNum, pageNum, skip, take } = pagination(req.query);

  const [total, contacts] = await Promise.all([
    prisma.whatsAppContact.count({ where }),
    prisma.whatsAppContact.findMany({
      where,
      include: { organization: { select: { id: true, name: true } }, user: { select: { id: true, name: true, role: true } } },
      orderBy: { createdAt: 'desc' }, skip, take,
    }),
  ]);
  res.json({ contacts, ...pageMeta(total, pageNum, limitNum) });
});

// --- Notification broadcast oversight -----------------------------------------------

const BROADCAST_AUDIENCE_ROLES = ['patient', 'doctor', 'hospital', 'staff'];

// Sends a REAL in-app notification (Phase 7's notifyUsers, same path as
// every event-driven notification in the app) to a role-based or
// explicit-id audience. Never a fabricated "campaign" — every recipient
// gets an actual Notification row with real delivery tracking.
export const broadcastNotification = asyncHandler(async (req, res) => {
  const { audience, userIds, title, message, category, priority, actionUrl } = req.body;
  if (!title?.trim() || !message?.trim()) return res.status(400).json({ message: 'title and message are required' });

  let recipientIds;
  if (Array.isArray(userIds) && userIds.length) {
    recipientIds = userIds;
  } else if (audience === 'all') {
    recipientIds = (await prisma.user.findMany({ where: { role: { in: BROADCAST_AUDIENCE_ROLES } }, select: { id: true } })).map((u) => u.id);
  } else if (BROADCAST_AUDIENCE_ROLES.includes(audience)) {
    recipientIds = (await prisma.user.findMany({ where: { role: audience }, select: { id: true } })).map((u) => u.id);
  } else {
    return res.status(400).json({ message: `audience must be one of: all, ${BROADCAST_AUDIENCE_ROLES.join(', ')}, or pass explicit userIds` });
  }
  if (!recipientIds.length) return res.status(400).json({ message: 'No matching recipients found for this audience' });

  await notifyUsers(recipientIds, {
    actor: req.user.id, type: 'admin_broadcast', category: category || 'system', priority: priority || 'normal',
    title: title.trim(), message: message.trim(), entityType: 'broadcast', actionUrl: actionUrl || '',
  });
  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'broadcast_notification', targetType: 'notification_broadcast', targetId: null,
      description: `Broadcast "${title.trim()}" to ${recipientIds.length} recipient(s)`, metadata: { audience: audience || 'explicit', recipientCount: recipientIds.length },
    },
  });

  res.status(201).json({ recipientCount: recipientIds.length });
});

export const listAllNotificationDeliveries = asyncHandler(async (req, res) => {
  const { channel, status, type, notificationCreatedFrom, notificationCreatedTo } = req.query;
  const where = {};
  if (channel) where.channel = channel;
  if (status) where.status = status;
  if (type || notificationCreatedFrom || notificationCreatedTo) {
    where.notification = {
      ...(type ? { type } : {}),
      ...(notificationCreatedFrom || notificationCreatedTo
        ? { createdAt: { ...(notificationCreatedFrom ? { gte: new Date(notificationCreatedFrom) } : {}), ...(notificationCreatedTo ? { lte: new Date(notificationCreatedTo) } : {}) } }
        : {}),
    };
  }
  const { limitNum, pageNum, skip, take } = pagination(req.query);

  const [total, deliveries] = await Promise.all([
    prisma.notificationDelivery.count({ where }),
    prisma.notificationDelivery.findMany({
      where,
      include: { notification: { select: { id: true, title: true, message: true, type: true, category: true, priority: true, createdAt: true, recipient: { select: { id: true, name: true, email: true, role: true } } } } },
      orderBy: { createdAt: 'desc' }, skip, take,
    }),
  ]);
  res.json({ deliveries, ...pageMeta(total, pageNum, limitNum) });
});

// --- Analytics ------------------------------------------------------------------
// Every figure below is a real aggregation over existing Postgres data. Where
// the old (pre-cutover) analytics page showed something with no real backing
// anywhere in this schema — booking-source channel mix, patient acquisition
// channel, age demographics, ABHA linking rate, payment-method breakdown,
// average wait time, an appointment-density heatmap, saved/scheduled reports —
// it is intentionally omitted rather than fabricated; `notAvailable` below
// names each one so the frontend can render an honest empty state instead of
// silently dropping the section.
export const getAnalytics = asyncHandler(async (req, res) => {
  const now = new Date();
  const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);

  const monthWindows = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    monthWindows.push({ key: start.toISOString().slice(0, 7), start, end, startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) });
  }

  const [
    totalPatients, totalDoctors, verifiedDoctors, totalOrganizations, verifiedOrganizations,
    apptStatusCounts, apptTypeCounts, paymentStatusCounts, specialtyDoctorCounts, deliveryChannelCounts,
    doctorVolume, completedByDoctor, orgVolume, completedByOrg, patientApptCounts,
    totalDeliveries, deliveredCount, readCount, failedCount,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'patient' } }),
    prisma.user.count({ where: { role: 'doctor' } }),
    prisma.doctorProfile.count({ where: { verified: true } }),
    prisma.organization.count(),
    prisma.organization.count({ where: { verified: true } }),
    prisma.appointment.groupBy({ by: ['status'], _count: true }),
    prisma.appointment.groupBy({ by: ['type'], _count: true }),
    prisma.payment.groupBy({ by: ['status'], _count: true, _sum: { amount: true } }),
    prisma.doctorProfile.groupBy({ by: ['specialty'], _count: true }),
    prisma.notificationDelivery.groupBy({ by: ['channel'], _count: true }),
    prisma.appointment.groupBy({ by: ['doctorId'], where: { doctorId: { not: null } }, _count: true }),
    prisma.appointment.groupBy({ by: ['doctorId'], where: { doctorId: { not: null }, status: 'completed' }, _count: true }),
    prisma.appointment.groupBy({ by: ['organizationId'], _count: true }),
    prisma.appointment.groupBy({ by: ['organizationId'], where: { status: 'completed' }, _count: true }),
    prisma.appointment.groupBy({ by: ['patientId'], _count: true }),
    prisma.notificationDelivery.count(),
    prisma.notificationDelivery.count({ where: { status: 'delivered' } }),
    prisma.notificationDelivery.count({ where: { readAt: { not: null } } }),
    prisma.notificationDelivery.count({ where: { status: 'failed' } }),
  ]);

  const monthlyTrend = await Promise.all(monthWindows.map(async (w) => {
    const [appointments, newPatients, paidAgg] = await Promise.all([
      prisma.appointment.count({ where: { date: { gte: w.startDate, lt: w.endDate } } }),
      prisma.user.count({ where: { role: 'patient', createdAt: { gte: w.start, lt: w.end } } }),
      prisma.payment.aggregate({ where: { status: 'paid', createdAt: { gte: w.start, lt: w.end } }, _sum: { amount: true } }),
    ]);
    return { month: w.key, appointments, newPatients, paidVolume: paidAgg._sum.amount || 0 };
  }));

  const apptByStatus = Object.fromEntries(apptStatusCounts.map((s) => [s.status, s._count]));
  const totalAppointments = apptStatusCounts.reduce((sum, s) => sum + s._count, 0);

  const completedDoctorMap = new Map(completedByDoctor.map((d) => [d.doctorId, d._count]));
  const topDoctorIds = [...doctorVolume].sort((a, b) => b._count - a._count).slice(0, 5).map((d) => d.doctorId);
  const topDoctorUsers = topDoctorIds.length
    ? await prisma.user.findMany({ where: { id: { in: topDoctorIds } }, select: { id: true, name: true, doctorProfile: { select: { specialty: true, avgRating: true, ratingCount: true } } } })
    : [];
  const topDoctorsByVolume = topDoctorIds.map((id) => {
    const u = topDoctorUsers.find((x) => x.id === id);
    const volume = doctorVolume.find((d) => d.doctorId === id)._count;
    return {
      id, name: u?.name || 'Unknown', specialty: u?.doctorProfile?.specialty || null,
      volume, completionRatePct: pct(completedDoctorMap.get(id) || 0, volume),
      avgRating: u?.doctorProfile?.avgRating || 0, ratingCount: u?.doctorProfile?.ratingCount || 0,
    };
  });

  const completedOrgMap = new Map(completedByOrg.map((o) => [o.organizationId, o._count]));
  const topOrgIds = [...orgVolume].sort((a, b) => b._count - a._count).slice(0, 5).map((o) => o.organizationId);
  const topOrgs = topOrgIds.length
    ? await prisma.organization.findMany({ where: { id: { in: topOrgIds } }, select: { id: true, name: true, city: true } })
    : [];
  const topFacilitiesByVolume = topOrgIds.map((id) => {
    const o = topOrgs.find((x) => x.id === id);
    const volume = orgVolume.find((x) => x.organizationId === id)._count;
    return { id, name: o?.name || 'Unknown', city: o?.city || null, volume, completionRatePct: pct(completedOrgMap.get(id) || 0, volume) };
  });

  // Real retention tiers derived from each patient's own appointment count —
  // not a fabricated funnel.
  let singleVisit = 0, repeatVisit = 0, frequentVisit = 0;
  for (const p of patientApptCounts) {
    if (p._count <= 1) singleVisit++;
    else if (p._count <= 4) repeatVisit++;
    else frequentVisit++;
  }

  res.json({
    overview: {
      totalPatients, totalDoctors, verifiedDoctors, totalOrganizations, verifiedOrganizations,
      totalAppointments,
      completionRatePct: pct(apptByStatus.completed || 0, totalAppointments),
      grossPaidVolume: paymentStatusCounts.find((p) => p.status === 'paid')?._sum.amount || 0,
      monthlyTrend,
    },
    appointments: {
      byStatus: apptByStatus,
      byType: Object.fromEntries(apptTypeCounts.map((t) => [t.type, t._count])),
      confirmationRatePct: pct((apptByStatus.confirmed || 0) + (apptByStatus.completed || 0), totalAppointments),
      completionRatePct: pct(apptByStatus.completed || 0, totalAppointments),
      cancellationRatePct: pct(apptByStatus.cancelled || 0, totalAppointments),
      rejectionRatePct: pct(apptByStatus.rejected || 0, totalAppointments),
      topDoctorsByVolume,
    },
    patients: {
      total: totalPatients,
      retention: { singleVisit, repeatVisit, frequentVisit },
      registrationTrend: monthlyTrend.map((m) => ({ month: m.month, newPatients: m.newPatients })),
    },
    providers: {
      totalDoctors, verifiedDoctors, unverifiedDoctors: totalDoctors - verifiedDoctors,
      totalOrganizations, verifiedOrganizations,
      bySpecialty: specialtyDoctorCounts.map((s) => ({ specialty: s.specialty, doctorCount: s._count })),
      topFacilitiesByVolume,
    },
    messaging: {
      totalDeliveries,
      byChannel: deliveryChannelCounts.map((c) => ({ channel: c.channel, count: c._count })),
      deliveryRatePct: pct(deliveredCount, totalDeliveries),
      readRatePct: pct(readCount, totalDeliveries),
      failureRatePct: pct(failedCount, totalDeliveries),
    },
    finance: {
      byStatus: paymentStatusCounts.map((p) => ({ status: p.status, count: p._count, totalAmount: p._sum.amount || 0 })),
      monthlyPaidVolume: monthlyTrend.map((m) => ({ month: m.month, paidVolume: m.paidVolume })),
    },
    notAvailable: [
      'bookingSources', 'acquisitionChannels', 'ageDemographics', 'abhaLinking',
      'paymentMethodBreakdown', 'revenueByCity', 'avgWaitTimeMinutes', 'appointmentHeatmap', 'savedReports',
    ],
  });
});

// --- Global search ---------------------------------------------------------------
// Admin sees everything, so there's no per-caller authorization filter beyond
// requireRole('admin') already applied at the route level — but every query
// param still goes through Prisma's parameterized `contains`, never raw SQL
// string interpolation.
export const adminSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json({ users: [], organizations: [], appointments: [] });
  const like = { contains: q, mode: 'insensitive' };

  const [users, organizations, appointments] = await Promise.all([
    prisma.user.findMany({
      where: { OR: [{ name: like }, { email: like }] },
      select: { id: true, name: true, email: true, role: true },
      take: 8,
    }),
    prisma.organization.findMany({
      where: { name: like },
      select: { id: true, name: true, type: true, city: true },
      take: 8,
    }),
    prisma.appointment.findMany({
      where: { OR: [{ patient: { name: like } }, { doctor: { name: like } }, { id: q }] },
      select: { id: true, date: true, status: true, patient: { select: { name: true } }, doctor: { select: { name: true } } },
      take: 8,
    }),
  ]);

  res.json({ users, organizations, appointments });
});

// --- Exports ---------------------------------------------------------------------
// Real, synchronous exports over data the admin can already see elsewhere in
// the app — deliberately NOT a background job queue or a "scheduled report"
// system (no such model exists; that's Phase 2, not faked here as a fake job
// that "completes" on a timer).
function toCsv(rows, columns) {
  const header = columns.map((c) => c.label).join(',');
  const escape = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = rows.map((row) => columns.map((c) => escape(c.get(row))).join(','));
  return [header, ...lines].join('\n');
}

export const exportUsersCsv = asyncHandler(async (req, res) => {
  const { role } = req.query;
  const users = await prisma.user.findMany({
    where: role ? { role } : {},
    select: { id: true, name: true, email: true, phone: true, role: true, accountStatus: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 5000,
  });
  const csv = toCsv(users, [
    { label: 'ID', get: (u) => u.id }, { label: 'Name', get: (u) => u.name }, { label: 'Email', get: (u) => u.email },
    { label: 'Phone', get: (u) => u.phone }, { label: 'Role', get: (u) => u.role }, { label: 'Status', get: (u) => u.accountStatus },
    { label: 'Created At', get: (u) => u.createdAt.toISOString() },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="users-export-${Date.now()}.csv"`);
  res.send(csv);
});

export const exportAppointmentsCsv = asyncHandler(async (req, res) => {
  const { status, dateFrom, dateTo } = req.query;
  const where = {};
  if (status) where.status = status;
  if (dateFrom || dateTo) where.date = { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) };
  const appointments = await prisma.appointment.findMany({
    where,
    include: { patient: { select: { name: true, email: true } }, doctor: { select: { name: true } }, organization: { select: { name: true } } },
    orderBy: { date: 'desc' },
    take: 5000,
  });
  const csv = toCsv(appointments, [
    { label: 'ID', get: (a) => a.id }, { label: 'Date', get: (a) => a.date }, { label: 'Time', get: (a) => a.timeSlot },
    { label: 'Status', get: (a) => a.status }, { label: 'Type', get: (a) => a.type },
    { label: 'Patient', get: (a) => a.patient?.name }, { label: 'Patient Email', get: (a) => a.patient?.email },
    { label: 'Doctor', get: (a) => a.doctor?.name || '' }, { label: 'Organization', get: (a) => a.organization?.name },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="appointments-export-${Date.now()}.csv"`);
  res.send(csv);
});

// ---------------------------------------------------------------------------
// Admin Dashboard widgets — real data only (mock-data cleanup pass)
// ---------------------------------------------------------------------------

// Only reports whether real integrations are configured and their real
// message/payment delivery counts — never a fabricated uptime/SLA figure.
// Teleconsult (video/WebRTC) and regulatory-compliance (FHIR/ABDM) sync have
// no real backing anywhere in this system, so they're reported as
// genuinely not available rather than invented.
export const getPlatformHealth = asyncHandler(async (req, res) => {
  const whatsapp = getWhatsAppProvider();
  const razorpay = getProvider();
  const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);

  const [totalWaMessages, deliveredWaMessages, failedWaMessages, totalPayments, paidPayments, failedPayments] = await Promise.all([
    prisma.whatsAppMessageMap.count(),
    prisma.whatsAppMessageMap.count({ where: { status: { in: ['delivered', 'read'] } } }),
    prisma.whatsAppMessageMap.count({ where: { status: 'failed' } }),
    prisma.payment.count(),
    prisma.payment.count({ where: { status: 'paid' } }),
    prisma.payment.count({ where: { status: 'failed' } }),
  ]);

  res.json({
    messaging: {
      provider: whatsapp.name,
      configured: whatsapp.isConfigured(),
      totalMessages: totalWaMessages,
      delivered: deliveredWaMessages,
      failed: failedWaMessages,
      deliveryRatePct: pct(deliveredWaMessages, totalWaMessages),
    },
    payments: {
      provider: razorpay.name,
      configured: razorpay.isConfigured(),
      totalPayments,
      paid: paidPayments,
      failed: failedPayments,
      successRatePct: pct(paidPayments, totalPayments),
    },
    // No video/WebRTC infrastructure and no FHIR/ABDM integration exists
    // anywhere in this system — a future teleconsult/compliance model and
    // service would be required before these can honestly show real data.
    notAvailable: ['teleconsult', 'compliance'],
  });
});

// Real per-period status breakdown of Appointment rows — never a fabricated
// distribution. "today" buckets by hour (from timeSlot), "7days" by
// calendar day, "30days" by trailing 7-day week windows.
export const getAppointmentChart = asyncHandler(async (req, res) => {
  const range = ['today', '7days', '30days'].includes(req.query.range) ? req.query.range : 'today';
  const now = new Date();

  const statusBucket = (status) => {
    if (status === 'confirmed') return 'confirmed';
    if (status === 'completed') return 'completed';
    if (status === 'pending' || status === 'assigned') return 'pending';
    return 'cancelled'; // rejected, blocked, cancelled, no_show
  };

  let buckets;
  if (range === 'today') {
    const todayStr = now.toISOString().slice(0, 10);
    const appts = await prisma.appointment.findMany({ where: { date: todayStr }, select: { status: true, timeSlot: true } });
    const byHour = new Map();
    for (const a of appts) {
      const hour = parseInt((a.timeSlot || '00:00').split(':')[0], 10) || 0;
      const key = `${String(hour).padStart(2, '0')}:00`;
      if (!byHour.has(key)) byHour.set(key, { time: key, confirmed: 0, completed: 0, pending: 0, cancelled: 0 });
      byHour.get(key)[statusBucket(a.status)] += 1;
    }
    buckets = [...byHour.values()].sort((a, b) => a.time.localeCompare(b.time));
  } else if (range === '7days') {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      days.push({ key: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-US', { weekday: 'short' }) });
    }
    const appts = await prisma.appointment.findMany({ where: { date: { in: days.map((d) => d.key) } }, select: { status: true, date: true } });
    buckets = days.map((d) => {
      const row = { day: d.label, confirmed: 0, completed: 0, pending: 0, cancelled: 0 };
      appts.filter((a) => a.date === d.key).forEach((a) => { row[statusBucket(a.status)] += 1; });
      return row;
    });
  } else {
    const weeks = [];
    for (let i = 3; i >= 0; i--) {
      const end = new Date(now); end.setDate(end.getDate() - i * 7);
      const start = new Date(end); start.setDate(start.getDate() - 6);
      weeks.push({ start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10), label: `Week ${4 - i}` });
    }
    const appts = await prisma.appointment.findMany({ where: { date: { gte: weeks[0].start } }, select: { status: true, date: true } });
    buckets = weeks.map((w) => {
      const row = { week: w.label, confirmed: 0, completed: 0, pending: 0, cancelled: 0 };
      appts.filter((a) => a.date >= w.start && a.date <= w.end).forEach((a) => { row[statusBucket(a.status)] += 1; });
      return row;
    });
  }

  const totals = buckets.reduce((acc, b) => {
    acc.confirmed += b.confirmed; acc.completed += b.completed; acc.pending += b.pending; acc.cancelled += b.cancelled;
    return acc;
  }, { confirmed: 0, completed: 0, pending: 0, cancelled: 0 });

  res.json({
    range,
    total: totals.confirmed + totals.completed + totals.pending + totals.cancelled,
    ...totals,
    buckets,
  });
});

// Real, currently-outstanding operational items — never a fabricated
// incident feed. Only categories with a genuine backing model are included;
// an empty result means there is honestly nothing outstanding right now.
export const getAttentionRequired = asyncHandler(async (req, res) => {
  const [unverifiedDoctors, unverifiedOrgs, openTickets, urgentTickets, openSecurityEvents, pendingReviews] = await Promise.all([
    prisma.doctorProfile.count({ where: { verified: false } }),
    prisma.organization.count({ where: { verified: false } }),
    prisma.supportTicket.count({ where: { status: { in: ['open', 'in_progress'] } } }),
    prisma.supportTicket.count({ where: { status: { in: ['open', 'in_progress'] }, priority: { in: ['high', 'urgent'] } } }),
    prisma.securityEvent.count({ where: { status: 'open' } }),
    prisma.review.count({ where: { status: 'pending' } }),
  ]);

  const items = [];
  if (unverifiedDoctors > 0) {
    items.push({ id: 'unverified-doctors', category: 'Verification', severity: unverifiedDoctors > 10 ? 'danger' : 'warning', count: unverifiedDoctors, title: 'Doctors awaiting verification', description: `${unverifiedDoctors} doctor account${unverifiedDoctors === 1 ? '' : 's'} submitted for review and not yet verified.`, targetRoute: '/admin/verifications', actionLabel: 'Review Doctors' });
  }
  if (unverifiedOrgs > 0) {
    items.push({ id: 'unverified-orgs', category: 'Verification', severity: unverifiedOrgs > 5 ? 'danger' : 'warning', count: unverifiedOrgs, title: 'Hospitals/clinics awaiting verification', description: `${unverifiedOrgs} organization${unverifiedOrgs === 1 ? '' : 's'} submitted for review and not yet verified.`, targetRoute: '/admin/verifications', actionLabel: 'Review Organizations' });
  }
  if (urgentTickets > 0) {
    items.push({ id: 'urgent-tickets', category: 'Support & Escalations', severity: 'danger', count: urgentTickets, title: 'High-priority support tickets open', description: `${urgentTickets} open ticket${urgentTickets === 1 ? '' : 's'} marked high or urgent priority.`, targetRoute: '/admin/support', actionLabel: 'Open Support Queue' });
  } else if (openTickets > 0) {
    items.push({ id: 'open-tickets', category: 'Support & Escalations', severity: 'warning', count: openTickets, title: 'Open support tickets', description: `${openTickets} ticket${openTickets === 1 ? '' : 's'} awaiting a response.`, targetRoute: '/admin/support', actionLabel: 'Open Support Queue' });
  }
  if (openSecurityEvents > 0) {
    items.push({ id: 'security-events', category: 'Security', severity: 'danger', count: openSecurityEvents, title: 'Unresolved security events', description: `${openSecurityEvents} security event${openSecurityEvents === 1 ? '' : 's'} still open.`, targetRoute: '/admin/security', actionLabel: 'Review Security' });
  }
  if (pendingReviews > 0) {
    items.push({ id: 'pending-reviews', category: 'Content', severity: 'warning', count: pendingReviews, title: 'Reviews awaiting moderation', description: `${pendingReviews} patient review${pendingReviews === 1 ? '' : 's'} submitted and not yet moderated.`, targetRoute: '/admin/content', actionLabel: 'Moderate Reviews' });
  }

  res.json({ items });
});
