import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  try {
    const token = header.split(' ')[1];
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('role accountStatus accessRestrictions');
    if (!user) return res.status(401).json({ message: 'Account not found' });
    if (user.accountStatus === 'blocked') {
      return res.status(403).json({ message: 'This account has been blocked by an administrator', code: 'ACCOUNT_BLOCKED' });
    }
    req.user = {
      ...decoded,
      role: user.role,
      accountStatus: user.accountStatus,
      accessRestrictions: user.accessRestrictions || [],
    };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireFeature(feature) {
  return (req, res, next) => {
    if (req.user?.role === 'admin') return next();
    if (req.user?.accessRestrictions?.includes(feature)) {
      return res.status(403).json({ message: `Access to ${feature.replaceAll('_', ' ')} has been restricted by an administrator`, code: 'FEATURE_RESTRICTED' });
    }
    next();
  };
}
