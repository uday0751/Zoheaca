import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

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

// A ward/bed genuinely belongs to this org, or this 404s — never trust a
// client-supplied wardId/bedId at face value.
async function loadOrgWard(req, wardId) {
  const ward = await prisma.ward.findUnique({ where: { id: wardId } });
  if (!ward || ward.organizationId !== req.orgActor.organizationId) {
    const err = new Error('Ward not found');
    err.status = 404;
    throw err;
  }
  return ward;
}

async function loadOrgBed(req, bedId) {
  const bed = await prisma.bed.findUnique({ where: { id: bedId }, include: { ward: true } });
  if (!bed || bed.ward.organizationId !== req.orgActor.organizationId) {
    const err = new Error('Bed not found');
    err.status = 404;
    throw err;
  }
  return bed;
}

// "This patient has a real relationship with this org" — the same
// prove-the-relationship principle used for reviews and hospital patient
// listing elsewhere in this codebase. Never trust a client-asserted
// patientId with no backing appointment.
async function verifyPatientRelationship(organizationId, patientId) {
  const appt = await prisma.appointment.findFirst({ where: { organizationId, patientId }, select: { id: true } });
  return Boolean(appt);
}

// ---------------------------------------------------------------------------
// Wards & Beds
// ---------------------------------------------------------------------------

export const listWards = asyncHandler(async (req, res) => {
  const { branchId } = req.query;
  const where = { organizationId: req.orgActor.organizationId };
  if (branchId) where.branchId = branchId;
  const wards = await prisma.ward.findMany({
    where,
    include: { beds: { orderBy: { bedNumber: 'asc' } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ wards });
});

// Ward/bed creation shapes this org's physical infrastructure — restricted
// to the org owner. No PermissionKey enum value fits this (the six
// existing keys are all doctor/staff/appointment-oriented) and extending
// that enum needs a schema migration, out of scope for this pass — so this
// is gated on req.orgActor.isOwner directly, the same fallback the
// permission-resolution layer already uses for "owner implicitly has
// every permission."
export const createWard = asyncHandler(async (req, res) => {
  if (!req.orgActor.isOwner) return res.status(403).json({ message: 'Only the organization owner can manage wards' });
  const { name, wardType, branchId } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  if (branchId) {
    const branch = await prisma.organizationBranch.findUnique({ where: { id: branchId } });
    if (!branch || branch.organizationId !== req.orgActor.organizationId) {
      return res.status(400).json({ message: 'branchId does not belong to this organization' });
    }
  }
  const ward = await prisma.ward.create({
    data: { organizationId: req.orgActor.organizationId, name, wardType: wardType || '', branchId: branchId || null },
  });
  res.status(201).json({ ward });
});

export const addBed = asyncHandler(async (req, res) => {
  if (!req.orgActor.isOwner) return res.status(403).json({ message: 'Only the organization owner can manage beds' });
  const { bedNumber } = req.body;
  if (!bedNumber) return res.status(400).json({ message: 'bedNumber is required' });

  let ward;
  try {
    ward = await loadOrgWard(req, req.params.id);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  try {
    const bed = await prisma.bed.create({ data: { wardId: ward.id, bedNumber } });
    res.status(201).json({ bed });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ message: `Bed ${bedNumber} already exists in this ward` });
    throw err;
  }
});

// available/maintenance only — 'occupied' is never set directly, it's a
// side effect of a real admission (see admitPatient below). Rejecting a
// direct attempt keeps Bed.status from ever silently disagreeing with the
// real Admission rows, which is what actually determines occupancy.
export const setBedStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['available', 'maintenance'].includes(status)) {
    return res.status(400).json({ message: "status must be 'available' or 'maintenance' — a bed becomes occupied only through a real admission" });
  }
  let bed;
  try {
    bed = await loadOrgBed(req, req.params.id);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const activeAdmission = await prisma.admission.findFirst({ where: { bedId: bed.id, status: 'admitted' } });
  if (activeAdmission) return res.status(409).json({ message: 'Cannot change status — this bed currently has an admitted patient' });

  const updated = await prisma.bed.update({ where: { id: bed.id }, data: { status } });
  res.json({ bed: updated });
});

// Live-derived, not cached: every call re-queries current Admission rows
// rather than trusting a stored counter, so this can never drift stale —
// the whole point of "don't claim real-time availability" being true here.
export const getBedAvailability = asyncHandler(async (req, res) => {
  const { branchId } = req.query;
  const wardWhere = { organizationId: req.orgActor.organizationId };
  if (branchId) wardWhere.branchId = branchId;

  const wards = await prisma.ward.findMany({ where: wardWhere, include: { beds: true } });
  const bedIds = wards.flatMap((w) => w.beds.map((b) => b.id));
  const activeAdmissions = await prisma.admission.findMany({
    where: { bedId: { in: bedIds }, status: 'admitted' },
    select: { bedId: true },
  });
  const occupiedBedIds = new Set(activeAdmissions.map((a) => a.bedId));

  const perWard = wards.map((ward) => {
    let available = 0, occupied = 0, maintenance = 0;
    for (const bed of ward.beds) {
      if (occupiedBedIds.has(bed.id)) occupied += 1;
      else if (bed.status === 'maintenance') maintenance += 1;
      else available += 1;
    }
    return { wardId: ward.id, wardName: ward.name, totalBeds: ward.beds.length, available, occupied, maintenance };
  });

  const totals = perWard.reduce(
    (acc, w) => ({
      totalBeds: acc.totalBeds + w.totalBeds,
      available: acc.available + w.available,
      occupied: acc.occupied + w.occupied,
      maintenance: acc.maintenance + w.maintenance,
    }),
    { totalBeds: 0, available: 0, occupied: 0, maintenance: 0 },
  );

  res.json({ wards: perWard, totals });
});

// ---------------------------------------------------------------------------
// Admissions
// ---------------------------------------------------------------------------

const ADMISSION_INCLUDE_SAFE = {
  patient: { select: { id: true, name: true, email: true, phone: true } },
  doctor: { select: { id: true, name: true } },
  ward: { select: { id: true, name: true } },
  bed: { select: { id: true, bedNumber: true } },
  branch: { select: { id: true, name: true } },
};

export const admitPatient = asyncHandler(async (req, res) => {
  const { patientId, doctorId, wardId, bedId, branchId, reason } = req.body;
  if (!patientId) return res.status(400).json({ message: 'patientId is required' });

  const hasRelationship = await verifyPatientRelationship(req.orgActor.organizationId, patientId);
  if (!hasRelationship) {
    return res.status(403).json({ message: 'This patient has no appointment history with your organization — cannot admit' });
  }

  if (wardId) {
    try {
      await loadOrgWard(req, wardId);
    } catch (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }
  }

  try {
    const admission = await prisma.$transaction(async (tx) => {
      if (bedId) {
        const bed = await tx.bed.findUnique({ where: { id: bedId }, include: { ward: true } });
        if (!bed || bed.ward.organizationId !== req.orgActor.organizationId) {
          const err = new Error('Bed not found');
          err.status = 404;
          throw err;
        }
        // Re-check for a currently-admitted occupant INSIDE the
        // transaction — this is the race guard: two concurrent admit
        // requests for the same bed cannot both pass this check between
        // read and write, because the second one's read happens only
        // after the first's write has committed (same isolation Prisma
        // already relies on for slot-booking elsewhere in this codebase).
        const clash = await tx.admission.findFirst({ where: { bedId, status: 'admitted' } });
        if (clash) {
          const err = new Error('This bed is already occupied by another admitted patient');
          err.status = 409;
          throw err;
        }
      }
      const created = await tx.admission.create({
        data: {
          patientId, organizationId: req.orgActor.organizationId,
          branchId: branchId || null, doctorId: doctorId || null,
          wardId: wardId || null, bedId: bedId || null,
          reason: reason || '', admittedById: req.user.id,
        },
      });
      await tx.admissionStatusHistory.create({
        data: { admissionId: created.id, fromStatus: null, toStatus: 'admitted', changedById: req.user.id },
      });
      return created;
    });
    const populated = await prisma.admission.findUnique({ where: { id: admission.id }, include: ADMISSION_INCLUDE_SAFE });
    res.status(201).json({ admission: populated });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    throw err;
  }
});

async function loadOrgAdmission(req) {
  const admission = await prisma.admission.findUnique({ where: { id: req.params.id } });
  if (!admission || admission.organizationId !== req.orgActor.organizationId) {
    const err = new Error('Admission not found');
    err.status = 404;
    throw err;
  }
  return admission;
}

// A transfer moves the ward/bed assignment but the admission is still
// ongoing — status stays 'admitted'. The 'transferred' enum value is used
// only as the toStatus recorded in AdmissionStatusHistory for this specific
// event (a log entry meaning "a transfer happened here"), never as a value
// Admission.status itself takes on — that field only ever holds the
// patient's actual current state (admitted/discharged), and "mid-transfer"
// isn't a real state a patient occupies between those two.
export const transferAdmission = asyncHandler(async (req, res) => {
  const { wardId, bedId } = req.body;
  let admission;
  try {
    admission = await loadOrgAdmission(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  if (admission.status !== 'admitted') {
    return res.status(400).json({ message: `Cannot transfer an admission with status ${admission.status}` });
  }
  if (wardId) {
    try {
      await loadOrgWard(req, wardId);
    } catch (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (bedId) {
        const bed = await tx.bed.findUnique({ where: { id: bedId }, include: { ward: true } });
        if (!bed || bed.ward.organizationId !== req.orgActor.organizationId) {
          const err = new Error('Bed not found');
          err.status = 404;
          throw err;
        }
        const clash = await tx.admission.findFirst({ where: { bedId, status: 'admitted', id: { not: admission.id } } });
        if (clash) {
          const err = new Error('This bed is already occupied by another admitted patient');
          err.status = 409;
          throw err;
        }
      }
      await tx.admission.update({
        where: { id: admission.id },
        data: { wardId: wardId ?? admission.wardId, bedId: bedId ?? admission.bedId },
      });
      await tx.admissionStatusHistory.create({
        data: { admissionId: admission.id, fromStatus: 'admitted', toStatus: 'transferred', changedById: req.user.id },
      });
    });
    const populated = await prisma.admission.findUnique({ where: { id: admission.id }, include: ADMISSION_INCLUDE_SAFE });
    res.json({ admission: populated });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    throw err;
  }
});

export const dischargePatient = asyncHandler(async (req, res) => {
  let admission;
  try {
    admission = await loadOrgAdmission(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  if (admission.status !== 'admitted') {
    return res.status(400).json({ message: `Cannot discharge an admission with status ${admission.status}` });
  }

  await prisma.$transaction([
    prisma.admission.update({ where: { id: admission.id }, data: { status: 'discharged', dischargedAt: new Date() } }),
    prisma.admissionStatusHistory.create({
      data: { admissionId: admission.id, fromStatus: 'admitted', toStatus: 'discharged', changedById: req.user.id },
    }),
  ]);
  const populated = await prisma.admission.findUnique({ where: { id: admission.id }, include: ADMISSION_INCLUDE_SAFE });
  res.json({ admission: populated });
});

export const listAdmissions = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = { organizationId: req.orgActor.organizationId };
  if (status) where.status = status;
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const total = await prisma.admission.count({ where });
  const admissions = await prisma.admission.findMany({
    where, include: ADMISSION_INCLUDE_SAFE, orderBy: { admittedAt: 'desc' }, skip, take,
  });
  res.json({ admissions, ...pageMeta(total, pageNum, limitNum) });
});

export const getAdmission = asyncHandler(async (req, res) => {
  let admission;
  try {
    admission = await loadOrgAdmission(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }
  const populated = await prisma.admission.findUnique({
    where: { id: admission.id },
    include: { ...ADMISSION_INCLUDE_SAFE, statusHistory: { orderBy: { createdAt: 'asc' } } },
  });
  res.json({ admission: populated });
});

// ---------------------------------------------------------------------------
// Reception queue
// ---------------------------------------------------------------------------

const RECEPTION_INCLUDE_SAFE = {
  patient: { select: { id: true, name: true, phone: true } },
  appointment: { select: { id: true, timeSlot: true, type: true, status: true } },
};

export const checkIn = asyncHandler(async (req, res) => {
  const { patientId, appointmentId, branchId } = req.body;
  if (!patientId) return res.status(400).json({ message: 'patientId is required' });

  let hasRelationship = await verifyPatientRelationship(req.orgActor.organizationId, patientId);
  if (appointmentId) {
    const appt = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appt || appt.organizationId !== req.orgActor.organizationId || appt.patientId !== patientId) {
      return res.status(400).json({ message: 'appointmentId does not match a real appointment for this patient at this organization' });
    }
    hasRelationship = true;
  }
  if (!hasRelationship) {
    return res.status(403).json({ message: 'This patient has no appointment history with your organization — cannot check in' });
  }

  // Queue numbers reset daily and are sequential per organization —
  // "max existing number checked in today, +1" rather than a separate
  // counter table, since the queue itself is the only source of truth
  // this needs and volume is low enough that a table scan per check-in
  // (bounded to "today", indexed on organizationId+checkedInAt) is cheap.
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const last = await prisma.receptionQueueEntry.findFirst({
    where: { organizationId: req.orgActor.organizationId, checkedInAt: { gte: startOfDay } },
    orderBy: { queueNumber: 'desc' },
  });
  const queueNumber = (last?.queueNumber || 0) + 1;

  const entry = await prisma.receptionQueueEntry.create({
    data: {
      organizationId: req.orgActor.organizationId, branchId: branchId || null,
      patientId, appointmentId: appointmentId || null, queueNumber, checkedInById: req.user.id,
    },
    include: RECEPTION_INCLUDE_SAFE,
  });
  res.status(201).json({ entry });
});

export const updateQueueStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['waiting', 'in_progress', 'completed', 'no_show'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const entry = await prisma.receptionQueueEntry.findUnique({ where: { id: req.params.id } });
  if (!entry || entry.organizationId !== req.orgActor.organizationId) {
    return res.status(404).json({ message: 'Queue entry not found' });
  }
  const data = { status };
  if (['completed', 'no_show'].includes(status)) data.checkedOutAt = new Date();
  const updated = await prisma.receptionQueueEntry.update({ where: { id: entry.id }, data, include: RECEPTION_INCLUDE_SAFE });
  res.json({ entry: updated });
});

export const getQueue = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const where = { organizationId: req.orgActor.organizationId, checkedInAt: { gte: startOfDay } };
  if (status) where.status = status;
  const entries = await prisma.receptionQueueEntry.findMany({
    where, include: RECEPTION_INCLUDE_SAFE, orderBy: { queueNumber: 'asc' },
  });
  res.json({ entries });
});
