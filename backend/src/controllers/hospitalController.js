import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import StaffProfile, { STAFF_ROLES, STAFF_PERMISSIONS } from '../models/StaffProfile.js';
import Appointment from '../models/Appointment.js';
import ActivityLog from '../models/ActivityLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { appointmentDetails, notifyUser } from '../utils/notifications.js';

// A hospital's own login can do everything for its org. A staff login can
// only do what its StaffProfile.permissions grants it.
async function resolveHospitalActor(req) {
  if (req.user.role === 'hospital') {
    return { hospitalId: req.user.id, isOwner: true, permissions: STAFF_PERMISSIONS };
  }
  const staff = await StaffProfile.findOne({ user: req.user.id });
  if (!staff) return null;
  return { hospitalId: String(staff.hospital), isOwner: false, permissions: staff.permissions || [] };
}

function can(actor, action) {
  return actor.isOwner || actor.permissions.includes(action);
}

// Records who did what, for the staff activity log. Best-effort — the
// acting user's name is snapshotted so the log still reads sensibly if
// that account is ever removed later.
async function logActivity(req, actor, { action, description, targetType, targetId }) {
  const actingUser = await User.findById(req.user.id).select('name');
  await ActivityLog.create({
    hospital: actor.hospitalId,
    actor: req.user.id,
    actorName: actingUser?.name || 'Unknown',
    actorRole: req.user.role,
    action,
    description,
    targetType,
    targetId,
  });
}

export const createDoctor = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, 'manage_doctors')) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const {
    name,
    email,
    password,
    phone,
    specialty,
    experienceYears,
    consultationFee,
    clinicName,
    clinicAddress,
    workingHours,
    bio,
  } = req.body;
  if (!name || !email || !password || !specialty || !consultationFee || !clinicName || !clinicAddress) {
    return res.status(400).json({
      message: 'name, email, password, specialty, consultationFee, clinicName, and clinicAddress are required',
    });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, phone, role: 'doctor' });

  const doctor = await DoctorProfile.create({
    user: user._id,
    hospital: actor.hospitalId,
    specialty,
    experienceYears,
    consultationFee,
    clinicName,
    clinicAddress,
    workingHours,
    bio,
    verified: true,
  });

  await notifyUser(user._id, {
    actor: req.user.id, type: 'doctor_account_created', category: 'account', priority: 'high',
    title: 'Your doctor account is ready',
    message: `${actor.isOwner ? 'Your hospital' : 'Hospital staff'} added you to the ${clinicName} roster. You can now sign in and complete your profile.`,
    details: { specialty, clinicName, clinicAddress, hospitalId: actor.hospitalId },
    entityType: 'doctor', entityId: doctor._id, actionUrl: '/doctor/profile',
  });

  await logActivity(req, actor, {
    action: 'create_doctor',
    description: `Added ${name} to the roster (${specialty})`,
    targetType: 'doctor',
    targetId: doctor._id,
  });

  res.status(201).json({
    doctor: { ...doctor.toObject(), user: { id: user._id, name: user.name, email: user.email, phone: user.phone } },
  });
});

export const listHospitalDoctors = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor) return res.status(403).json({ message: 'Forbidden' });

  const { search, status, page, limit } = req.query;
  const filter = { hospital: actor.hospitalId };
  if (status) filter.status = status;

  if (search) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingUsers = await User.find({ role: 'doctor', name: regex }).select('_id');
    filter.$or = [{ specialty: regex }, { clinicName: regex }, { user: { $in: matchingUsers.map((u) => u._id) } }];
  }

  const total = await DoctorProfile.countDocuments(filter);

  let query = DoctorProfile.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 });
  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : null;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  if (limitNum) {
    query = query.skip((pageNum - 1) * limitNum).limit(limitNum);
  }

  const doctors = await query;
  res.json({
    doctors,
    total,
    page: pageNum,
    limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
  });
});

export const createStaff = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, 'manage_staff')) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const { name, email, password, phone, staffRole, permissions } = req.body;
  if (!name || !email || !password || !staffRole) {
    return res.status(400).json({ message: 'name, email, password, and staffRole are required' });
  }
  if (!STAFF_ROLES.includes(staffRole)) {
    return res.status(400).json({ message: `staffRole must be one of: ${STAFF_ROLES.join(', ')}` });
  }
  const requestedPermissions = Array.isArray(permissions)
    ? permissions.filter((p) => STAFF_PERMISSIONS.includes(p))
    : [];
  // A staff member can never grant a permission they don't hold themselves —
  // only the hospital owner can bootstrap the full permission set.
  const cleanPermissions = actor.isOwner
    ? requestedPermissions
    : requestedPermissions.filter((p) => actor.permissions.includes(p));

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, phone, role: 'staff' });

  const staff = await StaffProfile.create({
    user: user._id,
    hospital: actor.hospitalId,
    staffRole,
    permissions: cleanPermissions,
  });

  await notifyUser(user._id, {
    actor: req.user.id, type: 'staff_account_created', category: 'account', priority: 'high',
    title: 'Your staff account is ready',
    message: `You were added as ${staffRole}. Review your permissions and hospital workspace.`,
    details: { staffRole, permissions: cleanPermissions, hospitalId: actor.hospitalId },
    entityType: 'staff', entityId: staff._id, actionUrl: '/hospital',
  });

  await logActivity(req, actor, {
    action: 'create_staff',
    description: `Added ${name} as ${staffRole}`,
    targetType: 'staff',
    targetId: staff._id,
  });

  res.status(201).json({
    staff: { ...staff.toObject(), user: { id: user._id, name: user.name, email: user.email, phone: user.phone } },
  });
});

export const listHospitalStaff = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, 'manage_staff')) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const staff = await StaffProfile.find({ hospital: actor.hospitalId }).populate('user', 'name email phone');
  res.json({ staff });
});

export const getStaffActivity = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, 'manage_staff')) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const staffProfile = await StaffProfile.findById(req.params.id);
  if (!staffProfile || String(staffProfile.hospital) !== actor.hospitalId) {
    return res.status(404).json({ message: 'Staff member not found' });
  }

  const logs = await ActivityLog.find({ hospital: actor.hospitalId, actor: staffProfile.user })
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ logs });
});

export const getHospitalActivity = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, 'manage_staff')) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const logs = await ActivityLog.find({ hospital: actor.hospitalId })
    .sort({ createdAt: -1 })
    .limit(500);
  res.json({ logs });
});

export const listHospitalAppointments = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor) return res.status(403).json({ message: 'Forbidden' });

  const { status, search, page, limit } = req.query;
  const filter = { hospital: actor.hospitalId };
  if (status) {
    const statuses = status.split(',').map((s) => s.trim()).filter(Boolean);
    if (statuses.length) filter.status = { $in: statuses };
  }

  if (search) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingPatients = await User.find({ role: 'patient', $or: [{ name: regex }, { email: regex }] }).select(
      '_id'
    );
    filter.patient = { $in: matchingPatients.map((u) => u._id) };
  }

  const parsedLimit = Number.parseInt(limit, 10);
  const limitNum = Number.isFinite(parsedLimit) ? Math.min(100, Math.max(1, parsedLimit)) : null;
  const parsedPage = Number.parseInt(page, 10);
  const requestedPage = Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;

  const [total, statusGroups] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.aggregate([
      { $match: { hospital: new mongoose.Types.ObjectId(actor.hospitalId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  const totalPages = limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1;
  const pageNum = Math.min(requestedPage, totalPages);

  let query = Appointment.find(filter)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name email')
    .populate('requestedDoctor', 'name email')
    .sort({ createdAt: -1 });

  if (limitNum) {
    query = query.skip((pageNum - 1) * limitNum).limit(limitNum);
  }

  const appointments = await query;
  res.json({
    appointments,
    total,
    page: pageNum,
    limit: limitNum || total,
    totalPages,
    statusCounts: Object.fromEntries(statusGroups.map((group) => [group._id, group.count])),
  });
});

async function loadHospitalAppointment(req, actor) {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment || String(appointment.hospital) !== actor.hospitalId) {
    const err = new Error('Appointment not found');
    err.status = 404;
    throw err;
  }
  return appointment;
}

async function respondWithAppointment(res, id) {
  const populated = await Appointment.findById(id)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name email')
    .populate('requestedDoctor', 'name email');
  res.json({ appointment: populated });
}

export const assignAppointmentDoctor = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, 'assign_doctor')) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const { doctorId } = req.body;
  if (!doctorId) return res.status(400).json({ message: 'doctorId is required' });

  let appointment;
  try {
    appointment = await loadHospitalAppointment(req, actor);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  if (appointment.requestedDoctor) {
    return res
      .status(400)
      .json({ message: 'This request was made for a specific doctor and cannot be reassigned' });
  }
  if (appointment.status !== 'pending') {
    return res.status(400).json({ message: `Cannot assign a doctor from status ${appointment.status}` });
  }

  const doctorProfile = await DoctorProfile.findOne({ user: doctorId, hospital: actor.hospitalId });
  if (!doctorProfile) {
    return res.status(404).json({ message: 'Doctor not found in this hospital' });
  }

  appointment.doctor = doctorId;
  appointment.status = 'assigned';
  await appointment.save();

  const [doctorUser, patientUser] = await Promise.all([
    User.findById(doctorId).select('name'),
    User.findById(appointment.patient).select('name'),
  ]);
  await logActivity(req, actor, {
    action: 'assign_doctor',
    description: `Assigned ${doctorUser?.name || 'a doctor'} to ${patientUser?.name || 'a patient'}'s appointment request`,
    targetType: 'appointment',
    targetId: appointment._id,
  });

  await notifyUser(appointment.patient, {
    actor: req.user.id, type: 'doctor_assigned', category: 'appointment',
    title: 'Doctor assigned to your request',
    message: `${doctorUser?.name || 'A doctor'} was assigned to your ${appointment.date} appointment. The hospital will confirm it shortly.`,
    details: appointmentDetails(appointment, { doctorName: doctorUser?.name, patientName: patientUser?.name }),
    entityType: 'appointment', entityId: appointment._id, actionUrl: '/patient/appointments',
  });

  await respondWithAppointment(res, appointment._id);
});

export const acceptAppointment = asyncHandler(async (req, res) => {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, 'accept_appointment')) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  let appointment;
  try {
    appointment = await loadHospitalAppointment(req, actor);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  if (!['pending', 'assigned'].includes(appointment.status)) {
    return res.status(400).json({ message: `Cannot accept from status ${appointment.status}` });
  }
  if (!appointment.doctor) {
    return res.status(400).json({ message: 'Assign a doctor before accepting this request' });
  }

  appointment.status = 'confirmed';
  await appointment.save();

  const [doctorUser, patientUser] = await Promise.all([
    User.findById(appointment.doctor).select('name'),
    User.findById(appointment.patient).select('name'),
  ]);
  await logActivity(req, actor, {
    action: 'accept_appointment',
    description: `Accepted ${patientUser?.name || 'a patient'}'s appointment with ${doctorUser?.name || 'a doctor (TBD)'}`,
    targetType: 'appointment',
    targetId: appointment._id,
  });

  const details = appointmentDetails(appointment, { doctorName: doctorUser?.name, patientName: patientUser?.name });
  await Promise.all([
    notifyUser(appointment.patient, {
      actor: req.user.id, type: 'appointment_confirmed', category: 'appointment', priority: 'high',
      title: 'Appointment confirmed',
      message: `Your appointment with ${doctorUser?.name || 'your doctor'} is confirmed for ${appointment.date} at ${appointment.timeSlot}.`,
      details, entityType: 'appointment', entityId: appointment._id, actionUrl: '/patient/appointments',
    }),
    notifyUser(appointment.doctor, {
      actor: req.user.id, type: 'appointment_confirmed', category: 'appointment', priority: 'high',
      title: 'New confirmed appointment',
      message: `${patientUser?.name || 'A patient'} is scheduled for ${appointment.date} at ${appointment.timeSlot}.`,
      details, entityType: 'appointment', entityId: appointment._id, actionUrl: '/doctor/appointments',
    }),
  ]);

  await respondWithAppointment(res, appointment._id);
});

async function guardedTransition(req, res, permission, nextStatus, action) {
  const actor = await resolveHospitalActor(req);
  if (!actor || !can(actor, permission)) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  let appointment;
  try {
    appointment = await loadHospitalAppointment(req, actor);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  if (!['pending', 'assigned'].includes(appointment.status)) {
    return res.status(400).json({ message: `Cannot transition from status ${appointment.status}` });
  }

  appointment.status = nextStatus;
  await appointment.save();

  const patientUser = await User.findById(appointment.patient).select('name');
  await logActivity(req, actor, {
    action,
    description: `${nextStatus === 'rejected' ? 'Rejected' : 'Blocked'} ${patientUser?.name || 'a patient'}'s appointment request`,
    targetType: 'appointment',
    targetId: appointment._id,
  });

  await notifyUser(appointment.patient, {
    actor: req.user.id,
    type: `appointment_${nextStatus}`, category: 'appointment', priority: 'high',
    title: nextStatus === 'rejected' ? 'Appointment request declined' : 'Appointment request blocked',
    message: `Your appointment request for ${appointment.date} at ${appointment.timeSlot} was ${nextStatus}. Contact the hospital if you need help.`,
    details: appointmentDetails(appointment, { patientName: patientUser?.name }),
    entityType: 'appointment', entityId: appointment._id, actionUrl: '/patient/appointments',
  });

  await respondWithAppointment(res, appointment._id);
}

export const rejectAppointment = asyncHandler((req, res) =>
  guardedTransition(req, res, 'reject_appointment', 'rejected', 'reject_appointment')
);
export const blockAppointment = asyncHandler((req, res) =>
  guardedTransition(req, res, 'block_appointment', 'blocked', 'block_appointment')
);
