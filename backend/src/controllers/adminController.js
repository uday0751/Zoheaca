import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import PatientProfile from '../models/PatientProfile.js';
import HospitalProfile from '../models/HospitalProfile.js';
import StaffProfile from '../models/StaffProfile.js';
import Appointment from '../models/Appointment.js';
import ActivityLog from '../models/ActivityLog.js';
import SecurityEvent from '../models/SecurityEvent.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notifyUser } from '../utils/notifications.js';

const SAFE_USER_FIELDS = '-passwordHash';
const ACCESS_RESTRICTIONS = ['appointment_booking', 'appointment_management', 'profile_management', 'user_management', 'billing'];

function escapeRegex(value = '') {
  return value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pagination(query, defaultLimit = 20) {
  const parsedLimit = Number.parseInt(query.limit, 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(100, Math.max(1, parsedLimit)) : defaultLimit;
  const parsedPage = Number.parseInt(query.page, 10);
  return { limit, requestedPage: Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1 };
}

async function audit(req, action, targetType, targetId, description, metadata = {}) {
  await AdminAuditLog.create({ admin: req.user.id, action, targetType, targetId, description, metadata });
}

export const getOverview = asyncHandler(async (req, res) => {
  const since30 = new Date(Date.now() - 30 * 86400000);
  const [users, activeUsers, blockedUsers, appointments, facilities, openRisks, highRisks, newUsers, recentSecurity, recentAudit] = await Promise.all([
    User.countDocuments(), User.countDocuments({ accountStatus: 'active' }), User.countDocuments({ accountStatus: 'blocked' }),
    Appointment.countDocuments(), HospitalProfile.countDocuments(), SecurityEvent.countDocuments({ status: { $in: ['open', 'investigating'] } }),
    SecurityEvent.countDocuments({ status: { $in: ['open', 'investigating'] }, severity: { $in: ['high', 'critical'] } }),
    User.countDocuments({ createdAt: { $gte: since30 } }),
    SecurityEvent.find().populate('user', 'name email role accountStatus').sort({ createdAt: -1 }).limit(6),
    AdminAuditLog.find().populate('admin', 'name email').sort({ createdAt: -1 }).limit(8),
  ]);
  const roleCounts = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
  const appointmentCounts = await Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  res.json({ metrics: { users, activeUsers, blockedUsers, appointments, facilities, openRisks, highRisks, newUsers }, roleCounts, appointmentCounts, recentSecurity, recentAudit });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { limit, requestedPage } = pagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.status) filter.accountStatus = req.query.status;
  if (req.query.risk) filter.riskLevel = req.query.risk;
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { 'location.city': regex }, { 'location.country': regex }];
  }
  const total = await User.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const users = await User.find(filter).select(SAFE_USER_FIELDS).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  res.json({ users, total, page, limit, totalPages });
});

export const getUserDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(SAFE_USER_FIELDS);
  if (!user) return res.status(404).json({ message: 'User not found' });
  let profile = null;
  if (user.role === 'patient') profile = await PatientProfile.findOne({ user: user._id });
  if (user.role === 'doctor') profile = await DoctorProfile.findOne({ user: user._id }).populate('hospital', 'name email');
  if (user.role === 'hospital') profile = await HospitalProfile.findOne({ user: user._id });
  if (user.role === 'staff') profile = await StaffProfile.findOne({ user: user._id }).populate('hospital', 'name email');
  const appointmentFilter = user.role === 'patient' ? { patient: user._id } : user.role === 'doctor' ? { doctor: user._id } : user.role === 'hospital' ? { hospital: user._id } : null;
  const [appointmentStats, appointments, securityEvents] = await Promise.all([
    appointmentFilter ? Appointment.aggregate([{ $match: appointmentFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]) : [],
    appointmentFilter ? Appointment.find(appointmentFilter).populate('patient doctor', 'name email').sort({ createdAt: -1 }).limit(10) : [],
    SecurityEvent.find({ user: user._id }).sort({ createdAt: -1 }).limit(20),
  ]);
  res.json({ user, profile, appointmentStats, appointments, securityEvents });
});

export const updateUserAccess = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user.id)) return res.status(400).json({ message: 'You cannot moderate your own admin account' });
  const { accountStatus, accessRestrictions, reason } = req.body;
  if (!['active', 'restricted', 'blocked'].includes(accountStatus)) return res.status(400).json({ message: 'Invalid account status' });
  const restrictions = Array.isArray(accessRestrictions) ? accessRestrictions.filter((item) => ACCESS_RESTRICTIONS.includes(item)) : [];
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be moderated from this workspace' });
  user.accountStatus = accountStatus;
  user.accessRestrictions = accountStatus === 'active' ? [] : restrictions;
  user.moderationReason = reason || '';
  await user.save();
  await Promise.all([
    audit(req, 'update_user_access', 'user', user._id, `Changed ${user.email} to ${accountStatus}`, { restrictions, reason }),
    notifyUser(user._id, { actor: req.user.id, type: 'account_access_changed', category: 'account', priority: 'urgent', title: `Account ${accountStatus}`, message: reason || `Your account access is now ${accountStatus}.`, details: { accountStatus, restrictions, reason }, entityType: 'user', entityId: user._id, actionUrl: '/notifications' }),
  ]);
  res.json({ user: user.toObject({ transform: (_doc, ret) => { delete ret.passwordHash; return ret; } }) });
});

export const createHospital = asyncHandler(async (req, res) => {
  const { name, email, password, phone, profileType, address, departments, bedCapacity, city, state, country, region } = req.body;
  if (!name || !email || !password || !profileType || !address) return res.status(400).json({ message: 'name, email, password, profileType, and address are required' });
  if (!['hospital', 'clinic'].includes(profileType)) return res.status(400).json({ message: 'profileType must be hospital or clinic' });
  if (await User.exists({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, phone, role: 'hospital', location: { city, state, country, region } });
  const hospital = await HospitalProfile.create({ user: user._id, profileType, name, address, departments: Array.isArray(departments) ? departments : [], bedCapacity: Number(bedCapacity) || 0, verified: true });
  await Promise.all([
    audit(req, 'create_hospital', 'hospital', hospital._id, `Created ${profileType} profile for ${name}`, { email, city, country }),
    notifyUser(user._id, { actor: req.user.id, type: 'hospital_created_by_admin', category: 'account', priority: 'high', title: 'Facility account created', message: 'An administrator created and verified your facility profile.', details: { profileType, address, city, country }, entityType: 'hospital', entityId: hospital._id, actionUrl: '/hospital' }),
  ]);
  res.status(201).json({ hospital: { ...hospital.toObject(), user: { _id: user._id, name, email, phone, accountStatus: user.accountStatus, location: user.location } } });
});

export const listHospitals = asyncHandler(async (req, res) => {
  const { limit, requestedPage } = pagination(req.query, 12);
  const userFilter = { role: 'hospital' };
  if (req.query.status) userFilter.accountStatus = req.query.status;
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    userFilter.$or = [{ name: regex }, { email: regex }, { 'location.city': regex }, { 'location.country': regex }];
  }
  const hospitalUsers = await User.find(userFilter).select('_id');
  const filter = { user: { $in: hospitalUsers.map((user) => user._id) } };
  const total = await HospitalProfile.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const hospitals = await HospitalProfile.find(filter).populate('user', 'name email phone accountStatus riskScore riskLevel location lastLoginAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  const enriched = await Promise.all(hospitals.map(async (hospital) => ({ ...hospital.toObject(), doctorCount: await DoctorProfile.countDocuments({ hospital: hospital.user._id }), staffCount: await StaffProfile.countDocuments({ hospital: hospital.user._id }), appointmentCount: await Appointment.countDocuments({ hospital: hospital.user._id }) })));
  res.json({ hospitals: enriched, total, page, limit, totalPages });
});

export const listSecurityEvents = asyncHandler(async (req, res) => {
  const { limit, requestedPage } = pagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.severity) filter.severity = req.query.severity;
  if (req.query.type) filter.type = req.query.type;
  const total = await SecurityEvent.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const events = await SecurityEvent.find(filter).populate('user', 'name email role accountStatus riskScore riskLevel location').populate('reviewedBy', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  res.json({ events, total, page, limit, totalPages });
});

export const reviewSecurityEvent = asyncHandler(async (req, res) => {
  const { status, resolutionNote } = req.body;
  if (!['investigating', 'resolved', 'dismissed'].includes(status)) return res.status(400).json({ message: 'Invalid review status' });
  const event = await SecurityEvent.findByIdAndUpdate(req.params.id, { status, resolutionNote: resolutionNote || '', reviewedBy: req.user.id, reviewedAt: new Date() }, { new: true }).populate('user', 'name email role accountStatus');
  if (!event) return res.status(404).json({ message: 'Security event not found' });
  await audit(req, 'review_security_event', 'security_event', event._id, `Marked ${event.title} as ${status}`, { resolutionNote });
  res.json({ event });
});

export const runRiskDetection = asyncHandler(async (req, res) => {
  const users = await User.find({ role: { $ne: 'admin' } });
  let detected = 0;
  for (const user of users) {
    const signals = [];
    if (!user.phone) signals.push('Missing phone number');
    if (!user.location?.country || !user.location?.city) signals.push('Incomplete location metadata');
    if (/demo|test|fake/i.test(user.email)) signals.push('Synthetic or disposable-looking email pattern');
    const recentAppointments = user.role === 'patient' ? await Appointment.countDocuments({ patient: user._id, createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } }) : 0;
    if (recentAppointments > 8) signals.push(`${recentAppointments} appointments created within seven days`);
    const blockedRequests = user.role === 'patient' ? await Appointment.countDocuments({ patient: user._id, status: { $in: ['blocked', 'rejected'] } }) : 0;
    if (blockedRequests > 2) signals.push(`${blockedRequests} blocked or rejected requests`);
    const score = Math.min(100, signals.length * 22 + (recentAppointments > 8 ? 20 : 0) + (blockedRequests > 2 ? 18 : 0));
    const riskLevel = score >= 80 ? 'critical' : score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low';
    user.riskScore = score;
    user.riskLevel = riskLevel;
    await user.save();
    if (score >= 30) {
      const type = recentAppointments > 8 ? 'spam' : blockedRequests > 2 ? 'misbehavior' : 'fake_profile';
      const existing = await SecurityEvent.findOne({ user: user._id, type, status: { $in: ['open', 'investigating'] } });
      if (!existing) {
        await SecurityEvent.create({ user: user._id, type, severity: riskLevel === 'critical' ? 'critical' : riskLevel === 'high' ? 'high' : 'medium', score, title: type === 'spam' ? 'Possible appointment spam' : type === 'misbehavior' ? 'Repeated rejected activity' : 'Profile authenticity review', description: `Automated monitoring identified ${signals.length} risk signal(s).`, signals, evidence: { recentAppointments, blockedRequests } });
        detected += 1;
      }
    }
  }
  await audit(req, 'run_risk_detection', 'platform', null, `Automated scan completed; ${detected} new events created`, { usersScanned: users.length });
  res.json({ usersScanned: users.length, eventsCreated: detected });
});

export const getGrowthAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(30, Number.parseInt(req.query.days, 10) || 90));
  const start = new Date(); start.setDate(start.getDate() - days); start.setHours(0, 0, 0, 0);
  const growth = await User.aggregate([
    { $match: { createdAt: { $gte: start } } },
    { $group: { _id: { date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, role: '$role' }, count: { $sum: 1 } } },
    { $sort: { '_id.date': 1 } },
  ]);
  const activeByRole = await User.aggregate([{ $match: { accountStatus: 'active' } }, { $group: { _id: '$role', count: { $sum: 1 } } }]);
  res.json({ days, growth, activeByRole });
});

export const getLocationAnalytics = asyncHandler(async (req, res) => {
  const locations = await User.aggregate([
    { $match: { 'location.country': { $nin: ['', null] } } },
    { $group: { _id: { country: '$location.country', region: '$location.region', state: '$location.state', city: '$location.city', role: '$role' }, count: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ['$accountStatus', 'active'] }, 1, 0] } } } },
    { $sort: { count: -1 } },
  ]);
  res.json({ locations });
});

export const listAdminAuditLogs = asyncHandler(async (req, res) => {
  const { limit, requestedPage } = pagination(req.query);
  const total = await AdminAuditLog.countDocuments();
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const logs = await AdminAuditLog.find().populate('admin', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  res.json({ logs, total, page, limit, totalPages });
});

export const listUnverifiedDoctors = asyncHandler(async (_req, res) => {
  const doctors = await DoctorProfile.find({ verified: false }).populate('user', 'name email phone accountStatus riskScore');
  res.json({ doctors });
});

export const verifyDoctor = asyncHandler(async (req, res) => {
  const doctor = await DoctorProfile.findByIdAndUpdate(req.params.id, { verified: true }, { new: true }).populate('user', 'name email phone');
  if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });
  await Promise.all([
    notifyUser(doctor.user._id, { actor: req.user.id, type: 'doctor_verified', category: 'account', priority: 'high', title: 'Doctor profile verified', message: 'Your doctor profile has been verified and is now visible to patients.', details: { specialty: doctor.specialty, clinicName: doctor.clinicName }, entityType: 'doctor', entityId: doctor._id, actionUrl: '/doctor/profile' }),
    audit(req, 'verify_doctor', 'doctor', doctor._id, `Verified ${doctor.user.email}`),
  ]);
  res.json({ doctor });
});

export const listAllAppointments = asyncHandler(async (req, res) => {
  const { limit, requestedPage } = pagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const total = await Appointment.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const appointments = await Appointment.find(filter).populate('patient hospital doctor', 'name email accountStatus').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  res.json({ appointments, total, page, limit, totalPages });
});
