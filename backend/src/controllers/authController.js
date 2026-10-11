import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import PatientProfile from '../models/PatientProfile.js';
import HospitalProfile from '../models/HospitalProfile.js';
import { signToken } from '../utils/jwt.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notifyAdmins, notifyUser } from '../utils/notifications.js';

// Doctors and staff have no independent accounts — they're created by a
// hospital/clinic (see hospitalController.js) and log in with those
// credentials. Public self-registration is patient or hospital/clinic only.
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'name, email, password, and role are required' });
  }
  if (!['patient', 'hospital'].includes(role)) {
    return res.status(400).json({ message: 'role must be patient or hospital' });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  if (role === 'hospital') {
    const { profileType, facilityName, address } = req.body;
    if (!['hospital', 'clinic'].includes(profileType) || !facilityName || !address) {
      return res
        .status(400)
        .json({ message: 'profileType (hospital or clinic), facilityName, and address are required' });
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, phone, role });

  if (role === 'patient') {
    await PatientProfile.create({ user: user._id });
  }
  if (role === 'hospital') {
    const { profileType, facilityName, address } = req.body;
    await HospitalProfile.create({ user: user._id, profileType, name: facilityName, address });
  }

  const token = signToken({ id: user._id, role: user.role });
  res.status(201).json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });

  // Response is already sent — notification failures here must never surface
  // as a second response or an unhandled rejection.
  try {
    await notifyUser(user._id, {
      actor: user._id, type: 'welcome', category: 'account',
      title: `Welcome to Zoheaca, ${user.name}`,
      message: role === 'patient'
        ? 'Your patient account is ready. Find a doctor and book your first appointment.'
        : 'Your facility account is ready. Add doctors and staff to begin managing appointments.',
      details: { role: user.role, email: user.email },
      entityType: 'user', entityId: user._id,
      actionUrl: role === 'patient' ? '/patient' : '/hospital',
    });
    if (role === 'hospital') {
      await notifyAdmins({
        actor: user._id, type: 'hospital_registered', category: 'account', priority: 'high',
        title: 'New facility registered',
        message: `${req.body.facilityName} registered as a ${req.body.profileType}.`,
        details: { facilityName: req.body.facilityName, profileType: req.body.profileType, address: req.body.address, email: user.email },
        entityType: 'user', entityId: user._id, actionUrl: '/admin',
      });
    }
  } catch (err) {
    console.error('Post-registration notification failed:', err);
  }
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  if (user.accountStatus === 'blocked') {
    return res.status(403).json({ message: 'This account has been blocked by an administrator' });
  }
  user.lastLoginAt = new Date();
  user.loginCount = (user.loginCount || 0) + 1;
  await user.save();

  const token = signToken({ id: user._id, role: user.role });
  res.json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash');
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.json({ user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const update = {};
  if (name !== undefined) update.name = name;
  if (phone !== undefined) update.phone = phone;

  const user = await User.findByIdAndUpdate(req.user.id, update, { new: true }).select('-passwordHash');
  res.json({ user });
});
