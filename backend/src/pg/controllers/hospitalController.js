import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ALL_PERMISSION_KEYS, STAFF_ROLES } from '../utils/permissions.js';
import { notifyUser } from '../services/notifications/index.js';

async function logActivity(req, { action, description, targetType, targetId }) {
  const actingUser = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
  await prisma.activityLog.create({
    data: {
      organizationId: req.orgActor.organizationId,
      actorId: req.user.id,
      actorName: actingUser?.name || 'Unknown',
      actorRole: req.user.role === 'hospital' ? 'hospital' : 'staff',
      action, description, targetType, targetId,
    },
  });
}

export const createDoctor = asyncHandler(async (req, res) => {
  const { name, email, password, phone, specialty, experienceYears, consultationFee, clinicName, clinicAddress, workingHours, bio } = req.body;
  if (!name || !email || !password || !specialty || !consultationFee || !clinicName || !clinicAddress) {
    return res.status(400).json({ message: 'name, email, password, specialty, consultationFee, clinicName, and clinicAddress are required' });
  }
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return res.status(409).json({ message: 'Email already registered' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { name, email: email.toLowerCase(), passwordHash, phone, role: 'doctor' } });
  await prisma.doctorProfile.create({ data: { userId: user.id, specialty, experienceYears: experienceYears || 0, bio: bio || '', verified: true } });
  const org = await prisma.doctorOrganization.create({
    data: { doctorId: user.id, organizationId: req.orgActor.organizationId, clinicName, clinicAddress, consultationFee, status: 'active', isPrimary: true },
  });
  if (Array.isArray(workingHours) && workingHours.length) {
    await prisma.doctorAvailability.createMany({
      data: workingHours.map((wh) => ({ doctorId: user.id, organizationId: req.orgActor.organizationId, dayOfWeek: wh.day, startTime: wh.start, endTime: wh.end })),
    });
  }
  await logActivity(req, { action: 'create_doctor', description: `Added ${name} to the roster (${specialty})`, targetType: 'doctor', targetId: user.id });

  res.status(201).json({
    doctor: { id: user.id, name: user.name, email: user.email, phone: user.phone, specialty, experienceYears: experienceYears || 0, bio: bio || '', organization: org },
  });

  notifyUser(user.id, {
    actor: req.user.id, type: 'doctor_account_created', category: 'account', priority: 'high',
    title: 'Your doctor account is ready',
    message: `You were added to the ${clinicName} roster. Sign in to complete your profile.`,
    details: { specialty, clinicName, clinicAddress },
    entityType: 'doctor', entityId: user.id, actionUrl: '/doctor/profile',
  }).catch((err) => console.error('Doctor-creation notification failed:', err));
});

// Demonstrates the doctor <-> organization many-to-many relationship: a
// doctor already verified and affiliated with one org can be linked to a
// second org (their own separate credentials, no new User created).
export const affiliateDoctor = asyncHandler(async (req, res) => {
  const doctorId = req.params.id;
  const { clinicName, clinicAddress, consultationFee } = req.body;
  if (!clinicName || !clinicAddress || !consultationFee) {
    return res.status(400).json({ message: 'clinicName, clinicAddress, and consultationFee are required' });
  }
  const doctorProfile = await prisma.doctorProfile.findUnique({ where: { userId: doctorId } });
  if (!doctorProfile || !doctorProfile.verified) return res.status(404).json({ message: 'Verified doctor not found' });

  const existingLink = await prisma.doctorOrganization.findUnique({
    where: { doctorId_organizationId: { doctorId, organizationId: req.orgActor.organizationId } },
  });
  if (existingLink) return res.status(409).json({ message: 'Doctor is already affiliated with this organization' });

  const link = await prisma.doctorOrganization.create({
    data: { doctorId, organizationId: req.orgActor.organizationId, clinicName, clinicAddress, consultationFee, status: 'active', isPrimary: false },
  });
  const doctorUser = await prisma.user.findUnique({ where: { id: doctorId }, select: { name: true } });
  await logActivity(req, { action: 'create_doctor', description: `Affiliated existing doctor ${doctorUser?.name || doctorId} with this organization`, targetType: 'doctor', targetId: doctorId });

  res.status(201).json({ doctorOrganization: link });
});

export const listHospitalDoctors = asyncHandler(async (req, res) => {
  const { search, status, page, limit } = req.query;
  const where = { organizationId: req.orgActor.organizationId };
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { clinicName: { contains: search, mode: 'insensitive' } },
      { doctor: { name: { contains: search, mode: 'insensitive' } } },
      { doctor: { doctorProfile: { specialty: { contains: search, mode: 'insensitive' } } } },
    ];
  }

  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : null;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  const total = await prisma.doctorOrganization.count({ where });
  const rows = await prisma.doctorOrganization.findMany({
    where,
    include: { doctor: { select: { id: true, name: true, email: true, phone: true } } },
    orderBy: { createdAt: 'desc' },
    ...(limitNum ? { skip: (pageNum - 1) * limitNum, take: limitNum } : {}),
  });

  const profiles = await prisma.doctorProfile.findMany({ where: { userId: { in: rows.map((r) => r.doctorId) } } });
  const profileByUserId = new Map(profiles.map((p) => [p.userId, p]));
  const doctors = rows.map((r) => ({ ...r, profile: profileByUserId.get(r.doctorId) || null }));

  res.json({
    doctors, total, page: pageNum, limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
  });
});

export const createStaff = asyncHandler(async (req, res) => {
  const { name, email, password, phone, staffRole, permissions } = req.body;
  if (!name || !email || !password || !staffRole) {
    return res.status(400).json({ message: 'name, email, password, and staffRole are required' });
  }
  if (!STAFF_ROLES.includes(staffRole)) {
    return res.status(400).json({ message: `staffRole must be one of: ${STAFF_ROLES.join(', ')}` });
  }
  const requested = Array.isArray(permissions) ? permissions.filter((p) => ALL_PERMISSION_KEYS.includes(p)) : [];
  // A staff member can never grant a permission they don't hold themselves —
  // only the org owner can bootstrap the full permission set (same rule as
  // the Mongo-side fix from Phase 2).
  const clean = req.orgActor.isOwner ? requested : requested.filter((p) => req.orgActor.permissions.includes(p));

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return res.status(409).json({ message: 'Email already registered' });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { name, email: email.toLowerCase(), passwordHash, phone, role: 'staff' } });
  const member = await prisma.organizationMember.create({ data: { userId: user.id, organizationId: req.orgActor.organizationId, staffRole } });

  if (clean.length) {
    const permissionRows = await prisma.permission.findMany({ where: { key: { in: clean } } });
    await prisma.userPermission.createMany({
      data: permissionRows.map((p) => ({ userId: user.id, permissionId: p.id, grantedById: req.user.id })),
    });
  }
  await logActivity(req, { action: 'create_staff', description: `Added ${name} as ${staffRole}`, targetType: 'staff', targetId: member.id });

  res.status(201).json({
    staff: { id: member.id, staffRole, permissions: clean, user: { id: user.id, name: user.name, email: user.email, phone: user.phone } },
  });

  notifyUser(user.id, {
    actor: req.user.id, type: 'staff_account_created', category: 'account', priority: 'high',
    title: 'Your staff account is ready',
    message: `You were added as ${staffRole}. Review your permissions and workspace.`,
    details: { staffRole, permissions: clean },
    entityType: 'staff', entityId: member.id, actionUrl: '/hospital',
  }).catch((err) => console.error('Staff-creation notification failed:', err));
});

export const listHospitalStaff = asyncHandler(async (req, res) => {
  const members = await prisma.organizationMember.findMany({
    where: { organizationId: req.orgActor.organizationId },
    include: { user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } } },
  });
  const permissionRows = await prisma.userPermission.findMany({
    where: { userId: { in: members.map((m) => m.userId) } },
    include: { permission: true },
  });
  const permsByUser = new Map();
  for (const row of permissionRows) {
    if (!permsByUser.has(row.userId)) permsByUser.set(row.userId, []);
    permsByUser.get(row.userId).push(row.permission.key);
  }
  res.json({ staff: members.map((m) => ({ ...m, permissions: permsByUser.get(m.userId) || [] })) });
});

// Ownership check: the target staff member must belong to the caller's own
// organization, or this 404s regardless of permission.
export const getStaffActivity = asyncHandler(async (req, res) => {
  const member = await prisma.organizationMember.findUnique({ where: { id: req.params.id } });
  if (!member || member.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Staff member not found' });
  }
  const logs = await prisma.activityLog.findMany({
    where: { organizationId: req.orgActor.organizationId, actorId: member.userId },
    orderBy: { createdAt: 'desc' }, take: 200,
  });
  res.json({ logs });
});

export const getHospitalActivity = asyncHandler(async (req, res) => {
  const logs = await prisma.activityLog.findMany({
    where: { organizationId: req.orgActor.organizationId },
    orderBy: { createdAt: 'desc' }, take: 500,
  });
  res.json({ logs });
});

const APPOINTMENT_INCLUDE_SAFE = {
  patient: { select: { id: true, name: true, email: true, phone: true } },
  doctor: { select: { id: true, name: true, email: true } },
};

export const listHospitalAppointments = asyncHandler(async (req, res) => {
  const { status, search, page, limit, department, type } = req.query;
  const where = { organizationId: req.orgActor.organizationId };
  if (status) {
    const statuses = status.split(',').map((s) => s.trim()).filter(Boolean);
    if (statuses.length) where.status = { in: statuses };
  }
  if (search) {
    where.patient = { OR: [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] };
  }
  // "department" in the hospital UI maps to the assigned doctor's real
  // specialty (there's no separate department field on Appointment).
  // Specialty is free-text, so match case-insensitively/partially rather
  // than requiring an exact string match against the UI's fixed dropdown.
  if (department) where.doctor = { doctorProfile: { specialty: { contains: department, mode: 'insensitive' } } };
  if (type) where.type = type;

  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : null;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  const total = await prisma.appointment.count({ where });
  const statusGroups = await prisma.appointment.groupBy({ by: ['status'], where: { organizationId: req.orgActor.organizationId }, _count: true });
  const appointments = await prisma.appointment.findMany({
    where, include: APPOINTMENT_INCLUDE_SAFE, orderBy: { createdAt: 'desc' },
    ...(limitNum ? { skip: (pageNum - 1) * limitNum, take: limitNum } : {}),
  });

  res.json({
    appointments, total, page: pageNum, limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
    statusCounts: Object.fromEntries(statusGroups.map((g) => [g.status, g._count])),
  });
});

// Ownership: the appointment must belong to the caller's own organization,
// regardless of what permission they hold.
async function loadOrgAppointment(req) {
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment || appointment.organizationId !== req.orgActor.organizationId) {
    const err = new Error('Appointment not found');
    err.status = 404;
    throw err;
  }
  return appointment;
}

async function respondWithAppointment(res, id) {
  const populated = await prisma.appointment.findUnique({ where: { id }, include: APPOINTMENT_INCLUDE_SAFE });
  res.json({ appointment: populated });
}

export const acceptAppointment = asyncHandler(async (req, res) => {
  let appointment;
  try {
    appointment = await loadOrgAppointment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  if (!['pending', 'assigned'].includes(appointment.status)) {
    return res.status(400).json({ message: `Cannot accept from status ${appointment.status}` });
  }

  await prisma.$transaction([
    prisma.appointment.update({ where: { id: appointment.id }, data: { status: 'confirmed' } }),
    prisma.appointmentStatusHistory.create({ data: { appointmentId: appointment.id, fromStatus: appointment.status, toStatus: 'confirmed', changedById: req.user.id } }),
  ]);
  await logActivity(req, { action: 'accept_appointment', description: 'Accepted a patient appointment request', targetType: 'appointment', targetId: appointment.id });
  await respondWithAppointment(res, appointment.id);

  notifyAppointmentConfirmed(req, appointment).catch((err) => console.error('Accept-appointment notification failed:', err));
});

async function notifyAppointmentConfirmed(req, appointment) {
  const [patient, doctor] = await Promise.all([
    prisma.user.findUnique({ where: { id: appointment.patientId }, select: { name: true } }),
    appointment.doctorId ? prisma.user.findUnique({ where: { id: appointment.doctorId }, select: { name: true } }) : null,
  ]);
  await notifyUser(appointment.patientId, {
    actor: req.user.id, type: 'appointment_confirmed', category: 'appointment', priority: 'high',
    title: 'Appointment confirmed',
    message: `Your appointment with ${doctor?.name || 'your doctor'} is confirmed for ${appointment.date} at ${appointment.timeSlot}.`,
    entityType: 'appointment', entityId: appointment.id, actionUrl: '/patient/appointments',
  });
  if (appointment.doctorId) {
    await notifyUser(appointment.doctorId, {
      actor: req.user.id, type: 'appointment_confirmed', category: 'appointment', priority: 'high',
      title: 'New confirmed appointment',
      message: `${patient?.name || 'A patient'} is scheduled for ${appointment.date} at ${appointment.timeSlot}.`,
      entityType: 'appointment', entityId: appointment.id, actionUrl: '/doctor/appointments',
    });
  }
}

// Rejecting/blocking a request releases the slot — the doctor's calendar
// time is still legitimately available for someone else to book, even
// though this particular request was declined.
async function guardedTransition(req, res, nextStatus, action) {
  let appointment;
  try {
    appointment = await loadOrgAppointment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  if (!['pending', 'assigned'].includes(appointment.status)) {
    return res.status(400).json({ message: `Cannot transition from status ${appointment.status}` });
  }

  await prisma.$transaction(async (tx) => {
    await tx.appointment.update({ where: { id: appointment.id }, data: { status: nextStatus } });
    await tx.appointmentStatusHistory.create({ data: { appointmentId: appointment.id, fromStatus: appointment.status, toStatus: nextStatus, changedById: req.user.id } });
    if (appointment.slotId) {
      await tx.appointmentSlot.update({ where: { id: appointment.slotId }, data: { status: 'open' } });
    }
  });
  await logActivity(req, { action, description: `${nextStatus === 'rejected' ? 'Rejected' : 'Blocked'} a patient appointment request`, targetType: 'appointment', targetId: appointment.id });
  await respondWithAppointment(res, appointment.id);

  notifyUser(appointment.patientId, {
    actor: req.user.id, type: `appointment_${nextStatus}`, category: 'appointment', priority: 'high',
    title: nextStatus === 'rejected' ? 'Appointment request declined' : 'Appointment request blocked',
    message: `Your appointment request for ${appointment.date} at ${appointment.timeSlot} was ${nextStatus}. Contact the hospital if you need help.`,
    entityType: 'appointment', entityId: appointment.id, actionUrl: '/patient/appointments',
  }).catch((err) => console.error('Appointment-transition notification failed:', err));
}

export const rejectAppointment = asyncHandler((req, res) => guardedTransition(req, res, 'rejected', 'reject_appointment'));
export const blockAppointment = asyncHandler((req, res) => guardedTransition(req, res, 'blocked', 'block_appointment'));

function pagination(query, defaultLimit = 20) {
  const parsedLimit = parseInt(query.limit, 10);
  const limitNum = query.limit && Number.isFinite(parsedLimit) ? Math.max(1, Math.min(200, parsedLimit)) : defaultLimit;
  const parsedPage = parseInt(query.page, 10);
  const pageNum = query.page && Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;
  return { limitNum, pageNum, skip: (pageNum - 1) * limitNum, take: limitNum };
}
function pageMeta(total, pageNum, limitNum) {
  return { total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) };
}

// Every doctor genuinely affiliated with this org (via DoctorOrganization),
// with their real weekly DoctorAvailability rows for this org specifically
// — a doctor working across multiple orgs has separate availability per org.
export const listHospitalAvailability = asyncHandler(async (req, res) => {
  const affiliations = await prisma.doctorOrganization.findMany({
    where: { organizationId: req.orgActor.organizationId, status: 'active' },
    include: { doctor: { select: { id: true, name: true } } },
  });
  const doctorIds = affiliations.map((a) => a.doctorId);
  const availability = await prisma.doctorAvailability.findMany({
    where: { organizationId: req.orgActor.organizationId, doctorId: { in: doctorIds }, isActive: true },
    orderBy: [{ doctorId: 'asc' }, { dayOfWeek: 'asc' }],
  });
  const byDoctor = new Map();
  for (const row of availability) {
    if (!byDoctor.has(row.doctorId)) byDoctor.set(row.doctorId, []);
    byDoctor.get(row.doctorId).push(row);
  }
  res.json({
    doctors: affiliations.map((a) => ({
      doctorId: a.doctorId,
      name: a.doctor?.name,
      clinicName: a.clinicName,
      status: a.status,
      availability: byDoctor.get(a.doctorId) || [],
    })),
  });
});

const INVOICE_INCLUDE_SAFE = {
  items: true,
  appointment: {
    select: {
      id: true, date: true, timeSlot: true,
      patient: { select: { id: true, name: true, email: true, phone: true } },
      doctor: { select: { id: true, name: true } },
    },
  },
};

// Billing/invoices for this org's own appointments only — Invoice carries
// organizationId directly (set at creation from the appointment's org),
// so this never needs to join through Appointment to scope correctly.
export const listHospitalInvoices = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = { organizationId: req.orgActor.organizationId };
  if (status) where.status = status;
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const total = await prisma.invoice.count({ where });
  const invoices = await prisma.invoice.findMany({
    where, include: INVOICE_INCLUDE_SAFE, orderBy: { issuedDate: 'desc' }, skip, take,
  });
  res.json({ invoices, ...pageMeta(total, pageNum, limitNum) });
});

// Consultation's primary key IS the appointmentId (1:1 with Appointment),
// so scoping by the related appointment's organizationId is a direct,
// unambiguous join — no risk of picking up another org's record.
export const listHospitalConsultations = asyncHandler(async (req, res) => {
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const where = { appointment: { organizationId: req.orgActor.organizationId } };
  const total = await prisma.consultation.count({ where });
  const consultations = await prisma.consultation.findMany({
    where,
    include: {
      prescriptions: true,
      appointment: { select: { id: true, date: true, timeSlot: true, type: true, status: true, patient: { select: { id: true, name: true, phone: true } }, doctor: { select: { id: true, name: true, doctorProfile: { select: { specialty: true } } } } } },
    },
    orderBy: { updatedAt: 'desc' }, skip, take,
  });
  res.json({ consultations, ...pageMeta(total, pageNum, limitNum) });
});

// Prescription has no direct organizationId — it belongs to a Consultation,
// which belongs to an Appointment that does. Two-level relation filter.
export const listHospitalPrescriptions = asyncHandler(async (req, res) => {
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const where = { consultation: { appointment: { organizationId: req.orgActor.organizationId } } };
  const total = await prisma.prescription.count({ where });
  const prescriptions = await prisma.prescription.findMany({
    where,
    include: {
      consultation: {
        select: {
          appointmentId: true,
          appointment: { select: { id: true, date: true, patient: { select: { id: true, name: true } }, doctor: { select: { id: true, name: true } } } },
        },
      },
    },
    orderBy: { createdAt: 'desc' }, skip, take,
  });
  res.json({ prescriptions, ...pageMeta(total, pageNum, limitNum) });
});

// Distinct real patients derived from this org's own appointments — same
// "relationship, not a role claim" pattern as the doctor portal's
// listMyPatients, scoped to organizationId instead of doctorId.
export const listHospitalPatients = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const patientWhere = search
    ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] }
    : undefined;
  const rows = await prisma.appointment.findMany({
    where: { organizationId: req.orgActor.organizationId, ...(patientWhere ? { patient: patientWhere } : {}) },
    select: { patientId: true, date: true, status: true, patient: { select: { id: true, name: true, email: true, phone: true } } },
    orderBy: { date: 'desc' },
  });
  const byPatient = new Map();
  for (const r of rows) {
    if (!byPatient.has(r.patientId)) {
      byPatient.set(r.patientId, { ...r.patient, totalAppointments: 0, pending: 0, confirmed: 0, completed: 0, lastVisit: null });
    }
    const agg = byPatient.get(r.patientId);
    agg.totalAppointments += 1;
    if (r.status === 'pending' || r.status === 'assigned') agg.pending += 1;
    if (r.status === 'confirmed') agg.confirmed += 1;
    if (r.status === 'completed') agg.completed += 1;
    if (!agg.lastVisit || r.date > agg.lastVisit) agg.lastVisit = r.date;
  }
  res.json({ patients: [...byPatient.values()] });
});

// Real aggregation only — every figure here is derived from Appointment/
// DoctorOrganization/OrganizationMember/Ward/Bed/Admission, the models
// that actually exist. bedOccupancy is live-derived from current
// Admission rows (never a stale cached count) — see getBedAvailability in
// inpatientController.js for the same derivation used standalone.
export const getHospitalDashboardSummary = asyncHandler(async (req, res) => {
  const organizationId = req.orgActor.organizationId;
  const todayKey = new Date().toISOString().slice(0, 10);

  const [statusGroups, todayGroups, doctorCount, staffCount, patientRows, invoiceAgg, wards, activeAdmissionCount] = await Promise.all([
    prisma.appointment.groupBy({ by: ['status'], where: { organizationId }, _count: true }),
    prisma.appointment.groupBy({ by: ['status'], where: { organizationId, date: todayKey }, _count: true }),
    prisma.doctorOrganization.count({ where: { organizationId, status: 'active' } }),
    prisma.organizationMember.count({ where: { organizationId } }),
    prisma.appointment.findMany({ where: { organizationId }, select: { patientId: true }, distinct: ['patientId'] }),
    prisma.invoice.aggregate({ where: { organizationId, status: 'paid' }, _sum: { totalAmount: true }, _count: true }),
    prisma.ward.findMany({ where: { organizationId }, include: { beds: true } }),
    prisma.admission.count({ where: { organizationId, status: 'admitted' } }),
  ]);

  const bedIds = wards.flatMap((w) => w.beds.map((b) => b.id));
  const occupiedBeds = bedIds.length
    ? await prisma.admission.findMany({ where: { bedId: { in: bedIds }, status: 'admitted' }, select: { bedId: true } })
    : [];
  const occupiedBedIds = new Set(occupiedBeds.map((a) => a.bedId));
  const allBeds = wards.flatMap((w) => w.beds);
  const bedOccupancy = {
    totalBeds: allBeds.length,
    available: allBeds.filter((b) => !occupiedBedIds.has(b.id) && b.status !== 'maintenance').length,
    occupied: allBeds.filter((b) => occupiedBedIds.has(b.id)).length,
    maintenance: allBeds.filter((b) => !occupiedBedIds.has(b.id) && b.status === 'maintenance').length,
  };

  res.json({
    appointmentsByStatus: Object.fromEntries(statusGroups.map((g) => [g.status, g._count])),
    todayByStatus: Object.fromEntries(todayGroups.map((g) => [g.status, g._count])),
    totalDoctors: doctorCount,
    totalStaff: staffCount,
    totalPatients: patientRows.length,
    billing: { paidInvoiceCount: invoiceAgg._count, paidTotal: invoiceAgg._sum.totalAmount || 0 },
    bedOccupancy,
    activeAdmissions: activeAdmissionCount,
  });
});
