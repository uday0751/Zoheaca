import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { listOpenSlots } from '../utils/slots.js';

const DOCTOR_USER_SELECT = { id: true, name: true, email: true, phone: true };
// listDoctors/getDoctor are unauthenticated (any visitor browsing the
// public directory) — a doctor's personal email/phone must never appear
// there, only in views gated behind a real session (getOwnProfile, or an
// org's own roster in hospitalController.js).
const PUBLIC_DOCTOR_USER_SELECT = { id: true, name: true };
const DOCTOR_INCLUDE = {
  doctorProfile: true,
  doctorOrganizations: { include: { organization: true } },
  doctorAvailability: true,
};

function toDoctorResponse(user) {
  const { doctorProfile, doctorOrganizations, doctorAvailability, ...rest } = user;
  return { ...rest, profile: doctorProfile, organizations: doctorOrganizations, availability: doctorAvailability };
}

// Public — never exposes an unverified doctor's listing, or a verified
// doctor's personal contact details.
export const listDoctors = asyncHandler(async (req, res) => {
  const { specialty, maxFee, page, limit } = req.query;
  const where = { role: 'doctor', doctorProfile: { verified: true } };
  if (specialty) where.doctorProfile = { ...where.doctorProfile, specialty: { contains: specialty, mode: 'insensitive' } };
  if (maxFee) where.doctorOrganizations = { some: { consultationFee: { lte: Number(maxFee) } } };

  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : null;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  const total = await prisma.user.count({ where });
  const users = await prisma.user.findMany({
    where,
    select: { ...PUBLIC_DOCTOR_USER_SELECT, ...DOCTOR_INCLUDE },
    orderBy: { createdAt: 'desc' },
    ...(limitNum ? { skip: (pageNum - 1) * limitNum, take: limitNum } : {}),
  });

  res.json({
    doctors: users.map(toDoctorResponse),
    total, page: pageNum, limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
  });
});

// Public — :id is the doctor's User id.
export const getDoctor = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { ...PUBLIC_DOCTOR_USER_SELECT, role: true, ...DOCTOR_INCLUDE },
  });
  if (!user || user.role !== 'doctor' || !user.doctorProfile?.verified) {
    return res.status(404).json({ message: 'Doctor not found' });
  }
  res.json({ doctor: toDoctorResponse(user) });
});

export const getOwnProfile = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { ...DOCTOR_USER_SELECT, ...DOCTOR_INCLUDE },
  });
  if (!user?.doctorProfile) return res.status(404).json({ message: 'Profile not found' });
  res.json({ doctor: toDoctorResponse(user) });
});

// Mirrors the Mongo upsertOwnProfile contract: 404s if a hospital hasn't
// provisioned this doctor yet — a doctor can never create their own
// profile out of thin air, only edit the one a hospital created.
export const upsertOwnProfile = asyncHandler(async (req, res) => {
  const { specialty, experienceYears, bio, clinicName, clinicAddress, consultationFee, workingHours } = req.body;

  const profile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) return res.status(404).json({ message: 'Hospital has not provisioned this doctor profile yet' });

  await prisma.doctorProfile.update({
    where: { userId: req.user.id },
    data: {
      ...(specialty !== undefined ? { specialty } : {}),
      ...(experienceYears !== undefined ? { experienceYears } : {}),
      ...(bio !== undefined ? { bio } : {}),
    },
  });

  const primaryOrg = await prisma.doctorOrganization.findFirst({
    where: { doctorId: req.user.id },
    orderBy: { isPrimary: 'desc' },
  });
  if (primaryOrg) {
    if (clinicName !== undefined || clinicAddress !== undefined || consultationFee !== undefined) {
      await prisma.doctorOrganization.update({
        where: { id: primaryOrg.id },
        data: {
          ...(clinicName !== undefined ? { clinicName } : {}),
          ...(clinicAddress !== undefined ? { clinicAddress } : {}),
          ...(consultationFee !== undefined ? { consultationFee } : {}),
        },
      });
    }
    if (Array.isArray(workingHours)) {
      await prisma.doctorAvailability.deleteMany({ where: { doctorId: req.user.id, organizationId: primaryOrg.organizationId } });
      if (workingHours.length) {
        await prisma.doctorAvailability.createMany({
          data: workingHours.map((wh) => ({
            doctorId: req.user.id, organizationId: primaryOrg.organizationId,
            dayOfWeek: wh.day, startTime: wh.start, endTime: wh.end,
          })),
        });
      }
    }
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { ...DOCTOR_USER_SELECT, ...DOCTOR_INCLUDE } });
  res.json({ doctor: toDoctorResponse(user) });
});

export const updateOwnStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'away', 'inactive'].includes(status)) {
    return res.status(400).json({ message: 'status must be one of: active, away, inactive' });
  }
  const primaryOrg = await prisma.doctorOrganization.findFirst({
    where: { doctorId: req.user.id },
    orderBy: { isPrimary: 'desc' },
  });
  if (!primaryOrg) return res.status(404).json({ message: 'No organization affiliation found' });

  const updated = await prisma.doctorOrganization.update({ where: { id: primaryOrg.id }, data: { status } });
  res.json({ doctorOrganization: updated });
});

// Public — real, generated slots only. If organizationId is omitted, use
// the doctor's primary affiliation.
export const getAvailability = asyncHandler(async (req, res) => {
  const { organizationId, date } = req.query;
  if (!date) return res.status(400).json({ message: 'date query param is required (YYYY-MM-DD)' });

  const doctorProfile = await prisma.doctorProfile.findUnique({ where: { userId: req.params.id } });
  if (!doctorProfile || !doctorProfile.verified) return res.status(404).json({ message: 'Doctor not found' });

  let orgId = organizationId;
  if (!orgId) {
    const primary = await prisma.doctorOrganization.findFirst({ where: { doctorId: req.params.id }, orderBy: { isPrimary: 'desc' } });
    if (!primary) return res.status(404).json({ message: 'Doctor has no organization affiliation' });
    orgId = primary.organizationId;
  }

  try {
    const slots = await listOpenSlots(req.params.id, orgId, date);
    res.json({ doctorId: req.params.id, organizationId: orgId, date, slots });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    throw err;
  }
});

// A doctor's roster is built purely from real appointment relationships —
// never a raw list of "all patients" or a hospital-wide directory. The
// status filter mirrors myAppointments: only visits that reached
// confirmation or beyond count as a legitimate relationship.
export const listMyPatients = asyncHandler(async (req, res) => {
  const rows = await prisma.appointment.findMany({
    where: { doctorId: req.user.id, status: { in: ['confirmed', 'completed', 'cancelled', 'no_show'] } },
    select: { patient: { select: { id: true, name: true, email: true, phone: true } } },
    distinct: ['patientId'],
    orderBy: { patientId: 'asc' },
  });
  res.json({ patients: rows.map((r) => r.patient) });
});

// Ownership via relationship, not via role: a doctor can only open a
// patient's detail if a real appointment ties them together — the same
// 404-if-no-relationship pattern as the Mongo-backed doctorController.
export const getMyPatientDetail = asyncHandler(async (req, res) => {
  const appointments = await prisma.appointment.findMany({
    where: { doctorId: req.user.id, patientId: req.params.patientId },
    orderBy: { createdAt: 'desc' },
  });
  if (!appointments.length) return res.status(404).json({ message: 'No relationship with this patient' });

  const [patient, profile] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.params.patientId }, select: { id: true, name: true, email: true, phone: true } }),
    prisma.patientProfile.findUnique({ where: { userId: req.params.patientId } }),
  ]);
  res.json({ patient, profile, appointments });
});

// Cross-patient prescriptions view for the doctor's own dashboard —
// every prescription's ownership traces back through
// Consultation.appointmentId -> Appointment.doctorId, so this can never
// surface another doctor's prescriptions.
export const listMyRecentPrescriptions = asyncHandler(async (req, res) => {
  const limitNum = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const prescriptions = await prisma.prescription.findMany({
    where: { consultation: { appointment: { doctorId: req.user.id } } },
    include: { consultation: { include: { appointment: { select: { id: true, date: true, patient: { select: { id: true, name: true } } } } } } },
    orderBy: { createdAt: 'desc' },
    take: limitNum,
  });
  res.json({
    prescriptions: prescriptions.map((p) => ({
      id: p.id, medicineName: p.medicineName, dosage: p.dosage, frequency: p.frequency, duration: p.duration, createdAt: p.createdAt,
      appointmentId: p.consultation.appointment.id, appointmentDate: p.consultation.appointment.date,
      patient: p.consultation.appointment.patient,
    })),
  });
});

// Real revenue only: a paid Invoice whose Appointment.doctorId is this
// doctor, split by that doctor's own DoctorOrganization.commissionPct for
// the appointment's organization (defaults to 100% — see schema comment).
// Defaults to the current calendar month; ?month=YYYY-MM selects another.
// If a paid invoice's appointment has no matching DoctorOrganization row
// (organization affiliation was removed after the fact), it's skipped
// rather than guessed at — logged so the gap is visible, never silently
// averaged away.
export const getMyEarnings = asyncHandler(async (req, res) => {
  const monthParam = req.query.month; // 'YYYY-MM'
  const now = new Date();
  const year = monthParam ? parseInt(monthParam.slice(0, 4), 10) : now.getUTCFullYear();
  const monthIndex = monthParam ? parseInt(monthParam.slice(5, 7), 10) - 1 : now.getUTCMonth();
  const periodStart = new Date(Date.UTC(year, monthIndex, 1));
  const periodEnd = new Date(Date.UTC(year, monthIndex + 1, 1));

  const invoices = await prisma.invoice.findMany({
    where: {
      status: 'paid',
      paidAt: { gte: periodStart, lt: periodEnd },
      appointment: { doctorId: req.user.id },
    },
    include: { appointment: { select: { id: true, date: true, organizationId: true, patient: { select: { id: true, name: true } } } } },
    orderBy: { paidAt: 'desc' },
  });

  const orgIds = [...new Set(invoices.map((inv) => inv.appointment.organizationId))];
  const affiliations = await prisma.doctorOrganization.findMany({
    where: { doctorId: req.user.id, organizationId: { in: orgIds } },
  });
  const commissionByOrg = new Map(affiliations.map((a) => [a.organizationId, Number(a.commissionPct)]));

  let totalShare = 0;
  const breakdown = [];
  const skipped = [];
  for (const inv of invoices) {
    const orgId = inv.appointment.organizationId;
    const commissionPct = commissionByOrg.get(orgId);
    if (commissionPct === undefined) {
      skipped.push({ invoiceId: inv.id, reason: 'No active affiliation with this appointment\'s organization' });
      continue;
    }
    const invoiceAmount = Number(inv.totalAmount);
    const doctorShare = Math.round(invoiceAmount * (commissionPct / 100) * 100) / 100;
    totalShare += doctorShare;
    breakdown.push({
      invoiceId: inv.id, appointmentId: inv.appointment.id, date: inv.appointment.date,
      patient: inv.appointment.patient, invoiceAmount, commissionPct, doctorShare, paidAt: inv.paidAt,
    });
  }

  res.json({
    period: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
    totalEarnings: Math.round(totalShare * 100) / 100,
    invoiceCount: breakdown.length,
    breakdown,
    skipped,
  });
});

// Cross-patient recent-documents view — scoped to patients this doctor
// has a real appointment relationship with (the same list listMyPatients
// derives), never a document belonging to an unrelated patient.
export const listMyRecentDocuments = asyncHandler(async (req, res) => {
  const limitNum = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const myPatients = await prisma.appointment.findMany({
    where: { doctorId: req.user.id, status: { in: ['confirmed', 'completed', 'cancelled', 'no_show'] } },
    select: { patientId: true },
    distinct: ['patientId'],
  });
  const patientIds = myPatients.map((p) => p.patientId);
  if (!patientIds.length) return res.json({ documents: [] });

  const documents = await prisma.medicalDocument.findMany({
    where: { patientId: { in: patientIds } },
    include: { patient: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
    take: limitNum,
  });
  res.json({
    documents: documents.map((d) => ({
      id: d.id, docType: d.docType, fileMime: d.fileMime, fileSize: d.fileSize, createdAt: d.createdAt,
      appointmentId: d.appointmentId, patient: d.patient,
    })),
  });
});
