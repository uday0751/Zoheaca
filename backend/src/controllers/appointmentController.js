import fs from 'fs';
import path from 'path';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import PatientProfile from '../models/PatientProfile.js';
import StaffProfile from '../models/StaffProfile.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { UPLOAD_DIR } from '../middleware/upload.js';
import { appointmentDetails, notifyHospitalTeam, notifyUser } from '../utils/notifications.js';

export const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, hospitalId, date, timeSlot, notes } = req.body;
  if (!date || !timeSlot || (!doctorId && !hospitalId)) {
    return res
      .status(400)
      .json({ message: 'date, timeSlot, and either doctorId or hospitalId are required' });
  }

  // Tagging a doctor routes the request to that doctor's hospital, which may
  // then only accept / reject / block it — never reassign. Leaving the
  // doctor untagged routes it to the hospital's general inbox, where staff
  // pick a suitable doctor themselves.
  let hospital = hospitalId;
  let doctor = null;
  let requestedDoctor = null;

  if (doctorId) {
    const doctorProfile = await DoctorProfile.findOne({ user: doctorId, verified: true });
    if (!doctorProfile) {
      return res.status(404).json({ message: 'Doctor not found or not verified' });
    }
    doctor = doctorId;
    requestedDoctor = doctorId;
    hospital = String(doctorProfile.hospital);
  }

  const appointment = await Appointment.create({
    patient: req.user.id,
    hospital,
    doctor,
    requestedDoctor,
    date,
    timeSlot,
    notes,
  });

  const [patientUser, doctorUser, hospitalUser] = await Promise.all([
    User.findById(req.user.id).select('name'),
    doctor ? User.findById(doctor).select('name') : null,
    User.findById(hospital).select('name'),
  ]);
  const details = appointmentDetails(appointment, {
    patientName: patientUser?.name,
    doctorName: doctorUser?.name || null,
    hospitalName: hospitalUser?.name,
  });
  await Promise.all([
    notifyUser(req.user.id, {
      actor: req.user.id,
      type: 'appointment_requested', category: 'appointment',
      title: 'Appointment request submitted',
      message: `Your request for ${date} at ${timeSlot} was sent to ${hospitalUser?.name || 'the hospital'}.`,
      details, entityType: 'appointment', entityId: appointment._id,
      actionUrl: '/patient/appointments',
    }),
    notifyHospitalTeam(hospital, {
      actor: req.user.id,
      type: 'new_appointment_request', category: 'appointment', priority: 'high',
      title: 'New appointment request',
      message: `${patientUser?.name || 'A patient'} requested ${date} at ${timeSlot}${doctorUser ? ` with ${doctorUser.name}` : ''}.`,
      details, entityType: 'appointment', entityId: appointment._id,
      actionUrl: '/hospital/appointments',
    }),
  ]);

  res.status(201).json({ appointment });
});

export const myAppointments = asyncHandler(async (req, res) => {
  // A doctor's queue only shows appointments the hospital has confirmed (or
  // that have since moved past confirmation) — pending/assigned requests
  // are still sitting in the hospital's inbox, not the doctor's yet.
  const filter =
    req.user.role === 'doctor'
      ? { doctor: req.user.id, status: { $in: ['confirmed', 'completed', 'cancelled'] } }
      : { patient: req.user.id };

  const appointments = await Appointment.find(filter)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name email phone')
    .sort({ createdAt: -1 });

  if (req.user.role !== 'doctor') {
    return res.json({ appointments });
  }

  const patientIds = [...new Set(appointments.map((a) => String(a.patient._id)))];
  const profiles = await PatientProfile.find({ user: { $in: patientIds } }, 'user gender');
  const genderByUser = new Map(profiles.map((p) => [String(p.user), p.gender]));
  const result = appointments.map((a) => {
    const obj = a.toObject();
    obj.patient.gender = genderByUser.get(String(a.patient._id)) || null;
    return obj;
  });

  res.json({ appointments: result });
});

// Accept/reject/block of pending & assigned requests now happens on the
// hospital side (see hospitalController.js) — a doctor only takes over once
// the hospital has confirmed the appointment into their queue.
const DOCTOR_TRANSITIONS = {
  confirmed: ['completed'],
};

const PATIENT_TRANSITIONS = {
  pending: ['cancelled'],
  assigned: ['cancelled'],
  confirmed: ['cancelled'],
};

export const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found' });
  }

  const isDoctor = req.user.role === 'doctor' && String(appointment.doctor) === req.user.id;
  const isPatient = req.user.role === 'patient' && String(appointment.patient) === req.user.id;
  if (!isDoctor && !isPatient) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const allowed = isDoctor ? DOCTOR_TRANSITIONS : PATIENT_TRANSITIONS;
  const validNextStates = allowed[appointment.status] || [];
  if (!validNextStates.includes(status)) {
    return res.status(400).json({
      message: `Cannot transition from ${appointment.status} to ${status}`,
    });
  }

  appointment.status = status;
  await appointment.save();
  const [patientUser, doctorUser, hospitalUser] = await Promise.all([
    User.findById(appointment.patient).select('name'),
    appointment.doctor ? User.findById(appointment.doctor).select('name') : null,
    User.findById(appointment.hospital).select('name'),
  ]);
  const details = appointmentDetails(appointment, {
    patientName: patientUser?.name,
    doctorName: doctorUser?.name || null,
    hospitalName: hospitalUser?.name,
  });
  if (isPatient && status === 'cancelled') {
    await Promise.all([
      notifyHospitalTeam(appointment.hospital, {
        actor: req.user.id, type: 'appointment_cancelled', category: 'appointment', priority: 'high',
        title: 'Appointment cancelled by patient',
        message: `${patientUser?.name || 'The patient'} cancelled the ${appointment.date} appointment at ${appointment.timeSlot}.`,
        details, entityType: 'appointment', entityId: appointment._id, actionUrl: '/hospital/appointments',
      }),
      appointment.doctor && notifyUser(appointment.doctor, {
        actor: req.user.id, type: 'appointment_cancelled', category: 'appointment', priority: 'high',
        title: 'Appointment cancelled',
        message: `${patientUser?.name || 'Your patient'} cancelled the ${appointment.date} appointment at ${appointment.timeSlot}.`,
        details, entityType: 'appointment', entityId: appointment._id, actionUrl: '/doctor/appointments',
      }),
    ]);
  }
  if (isDoctor && status === 'completed') {
    await notifyUser(appointment.patient, {
      actor: req.user.id, type: 'appointment_completed', category: 'medical',
      title: 'Consultation completed',
      message: `Your appointment with ${doctorUser?.name || 'your doctor'} has been marked completed.`,
      details, entityType: 'appointment', entityId: appointment._id,
      actionUrl: '/patient/medical-records',
    });
  }
  res.json({ appointment });
});

const INVOICE_STATUSES = ['pending', 'paid', 'overdue', 'cancelled'];
const ATTACHMENT_TYPES = ['prescription', 'report', 'document', 'other'];

async function loadOwnedAppointment(req) {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    const err = new Error('Appointment not found');
    err.status = 404;
    throw err;
  }
  if (req.user.role !== 'doctor' || String(appointment.doctor) !== req.user.id) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  return appointment;
}

async function respondWithAppointment(res, id, status = 200) {
  const populated = await Appointment.findById(id)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name email phone');
  res.status(status).json({ appointment: populated });
}

export const updateConsultation = asyncHandler(async (req, res) => {
  let appointment;
  try {
    appointment = await loadOwnedAppointment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  const { diagnosis, medicines, precautions, summary } = req.body;
  const cleanMedicines = Array.isArray(medicines)
    ? medicines
        .filter((m) => m && m.name && m.name.trim())
        .map((m) => ({
          name: m.name.trim(),
          dosage: m.dosage || '',
          frequency: m.frequency || '',
          duration: m.duration || '',
        }))
    : appointment.consultation?.medicines || [];

  appointment.consultation = {
    diagnosis: diagnosis ?? appointment.consultation?.diagnosis ?? '',
    medicines: cleanMedicines,
    precautions: precautions ?? appointment.consultation?.precautions ?? '',
    summary: summary ?? appointment.consultation?.summary ?? '',
    updatedAt: new Date(),
  };
  await appointment.save();
  const doctorUser = await User.findById(req.user.id).select('name');
  await notifyUser(appointment.patient, {
    actor: req.user.id, type: 'consultation_updated', category: 'medical', priority: 'high',
    title: 'Consultation notes updated',
    message: `${doctorUser?.name || 'Your doctor'} updated your diagnosis, medicines, or care instructions.`,
    details: appointmentDetails(appointment, {
      doctorName: doctorUser?.name,
      diagnosis: appointment.consultation?.diagnosis || '',
      medicinesCount: appointment.consultation?.medicines?.length || 0,
    }),
    entityType: 'appointment', entityId: appointment._id, actionUrl: '/patient/medical-records',
  });
  await respondWithAppointment(res, appointment._id);
});

export const addAttachment = asyncHandler(async (req, res) => {
  let appointment;
  try {
    appointment = await loadOwnedAppointment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  if (!req.file) {
    return res.status(400).json({ message: 'File is required' });
  }

  const { type } = req.body;
  appointment.attachments.push({
    name: req.file.originalname,
    url: `/uploads/${req.file.filename}`,
    mimeType: req.file.mimetype,
    size: req.file.size,
    type: ATTACHMENT_TYPES.includes(type) ? type : 'document',
    uploadedAt: new Date(),
  });
  await appointment.save();
  const doctorUser = await User.findById(req.user.id).select('name');
  await notifyUser(appointment.patient, {
    actor: req.user.id, type: 'medical_document_added', category: 'medical', priority: 'high',
    title: 'New medical document',
    message: `${doctorUser?.name || 'Your doctor'} added ${req.file.originalname} to your medical record.`,
    details: appointmentDetails(appointment, { doctorName: doctorUser?.name, fileName: req.file.originalname, documentType: type || 'document' }),
    entityType: 'appointment', entityId: appointment._id, actionUrl: '/patient/medical-records',
  });
  await respondWithAppointment(res, appointment._id, 201);
});

// Attachments are medical documents — they are never served statically.
// Every fetch is authenticated and checked against the same relationship
// that already governs the rest of the appointment (patient who owns it,
// the assigned doctor, the owning hospital, staff of that hospital, admin).
export const viewAttachment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found' });
  }

  const uid = req.user.id;
  const role = req.user.role;
  let authorized =
    (role === 'patient' && String(appointment.patient) === uid) ||
    (role === 'doctor' && String(appointment.doctor) === uid) ||
    (role === 'hospital' && String(appointment.hospital) === uid) ||
    role === 'admin';

  if (!authorized && role === 'staff') {
    const staff = await StaffProfile.findOne({ user: uid });
    authorized = !!staff && String(staff.hospital) === String(appointment.hospital);
  }

  if (!authorized) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const attachment = appointment.attachments.id(req.params.attachmentId);
  if (!attachment) {
    return res.status(404).json({ message: 'Attachment not found' });
  }

  const filePath = path.join(UPLOAD_DIR, path.basename(attachment.url));
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'File not found' });
  }

  res.setHeader('Content-Type', attachment.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(attachment.name)}"`);
  fs.createReadStream(filePath).pipe(res);
});

export const deleteAttachment = asyncHandler(async (req, res) => {
  let appointment;
  try {
    appointment = await loadOwnedAppointment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  const attachment = appointment.attachments.id(req.params.attachmentId);
  if (attachment) {
    const filePath = path.join(UPLOAD_DIR, path.basename(attachment.url));
    fs.unlink(filePath, () => {});
    attachment.deleteOne();
    await appointment.save();
  }
  await respondWithAppointment(res, appointment._id);
});

export const saveInvoice = asyncHandler(async (req, res) => {
  let appointment;
  try {
    appointment = await loadOwnedAppointment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  const { items, status, dueDate, notes } = req.body;
  if (status && !INVOICE_STATUSES.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${INVOICE_STATUSES.join(', ')}` });
  }

  const cleanItems = Array.isArray(items)
    ? items
        .filter((i) => i && (i.description || Number(i.amount)))
        .map((i) => ({ description: i.description || '', amount: Number(i.amount) || 0 }))
    : appointment.invoice?.items || [];
  const totalAmount = cleanItems.reduce((sum, i) => sum + i.amount, 0);

  const isNew = !appointment.invoice;
  const nextStatus = status || appointment.invoice?.status || 'pending';

  appointment.invoice = {
    items: cleanItems,
    totalAmount,
    status: nextStatus,
    issuedDate: appointment.invoice?.issuedDate || new Date(),
    dueDate: dueDate ? new Date(dueDate) : appointment.invoice?.dueDate,
    paidAt: nextStatus === 'paid' ? appointment.invoice?.paidAt || new Date() : undefined,
    notes: notes ?? appointment.invoice?.notes ?? '',
  };
  await appointment.save();
  const doctorUser = await User.findById(req.user.id).select('name');
  await notifyUser(appointment.patient, {
    actor: req.user.id, type: isNew ? 'invoice_created' : 'invoice_updated', category: 'billing', priority: 'high',
    title: isNew ? 'New invoice available' : 'Invoice updated',
    message: `${doctorUser?.name || 'Your doctor'} ${isNew ? 'issued' : 'updated'} an invoice for ₹${totalAmount.toLocaleString()}.`,
    details: appointmentDetails(appointment, { doctorName: doctorUser?.name, totalAmount, invoiceStatus: nextStatus, dueDate: appointment.invoice?.dueDate || null }),
    entityType: 'appointment', entityId: appointment._id, actionUrl: '/patient/medical-records',
  });
  await respondWithAppointment(res, appointment._id, isNew ? 201 : 200);
});

export const updateInvoiceStatus = asyncHandler(async (req, res) => {
  let appointment;
  try {
    appointment = await loadOwnedAppointment(req);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  if (!appointment.invoice) {
    return res.status(400).json({ message: 'No invoice exists for this appointment yet' });
  }
  const { status } = req.body;
  if (!INVOICE_STATUSES.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${INVOICE_STATUSES.join(', ')}` });
  }

  appointment.invoice.status = status;
  appointment.invoice.paidAt = status === 'paid' ? new Date() : undefined;
  await appointment.save();
  await notifyUser(appointment.patient, {
    actor: req.user.id, type: 'invoice_status_changed', category: 'billing',
    title: `Invoice ${status}`,
    message: `Your invoice of ₹${Number(appointment.invoice.totalAmount || 0).toLocaleString()} is now ${status}.`,
    details: appointmentDetails(appointment, { totalAmount: appointment.invoice.totalAmount, invoiceStatus: status }),
    entityType: 'appointment', entityId: appointment._id, actionUrl: '/patient/medical-records',
  });
  await respondWithAppointment(res, appointment._id);
});
