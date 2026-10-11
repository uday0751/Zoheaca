import { prisma } from '../../config/prisma.js';
import { verifyAccessToken } from '../utils/tokens.js';

// Same shape and behavior as backend/src/middleware/auth.js (Mongo) — role,
// accountStatus, and accessRestrictions are re-read from the database on
// every request rather than trusted from the JWT payload.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentication required' });

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, role: true, accountStatus: true, accessRestrictions: true },
  });
  if (!user) return res.status(401).json({ message: 'User not found' });
  if (user.accountStatus === 'blocked') {
    return res.status(403).json({ code: 'ACCOUNT_BLOCKED', message: 'This account has been blocked by an administrator' });
  }

  req.user = user;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'Forbidden' });
    next();
  };
}

export function requireFeature(feature) {
  return (req, res, next) => {
    if (req.user.role === 'admin') return next();
    if (req.user.accessRestrictions.includes(feature)) {
      return res.status(403).json({ code: 'FEATURE_RESTRICTED', message: 'This action is restricted on your account' });
    }
    next();
  };
}

// Same feature-restriction check as requireFeature, but the restriction
// key to check varies by the caller's role (e.g. a patient uploading a
// document is gated by 'medical_records', a doctor by
// 'appointment_management' — different actions, same endpoint).
export function requireFeatureByRole(featureByRole) {
  return (req, res, next) => {
    if (req.user.role === 'admin') return next();
    const feature = featureByRole[req.user.role];
    if (feature && req.user.accessRestrictions.includes(feature)) {
      return res.status(403).json({ code: 'FEATURE_RESTRICTED', message: 'This action is restricted on your account' });
    }
    next();
  };
}
