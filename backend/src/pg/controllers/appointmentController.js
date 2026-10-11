import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { formatDateKey, formatTimeKey } from '../utils/slots.js';
import { isAuthorizedForAppointment } from '../utils/appointmentAccess.js';
import { notifyUser, notifyOrganization } from '../services/notifications/index.js';

async function notifyAppointmentParties(appointment, build) {
  try {
    const [patient, doctor] = await Promise.all([
      prisma.user.findUnique({ where: { id: appointment.patientId }, select: { name: true } }),
      appointment.doctorId ? prisma.user.findUnique({ where: { id: appointment.doctorId }, select: { name: true } }) : null,
    ]);
    await build({ patientName: patient?.name, doctorName: doctor?.name });
  } catch (err) {
    console.error('Appointment notification failed:', err);
  }
}

const APPOINTMENT_INCLUDE_SAFE = {
  patient: { select: { id: true, name: true, email: true, phone: true } },
  doctor: { select: { id: true, name: true, email: true, phone: true } },
};

const DOCTOR_TRANSITIONS = { confirmed: ['completed', 'no_show'] };
const PATIENT_TRANSITIONS = { pending: ['cancelled'], assigned: ['cancelled'], confirmed: ['cancelled'] };
const RESCHEDULABLE_STATUSES = ['pending', 'assigned', 'confirmed'];

// The core double-booking defense. slotId is the ONLY thing the client
// supplies for scheduling — never a date/time string. Within one
// transaction: read the slot, then atomically claim it with an UPDATE
// whose WHERE clause re-checks status = 'open'. Postgres takes a row lock
// for the duration of that UPDATE even under READ COMMITTED, so a second
// concurrent transaction attempting the same claim blocks until the first
// commits, then re-evaluates the WHERE against the now-'booked' row and
// matches zero rows — it never overwrites a real booking. The
// UNIQUE(doctor_id, slot_start) constraint is the second, independent
// line of defense: it guarantees two slot rows can never exist for the
// same doctor at the same instant in the first place.
export const bookAppointment = asyncHandler(async (req, res) => {
  const { slotId } = req.body;
  if (!slotId) return res.status(400).json({ message: 'slotId is required' });

  let appointmentId;
  try {
    appointmentId = await prisma.$transaction(async (tx) => {
      const slot = await tx.appointmentSlot.findUnique({ where: { id: slotId } });
      if (!slot) { const e = new Error('Slot not found'); e.status = 404; throw e; }
      if (slot.slotStart < new Date()) { const e = new Error('Cannot book a slot in the past'); e.status = 400; throw e; }

      const claim = await tx.appointmentSlot.updateMany({ where: { id: slotId, status: 'open' }, data: { status: 'booked' } });
      if (claim.count === 0) { const e = new Error('This slot is no longer available'); e.status = 409; throw e; }

      const appt = await tx.appointment.create({
        data: {
          patientId: req.user.id, organizationId: slot.organizationId, doctorId: slot.doctorId, slotId: slot.id,
          date: formatDateKey(slot.slotStart), timeSlot: formatTimeKey(slot.slotStart), status: 'pending',
        },
      });
      await tx.appointmentStatusHistory.create({ data: { appointmentId: appt.id, toStatus: 'pending', changedById: req.user.id, reason: 'Booked' } });
      return appt.id;
    });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    throw err;
  }

  const full = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: APPOINTMENT_INCLUDE_SAFE });
  res.status(201).json({ appointment: full });

  notifyAppointmentParties(full, async ({ doctorName }) => {
    await notifyUser(full.patientId, {
      actor: full.patientId, type: 'appointment_requested', category: 'appointment',
      title: 'Appointment request submitted',
      message: `Your request for ${full.date} at ${full.timeSlot}${doctorName ? ` with ${doctorName}` : ''} was sent to the facility.`,
      entityType: 'appointment', entityId: full.id, actionUrl: '/patient/appointments',
    });
    await notifyOrganization(full.organizationId, {
      actor: full.patientId, type: 'new_appointment_request', category: 'appointment', priority: 'high',
      title: 'New appointment request',
      message: `A patient requested ${full.date} at ${full.timeSlot}${doctorName ? ` with ${doctorName}` : ''}.`,
      entityType: 'appointment', entityId: full.id, actionUrl: '/hospital/appointments',
    });
  });
});

export const myAppointments = asyncHandler(async (req, res) => {
  // Mirrors the Mongo behavior: a doctor's queue only shows appointments
  // past the pending review stage — hospital-side pending requests aren't
  // "theirs" yet.
  const where = req.user.role === 'doctor'
    ? { doctorId: req.user.id, status: { in: ['confirmed', 'completed', 'cancelled', 'no_show'] } }
    : { patientId: req.user.id };
  const appointments = await prisma.appointment.findMany({ where, include: APPOINTMENT_INCLUDE_SAFE, orderBy: { createdAt: 'desc' } });
  res.json({ appointments });
});

export const getAppointmentDetail = asyncHandler(async (req, res) => {
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id }, include: APPOINTMENT_INCLUDE_SAFE });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (!(await isAuthorizedForAppointment(req, appointment))) return res.status(403).json({ message: 'Forbidden' });
  res.json({ appointment });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

  const isDoctor = req.user.role === 'doctor' && appointment.doctorId === req.user.id;
  const isPatient = req.user.role === 'patient' && appointment.patientId === req.user.id;
  if (!isDoctor && !isPatient) return res.status(403).json({ message: 'Forbidden' });

  const allowed = isDoctor ? DOCTOR_TRANSITIONS : PATIENT_TRANSITIONS;
  const validNext = allowed[appointment.status] || [];
  if (!validNext.includes(status)) {
    return res.status(400).json({ message: `Cannot transition from ${appointment.status} to ${status}` });
  }

  if (status === 'no_show') {
    const slot = appointment.slotId ? await prisma.appointmentSlot.findUnique({ where: { id: appointment.slotId } }) : null;
    if (slot && slot.slotEnd > new Date()) {
      return res.status(400).json({ message: 'Cannot mark no-show before the appointment time has passed' });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.appointment.update({ where: { id: appointment.id }, data: { status } });
    await tx.appointmentStatusHistory.create({ data: { appointmentId: appointment.id, fromStatus: appointment.status, toStatus: status, changedById: req.user.id } });
    // Cancelling releases the slot back to the pool — a completed or
    // no-show visit keeps it booked, since that time genuinely happened.
    if (status === 'cancelled' && appointment.slotId) {
      await tx.appointmentSlot.update({ where: { id: appointment.slotId }, data: { status: 'open' } });
    }
  });

  const full = await prisma.appointment.findUnique({ where: { id: appointment.id }, include: APPOINTMENT_INCLUDE_SAFE });
  res.json({ appointment: full });

  if (status === 'cancelled') {
    notifyAppointmentParties(full, async ({ patientName, doctorName }) => {
      await notifyOrganization(full.organizationId, {
        actor: req.user.id, type: 'appointment_cancelled', category: 'appointment', priority: 'high',
        title: 'Appointment cancelled by patient',
        message: `${patientName || 'A patient'} cancelled the ${full.date} appointment at ${full.timeSlot}.`,
        entityType: 'appointment', entityId: full.id, actionUrl: '/hospital/appointments',
      });
      if (full.doctorId) {
        await notifyUser(full.doctorId, {
          actor: req.user.id, type: 'appointment_cancelled', category: 'appointment', priority: 'high',
          title: 'Appointment cancelled',
          message: `${patientName || 'Your patient'} cancelled the ${full.date} appointment at ${full.timeSlot}.`,
          entityType: 'appointment', entityId: full.id, actionUrl: '/doctor/appointments',
        });
      }
    });
  } else if (status === 'completed') {
    notifyAppointmentParties(full, async ({ doctorName }) => {
      await notifyUser(full.patientId, {
        actor: req.user.id, type: 'appointment_completed', category: 'medical',
        title: 'Consultation completed',
        message: `Your appointment with ${doctorName || 'your doctor'} has been marked completed.`,
        entityType: 'appointment', entityId: full.id, actionUrl: '/patient/medical-records',
      });
    });
  } else if (status === 'no_show') {
    notifyAppointmentParties(full, async () => {
      await notifyOrganization(full.organizationId, {
        actor: req.user.id, type: 'appointment_no_show', category: 'appointment', priority: 'normal',
        title: 'Patient no-show recorded',
        message: `A no-show was recorded for the ${full.date} appointment at ${full.timeSlot}.`,
        entityType: 'appointment', entityId: full.id, actionUrl: '/hospital/appointments',
      });
    });
  }
});

export const rescheduleAppointment = asyncHandler(async (req, res) => {
  const { slotId } = req.body;
  if (!slotId) return res.status(400).json({ message: 'slotId is required' });

  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (appointment.patientId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  if (!RESCHEDULABLE_STATUSES.includes(appointment.status)) {
    return res.status(400).json({ message: `Cannot reschedule an appointment with status ${appointment.status}` });
  }

  try {
    await prisma.$transaction(async (tx) => {
      const newSlot = await tx.appointmentSlot.findUnique({ where: { id: slotId } });
      if (!newSlot) { const e = new Error('Slot not found'); e.status = 404; throw e; }
      if (newSlot.doctorId !== appointment.doctorId) { const e = new Error('Reschedule must stay with the same doctor'); e.status = 400; throw e; }
      if (newSlot.slotStart < new Date()) { const e = new Error('Cannot reschedule to a slot in the past'); e.status = 400; throw e; }

      const claim = await tx.appointmentSlot.updateMany({ where: { id: slotId, status: 'open' }, data: { status: 'booked' } });
      if (claim.count === 0) { const e = new Error('This slot is no longer available'); e.status = 409; throw e; }

      if (appointment.slotId) {
        await tx.appointmentSlot.update({ where: { id: appointment.slotId }, data: { status: 'open' } });
      }
      // A reschedule needs re-confirmation, same as a fresh booking.
      await tx.appointment.update({
        where: { id: appointment.id },
        data: { slotId: newSlot.id, date: formatDateKey(newSlot.slotStart), timeSlot: formatTimeKey(newSlot.slotStart), status: 'pending' },
      });
      await tx.appointmentStatusHistory.create({
        data: { appointmentId: appointment.id, fromStatus: appointment.status, toStatus: 'pending', changedById: req.user.id, reason: 'Rescheduled by patient' },
      });
    });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    throw err;
  }

  const full = await prisma.appointment.findUnique({ where: { id: req.params.id }, include: APPOINTMENT_INCLUDE_SAFE });
  res.json({ appointment: full });

  notifyAppointmentParties(full, async ({ patientName }) => {
    await notifyOrganization(full.organizationId, {
      actor: req.user.id, type: 'appointment_rescheduled', category: 'appointment', priority: 'high',
      title: 'Appointment rescheduled',
      message: `${patientName || 'A patient'} rescheduled to ${full.date} at ${full.timeSlot}. Please re-review.`,
      entityType: 'appointment', entityId: full.id, actionUrl: '/hospital/appointments',
    });
  });
});

export const getAppointmentHistory = asyncHandler(async (req, res) => {
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (!(await isAuthorizedForAppointment(req, appointment))) return res.status(403).json({ message: 'Forbidden' });

  const history = await prisma.appointmentStatusHistory.findMany({ where: { appointmentId: req.params.id }, orderBy: { createdAt: 'asc' } });
  res.json({ history });
});

export const upsertConsultation = asyncHandler(async (req, res) => {
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (req.user.role !== 'doctor' || appointment.doctorId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const { diagnosis, precautions, summary, medicines } = req.body;
  const cleanMedicines = Array.isArray(medicines)
    ? medicines
        .filter((m) => m && m.name && m.name.trim())
        .map((m) => ({ medicineName: m.name.trim(), dosage: m.dosage || '', frequency: m.frequency || '', duration: m.duration || '' }))
    : [];

  await prisma.$transaction(async (tx) => {
    await tx.consultation.upsert({
      where: { appointmentId: appointment.id },
      update: { diagnosis: diagnosis ?? '', precautions: precautions ?? '', summary: summary ?? '' },
      create: { appointmentId: appointment.id, diagnosis: diagnosis ?? '', precautions: precautions ?? '', summary: summary ?? '' },
    });
    // Replace-all is simplest and matches how the Mongo-side consultation
    // editor works (the doctor resubmits the full medicine list each save).
    await tx.prescription.deleteMany({ where: { consultationId: appointment.id } });
    if (cleanMedicines.length) {
      await tx.prescription.createMany({ data: cleanMedicines.map((m) => ({ consultationId: appointment.id, ...m })) });
    }
  });

  const full = await prisma.consultation.findUnique({ where: { appointmentId: appointment.id }, include: { prescriptions: true } });
  res.json({ consultation: full });

  try {
    const doctor = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
    await notifyUser(appointment.patientId, {
      actor: req.user.id, type: 'consultation_updated', category: 'medical', priority: 'high',
      title: 'Consultation notes updated',
      message: `${doctor?.name || 'Your doctor'} updated your diagnosis, medicines, or care instructions.`,
      details: { diagnosis: full.diagnosis, medicinesCount: full.prescriptions.length },
      entityType: 'appointment', entityId: appointment.id, actionUrl: '/patient/medical-records',
    });
  } catch (err) {
    console.error('Consultation notification failed:', err);
  }
});

export const getConsultation = asyncHandler(async (req, res) => {
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (!(await isAuthorizedForAppointment(req, appointment))) return res.status(403).json({ message: 'Forbidden' });

  const consultation = await prisma.consultation.findUnique({ where: { appointmentId: appointment.id }, include: { prescriptions: true } });
  if (!consultation) return res.status(404).json({ message: 'No consultation recorded for this appointment yet' });
  res.json({ consultation });
});

// The doctor-facing counterpart to a patient's real Razorpay payment flow
// (paymentController.js): a doctor issues/edits the line items on their
// own appointment's invoice. Deliberately NOT a general status setter —
// 'paid' can only ever be reached by a cryptographically-verified
// provider callback or webhook (see reconcilePaymentPaid), never a direct
// doctor assertion. That's a real, intentional behavior change from the
// Mongo-era endpoint this replaces, which let a doctor flip status to
// 'paid' by hand — Phase 10 eliminated that exact pattern everywhere else
// in the payment system, and this endpoint must not reintroduce it.
const DOCTOR_SETTABLE_INVOICE_STATUSES = ['pending', 'cancelled'];

export const upsertInvoice = asyncHandler(async (req, res) => {
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (req.user.role !== 'doctor' || appointment.doctorId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  if (!appointment.organizationId) {
    return res.status(400).json({ message: 'This appointment has no organization to bill against' });
  }

  const { items, status, dueDate, notes } = req.body;
  if (status !== undefined && !DOCTOR_SETTABLE_INVOICE_STATUSES.includes(status)) {
    return res.status(400).json({
      message: status === 'paid'
        ? 'An invoice can only be marked paid by a verified payment — it cannot be set directly.'
        : `status must be one of: ${DOCTOR_SETTABLE_INVOICE_STATUSES.join(', ')}`,
    });
  }

  const cleanItems = Array.isArray(items)
    ? items.filter((i) => i && (i.description || Number(i.amount))).map((i) => ({
        description: i.description || '', amount: Number(i.amount) || 0, quantity: Number(i.quantity) || 1,
      }))
    : null;

  const existing = await prisma.invoice.findUnique({ where: { appointmentId: appointment.id }, include: { items: true } });
  const totalAmount = cleanItems
    ? cleanItems.reduce((sum, i) => sum + i.amount * i.quantity, 0)
    : existing?.items.reduce((sum, i) => sum + Number(i.amount) * i.quantity, 0) || 0;
  const isNew = !existing;

  const invoice = await prisma.$transaction(async (tx) => {
    const saved = await tx.invoice.upsert({
      where: { appointmentId: appointment.id },
      create: {
        appointmentId: appointment.id, organizationId: appointment.organizationId,
        status: status || 'pending', totalAmount,
        dueDate: dueDate ? new Date(dueDate) : null, notes: notes ?? '',
      },
      update: {
        ...(status !== undefined ? { status } : {}),
        ...(cleanItems ? { totalAmount } : {}),
        ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {}),
        ...(notes !== undefined ? { notes } : {}),
      },
    });
    if (cleanItems) {
      await tx.invoiceItem.deleteMany({ where: { invoiceId: saved.id } });
      await tx.invoiceItem.createMany({ data: cleanItems.map((i) => ({ invoiceId: saved.id, ...i })) });
    }
    return tx.invoice.findUnique({ where: { id: saved.id }, include: { items: true } });
  });

  res.status(isNew ? 201 : 200).json({ invoice });

  try {
    const doctor = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true } });
    await notifyUser(appointment.patientId, {
      actor: req.user.id, type: isNew ? 'invoice_created' : 'invoice_updated', category: 'billing', priority: 'high',
      title: isNew ? 'New invoice available' : 'Invoice updated',
      message: `${doctor?.name || 'Your doctor'} ${isNew ? 'issued' : 'updated'} an invoice for ₹${Number(totalAmount).toLocaleString('en-IN')}.`,
      entityType: 'appointment', entityId: appointment.id, actionUrl: '/patient/billing',
    });
  } catch (err) {
    console.error('Invoice notification failed:', err);
  }
});

export const getInvoice = asyncHandler(async (req, res) => {
  const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (!(await isAuthorizedForAppointment(req, appointment))) return res.status(403).json({ message: 'Forbidden' });

  const invoice = await prisma.invoice.findUnique({ where: { appointmentId: appointment.id }, include: { items: true } });
  if (!invoice) return res.status(404).json({ message: 'No invoice exists for this appointment yet' });
  res.json({ invoice });
});
