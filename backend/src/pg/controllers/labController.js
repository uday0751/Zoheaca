import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { resolveActor } from '../utils/permissions.js';
import { notifyUser } from '../services/notifications/index.js';

// Nothing on LabTestCatalog is sensitive (name/category/price/etc, same
// class of data as a public doctor listing) — browsing the catalog never
// requires a session, same convention as listDoctors in doctorController.js.
export const listLabTests = asyncHandler(async (req, res) => {
  const { organizationId, category, search, maxPrice, page, limit } = req.query;
  const where = {};
  if (organizationId) where.organizationId = organizationId;
  if (category) where.category = { contains: category, mode: 'insensitive' };
  if (search) where.name = { contains: search, mode: 'insensitive' };
  if (maxPrice) where.price = { lte: Number(maxPrice) };

  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : null;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  const total = await prisma.labTestCatalog.count({ where });
  const tests = await prisma.labTestCatalog.findMany({
    where,
    include: { organization: { select: { id: true, name: true, city: true, state: true } } },
    orderBy: { name: 'asc' },
    ...(limitNum ? { skip: (pageNum - 1) * limitNum, take: limitNum } : {}),
  });

  res.json({
    tests, total, page: pageNum, limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
  });
});

export const getLabTest = asyncHandler(async (req, res) => {
  const test = await prisma.labTestCatalog.findUnique({
    where: { id: req.params.id },
    include: { organization: { select: { id: true, name: true, city: true, state: true } } },
  });
  if (!test) return res.status(404).json({ message: 'Lab test not found' });
  res.json({ test });
});

// Ownership: the caller must be the booking's own patient, or a member of
// the organization that owns it (same resolveActor primitive every other
// org-scoped controller in this codebase uses).
async function isAuthorizedForBooking(req, booking) {
  if (req.user.role === 'admin') return true;
  if (req.user.role === 'patient') return booking.patientId === req.user.id;
  const actor = await resolveActor(req.user);
  return Boolean(actor) && actor.organizationId === booking.organizationId;
}

export const createLabBooking = asyncHandler(async (req, res) => {
  const { testId, mode, scheduledAt } = req.body;
  if (!testId || !mode) return res.status(400).json({ message: 'testId and mode are required' });
  if (!['home', 'in_lab'].includes(mode)) return res.status(400).json({ message: 'mode must be home or in_lab' });

  const test = await prisma.labTestCatalog.findUnique({ where: { id: testId } });
  if (!test) return res.status(404).json({ message: 'Lab test not found' });

  const booking = await prisma.labBooking.create({
    data: {
      patientId: req.user.id,
      organizationId: test.organizationId,
      testId: test.id,
      mode,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    },
    include: { test: true, organization: { select: { id: true, name: true } } },
  });
  res.status(201).json({ booking });
});

export const listMyLabBookings = asyncHandler(async (req, res) => {
  const bookings = await prisma.labBooking.findMany({
    where: { patientId: req.user.id },
    include: { test: true, organization: { select: { id: true, name: true } }, resultItems: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ bookings });
});

// Org-side: the hospital/staff view of bookings made against their own
// facility's catalog — organization is derived from the authenticated
// actor, never from a client-supplied id (same convention as
// listOrganizationPayments/listHospitalAppointments).
export const listOrganizationLabBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = { organizationId: req.orgActor.organizationId };
  if (status) where.status = status;
  const bookings = await prisma.labBooking.findMany({
    where,
    include: { test: true, patient: { select: { id: true, name: true, email: true, phone: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ bookings });
});

export const getLabBooking = asyncHandler(async (req, res) => {
  const booking = await prisma.labBooking.findUnique({
    where: { id: req.params.id },
    include: {
      test: true,
      organization: { select: { id: true, name: true } },
      patient: { select: { id: true, name: true, email: true, phone: true } },
      resultItems: true,
    },
  });
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (!(await isAuthorizedForBooking(req, booking))) return res.status(403).json({ message: 'Forbidden' });
  res.json({ booking });
});

// Org-side only (staff/hospital of the booking's own org) — a patient can
// never write their own results. Recording a result also honestly
// completes the booking (there's no world where a result exists but the
// booking is still "pending" or "scheduled").
export const updateLabBookingResult = asyncHandler(async (req, res) => {
  const { resultSummary, items, resultDocumentId } = req.body;
  const booking = await prisma.labBooking.findUnique({ where: { id: req.params.id } });
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (booking.organizationId !== req.orgActor.organizationId) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  if (items !== undefined && !Array.isArray(items)) {
    return res.status(400).json({ message: 'items must be an array' });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.labResultItem.deleteMany({ where: { bookingId: booking.id } });
    if (Array.isArray(items) && items.length) {
      await tx.labResultItem.createMany({
        data: items.map((i) => ({
          bookingId: booking.id,
          parameterName: String(i.parameterName || '').slice(0, 200),
          value: String(i.value || '').slice(0, 200),
          unit: String(i.unit || '').slice(0, 50),
          referenceRange: String(i.referenceRange || '').slice(0, 200),
          flag: String(i.flag || '').slice(0, 50),
        })),
      });
    }
    return tx.labBooking.update({
      where: { id: booking.id },
      data: {
        resultSummary: resultSummary !== undefined ? String(resultSummary).slice(0, 2000) : booking.resultSummary,
        resultDocumentId: resultDocumentId !== undefined ? resultDocumentId : booking.resultDocumentId,
        resultAvailableAt: booking.resultAvailableAt || new Date(),
        status: 'completed',
      },
      include: { test: true, resultItems: true },
    });
  });

  notifyUser(booking.patientId, {
    actor: req.user.id, type: 'lab_result_available', category: 'medical', priority: 'high',
    title: 'Your lab results are ready',
    message: `Results for ${updated.test.name} are now available.`,
    details: { bookingId: booking.id, testName: updated.test.name },
    entityType: 'lab_booking', entityId: booking.id, actionUrl: '/lab-tests',
  }).catch((err) => console.error('Lab-result notification failed:', err));

  res.json({ booking: updated });
});

const PATIENT_TRANSITIONS = { pending: ['cancelled'] };
const ORG_TRANSITIONS = { pending: ['scheduled', 'cancelled'], scheduled: ['collected', 'cancelled'], collected: ['completed'] };

export const updateLabBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const booking = await prisma.labBooking.findUnique({ where: { id: req.params.id } });
  if (!booking) return res.status(404).json({ message: 'Booking not found' });

  const isPatient = req.user.role === 'patient' && booking.patientId === req.user.id;
  const isOrgMember = (req.user.role === 'hospital' || req.user.role === 'staff') && await isAuthorizedForBooking(req, booking);
  if (!isPatient && !isOrgMember) return res.status(403).json({ message: 'Forbidden' });

  const allowed = isOrgMember ? ORG_TRANSITIONS : PATIENT_TRANSITIONS;
  const validNext = allowed[booking.status] || [];
  if (!validNext.includes(status)) {
    return res.status(400).json({ message: `Cannot transition from ${booking.status} to ${status}` });
  }

  const updated = await prisma.labBooking.update({ where: { id: booking.id }, data: { status } });
  res.json({ booking: updated });
});
