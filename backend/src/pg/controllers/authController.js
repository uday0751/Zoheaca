import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  signAccessToken,
  issueRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  findRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokensForUser,
  REFRESH_COOKIE_NAME,
} from '../utils/tokens.js';
import {
  generateOtp,
  hashOtp,
  generateResetToken,
  hashResetToken,
  deliverOtp,
  deliverResetLink,
  OTP_TTL_MINUTES,
  OTP_MAX_ATTEMPTS,
} from '../utils/otp.js';
import { notifyUser, notifyAdmins } from '../services/notifications/index.js';

const isDev = process.env.NODE_ENV !== 'production';
// Matches the Mongo backend's shape (the whole User document minus
// passwordHash) — the frontend's existing pages/components were built
// against that shape, and this cutover must not require touching them.
const safeUser = (u) => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role,
  accountStatus: u.accountStatus, accessRestrictions: u.accessRestrictions, moderationReason: u.moderationReason,
  riskScore: u.riskScore, riskLevel: u.riskLevel,
  locationCity: u.locationCity, locationState: u.locationState, locationCountry: u.locationCountry, locationRegion: u.locationRegion,
  lastLoginAt: u.lastLoginAt, loginCount: u.loginCount, createdAt: u.createdAt,
});
const MIN_PASSWORD_LENGTH = 8;
const isPasswordTooWeak = (password) => typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH;

async function issueSession(res, user, req) {
  const accessToken = signAccessToken(user);
  const { raw, expiresAt } = await issueRefreshToken(user.id, { userAgent: req.headers['user-agent'], ip: req.ip });
  setRefreshCookie(res, raw, expiresAt);
  return { accessToken, refreshToken: raw };
}

const isMobileClient = (req) => req.get('x-client') === 'mobile';


// Public self-registration is allowed for patient, doctor, or hospital.
// Admin and staff roles cannot self-register (must be provisioned by authorized admins/hospitals).
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'name, email, password, and role are required' });
  }
  if (!['patient', 'hospital', 'doctor'].includes(role)) {
    console.info('AUTH_REGISTER_FAILED invalid role attempt:', role);
    return res.status(400).json({ message: 'role must be patient, doctor, or hospital' });
  }
  if (isPasswordTooWeak(password)) {
    return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }
  let existing;
  try {
    existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  } catch (dbErr) {
    console.error('AUTH_DB_ERROR register lookup failed:', dbErr.message);
    throw dbErr;
  }
  if (existing) {
    console.info('AUTH_REGISTER_FAILED email already registered:', email.toLowerCase());
    return res.status(409).json({ message: 'Email already registered' });
  }

  let orgInput = null;
  let doctorInput = null;
  let patientInput = null;

  if (role === 'patient') {
    const { dob } = req.body;
    patientInput = {
      dob: dob && !isNaN(new Date(dob).getTime()) ? new Date(dob) : null,
    };
  } else if (role === 'doctor') {
    const { specialty, licenseNumber, experienceYears, bio } = req.body;
    if (!specialty) {
      return res.status(400).json({ message: 'Specialization is required for doctor registration' });
    }
    doctorInput = {
      specialty: specialty.trim(),
      licenseNumber: licenseNumber ? String(licenseNumber).trim() : null,
      experienceYears: experienceYears ? Math.max(0, parseInt(experienceYears, 10) || 0) : 0,
      bio: bio ? String(bio).trim() : '',
    };
  } else if (role === 'hospital') {
    const { profileType, facilityName, address, city, state, registrationNumber } = req.body;
    if (!['hospital', 'clinic'].includes(profileType) || !facilityName || !address) {
      return res.status(400).json({ message: 'profileType (hospital or clinic), facilityName, and address are required' });
    }
    orgInput = {
      profileType,
      facilityName: String(facilityName).trim(),
      address: String(address).trim(),
      city: city ? String(city).trim() : null,
      state: state ? String(state).trim() : null,
      registrationNumber: registrationNumber ? String(registrationNumber).trim() : null,
    };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      phone: phone ? String(phone).trim() : null,
      role,
      locationCity: orgInput?.city || null,
      locationState: orgInput?.state || null,
    },
  });

  if (role === 'patient') {
    await prisma.patientProfile.create({
      data: {
        userId: user.id,
        dob: patientInput.dob,
      },
    });
  } else if (role === 'doctor') {
    await prisma.doctorProfile.create({
      data: {
        userId: user.id,
        specialty: doctorInput.specialty,
        licenseNumber: doctorInput.licenseNumber,
        experienceYears: doctorInput.experienceYears,
        bio: doctorInput.bio,
        verified: false, // Strictly unverified until reviewed in admin verifications queue
      },
    });
  } else if (role === 'hospital') {
    await prisma.organization.create({
      data: {
        ownerId: user.id,
        type: orgInput.profileType,
        name: orgInput.facilityName,
        address: orgInput.address,
        city: orgInput.city,
        state: orgInput.state,
        registrationNumber: orgInput.registrationNumber,
        verified: false,
      },
    });
  }

  const { accessToken, refreshToken } = await issueSession(res, user, req);
  console.info('AUTH_REGISTER_SUCCESS userId:', user.id, 'role:', user.role);
  res.status(201).json({
    accessToken,
    ...(isMobileClient(req) ? { refreshToken } : {}),
    user: safeUser(user),
  });

  // Response already sent — a notification failure here must never
  // surface as a second response or an unhandled rejection.
  try {
    const welcomeMsg = role === 'patient'
      ? 'Your patient account is ready. Find a doctor and book your first appointment.'
      : role === 'doctor'
      ? 'Your doctor account has been created. Our clinical administration team will review and verify your credentials.'
      : 'Your facility account is ready. Add doctors and staff to begin managing appointments.';

    const actionUrl = role === 'patient' ? '/patient' : role === 'doctor' ? '/doctor' : '/hospital';

    await notifyUser(user.id, {
      actor: user.id, type: 'welcome', category: 'account',
      title: `Welcome to Zoheaca, ${user.name}`,
      message: welcomeMsg,
      details: { role: user.role, email: user.email },
      entityType: 'user', entityId: user.id,
      actionUrl,
    });

    if (role === 'hospital') {
      await notifyAdmins({
        actor: user.id, type: 'hospital_registered', category: 'account', priority: 'high',
        title: 'New facility registered',
        message: `${orgInput.facilityName} registered as a ${orgInput.profileType}.`,
        details: { facilityName: orgInput.facilityName, profileType: orgInput.profileType, address: orgInput.address, email: user.email },
        entityType: 'user', entityId: user.id, actionUrl: '/admin',
      });
    } else if (role === 'doctor') {
      await notifyAdmins({
        actor: user.id, type: 'doctor_registered', category: 'account', priority: 'high',
        title: 'New doctor registered',
        message: `Dr. ${user.name} (${doctorInput.specialty}) registered and requires license verification.`,
        details: { doctorName: user.name, specialty: doctorInput.specialty, licenseNumber: doctorInput.licenseNumber, email: user.email },
        entityType: 'user', entityId: user.id, actionUrl: '/admin/verifications',
      });
    }
  } catch (err) {
    console.error('Post-registration notification failed:', err);
  }
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'email and password are required' });

  let user;
  try {
    user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  } catch (dbErr) {
    // Surfaces as AUTH_DB_ERROR in Railway logs — never leaks the connection string.
    console.error('AUTH_DB_ERROR login lookup failed:', dbErr.message);
    throw dbErr; // re-throw so asyncHandler / errorHandler handles the 500
  }

  if (!user) {
    console.info('AUTH_INVALID_CREDENTIALS email not found:', email.toLowerCase());
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    console.info('AUTH_INVALID_CREDENTIALS password mismatch for userId:', user.id);
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  if (user.accountStatus === 'blocked') {
    console.info('AUTH_ACCOUNT_BLOCKED userId:', user.id);
    return res.status(403).json({ message: 'This account has been blocked by an administrator' });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), loginCount: { increment: 1 } },
  });

  const { accessToken, refreshToken } = await issueSession(res, user, req);
  console.info('AUTH_LOGIN_SUCCESS userId:', user.id, 'role:', user.role);
  res.json({
    accessToken,
    ...(isMobileClient(req) ? { refreshToken } : {}),
    user: safeUser(user),
  });
});

// Rotates the refresh token on every use. Reuse of a token already
// rotated/revoked is treated as a compromise signal and revokes every
// session for that user — a legitimate client only ever presents the
// most recently issued token.
export const refresh = asyncHandler(async (req, res) => {
  const isMobile = isMobileClient(req);
  const raw = req.cookies?.[REFRESH_COOKIE_NAME] || (isMobile ? req.body?.refreshToken : null);
  if (!raw) {
    // This fires in production when the zoheaca_pg_rt cookie is not sent.
    // Common causes: sameSite misconfiguration, browser blocking third-party
    // cookies, or the cookie path not matching the request path.
    console.info('AUTH_REFRESH_FAILED no refresh cookie present; ip:', req.ip);
    return res.status(401).json({ message: 'No refresh token' });
  }

  const record = await findRefreshToken(raw);
  if (!record) {
    console.info('AUTH_REFRESH_FAILED token not found in DB; ip:', req.ip);
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
  if (record.revokedAt) {
    await revokeAllRefreshTokensForUser(record.userId);
    // A rotated-away token being presented again means whoever holds it
    // isn't the legitimate client (which only ever has the latest one) —
    // surface that on the admin Security dashboard, not just silently in
    // a log line.
    console.warn('AUTH_REFRESH_FAILED token reuse detected; userId:', record.userId, 'ip:', req.ip);
    await prisma.securityEvent.create({
      data: {
        userId: record.userId, type: 'access_violation', severity: 'high', score: 80,
        title: 'Refresh token reuse detected', signals: ['Reused a rotated/revoked refresh token'],
        description: 'A previously rotated refresh token was presented again — all sessions for this account were revoked as a precaution.',
        evidence: { refreshTokenId: record.id, ip: req.ip, userAgent: req.headers['user-agent'] || null },
      },
    }).catch((err) => console.error('Failed to log refresh-token reuse SecurityEvent:', err));
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Session revoked — please log in again' });
  }
  if (record.expiresAt < new Date()) {
    console.info('AUTH_REFRESH_FAILED token expired; userId:', record.userId);
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Refresh token expired' });
  }

  const user = await prisma.user.findUnique({ where: { id: record.userId } });
  if (!user || user.accountStatus === 'blocked') {
    console.info('AUTH_REFRESH_FAILED account unavailable; userId:', record.userId);
    clearRefreshCookie(res);
    return res.status(401).json({ message: 'Account unavailable' });
  }

  await revokeRefreshToken(record.id);
  const { accessToken, refreshToken } = await issueSession(res, user, req);
  console.info('AUTH_REFRESH_SUCCESS userId:', user.id, 'role:', user.role);
  res.json({
    accessToken,
    ...(isMobile ? { refreshToken } : {}),
    user: safeUser(user),
  });
});

export const logout = asyncHandler(async (req, res) => {
  const isMobile = isMobileClient(req);
  const raw = req.cookies?.[REFRESH_COOKIE_NAME] || (isMobile ? req.body?.refreshToken : null);
  if (raw) {
    const record = await findRefreshToken(raw);
    if (record && record.userId === req.user.id && !record.revokedAt) {
      await revokeRefreshToken(record.id);
    }
  }
  clearRefreshCookie(res);
  res.json({ message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: safeUser(user) });
});

// Mirrors the Mongo backend's updateMe: a small, generic self-service
// edit for the two fields every role shares (name/phone). Role-specific
// profile fields (specialty, address, etc.) go through their own
// dedicated endpoints (doctor/profile/me, patients/me, ...), unchanged.
export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const data = {};
  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) return res.status(400).json({ message: 'name cannot be empty' });
    data.name = name.trim();
  }
  if (phone !== undefined) data.phone = phone;

  const user = await prisma.user.update({ where: { id: req.user.id }, data });
  res.json({ user: safeUser(user) });
});

const OTP_CHANNELS = ['email', 'sms', 'whatsapp'];
const OTP_PURPOSES = ['login', 'register', 'reset_password', 'verify_phone', 'verify_email'];

export const otpRequest = asyncHandler(async (req, res) => {
  const { destination, channel = 'email', purpose = 'login' } = req.body;
  if (!destination) return res.status(400).json({ message: 'destination is required' });
  if (!OTP_CHANNELS.includes(channel)) return res.status(400).json({ message: `channel must be one of: ${OTP_CHANNELS.join(', ')}` });
  if (!OTP_PURPOSES.includes(purpose)) return res.status(400).json({ message: `purpose must be one of: ${OTP_PURPOSES.join(', ')}` });

  const user = await prisma.user.findFirst({ where: { OR: [{ email: destination.toLowerCase() }, { phone: destination }] } });
  const code = generateOtp();
  await prisma.otpCode.create({
    data: {
      userId: user?.id || null, destination, channel, purpose,
      codeHash: hashOtp(code), expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60000),
    },
  });
  deliverOtp(destination, channel, code);

  res.json({ message: 'OTP sent', expiresInSeconds: OTP_TTL_MINUTES * 60, ...(isDev ? { devCode: code } : {}) });
});

export const otpVerify = asyncHandler(async (req, res) => {
  const { destination, code, purpose = 'login' } = req.body;
  if (!destination || !code) return res.status(400).json({ message: 'destination and code are required' });

  const otp = await prisma.otpCode.findFirst({
    where: { destination, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!otp) return res.status(400).json({ message: 'OTP not found or expired' });
  if (otp.attemptCount >= OTP_MAX_ATTEMPTS) {
    return res.status(429).json({ message: 'Too many attempts — request a new code' });
  }
  if (otp.codeHash !== hashOtp(code)) {
    await prisma.otpCode.update({ where: { id: otp.id }, data: { attemptCount: { increment: 1 } } });
    return res.status(400).json({ message: 'Invalid code' });
  }

  await prisma.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });

  const user = await prisma.user.findFirst({ where: { OR: [{ email: destination.toLowerCase() }, { phone: destination }] } });

  if (purpose === 'login') {
    if (!user) return res.status(404).json({ message: 'No account found for this destination' });
    if (user.accountStatus === 'blocked') return res.status(403).json({ message: 'This account has been blocked by an administrator' });
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date(), loginCount: { increment: 1 } } });
    const { accessToken, refreshToken } = await issueSession(res, user, req);
    return res.json({
      accessToken,
      ...(isMobileClient(req) ? { refreshToken } : {}),
      user: safeUser(user),
    });
  }

  if (purpose === 'verify_email' || purpose === 'verify_phone') {
    if (!user) return res.status(404).json({ message: 'No account found for this destination' });
    await prisma.user.update({
      where: { id: user.id },
      data: purpose === 'verify_email' ? { emailVerifiedAt: new Date() } : { phoneVerifiedAt: new Date() },
    });
    return res.json({ verified: true });
  }

  if (purpose === 'reset_password') {
    if (!user) return res.status(404).json({ message: 'No account found for this destination' });
    const rawToken = generateResetToken();
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashResetToken(rawToken), expiresAt: new Date(Date.now() + 15 * 60000) },
    });
    return res.json({ verified: true, resetToken: rawToken });
  }

  res.json({ verified: true });
});

export const passwordForgot = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'email is required' });

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  // Always the same response shape whether or not the account exists —
  // prevents email enumeration via this endpoint. Critically that means
  // the same set of JSON keys too, not just the same message: a devToken
  // key that's only ever present for real accounts would itself leak
  // existence in non-production environments, even with an identical
  // message string.
  const generic = { message: 'If that email is registered, a reset link has been sent.' };
  if (!user) return res.json(isDev ? { ...generic, devToken: null } : generic);

  const rawToken = generateResetToken();
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash: hashResetToken(rawToken), expiresAt: new Date(Date.now() + 60 * 60000) },
  });
  deliverResetLink(email, rawToken);
  res.json({ ...generic, ...(isDev ? { devToken: rawToken } : {}) });
});

export const passwordReset = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) return res.status(400).json({ message: 'token and newPassword are required' });
  if (isPasswordTooWeak(newPassword)) {
    return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }

  const record = await prisma.passwordResetToken.findFirst({
    where: { tokenHash: hashResetToken(token), usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!record) return res.status(400).json({ message: 'Invalid or expired token' });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  // Resetting the password invalidates every existing session — the whole
  // point of a reset is that anyone who had a live session before it
  // (including an attacker) is logged out too.
  await revokeAllRefreshTokensForUser(record.userId);

  res.json({ message: 'Password updated. Please log in again.' });
});
