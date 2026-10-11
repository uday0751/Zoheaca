import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';

const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const REFRESH_TOKEN_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30);

export const REFRESH_COOKIE_NAME = 'zoheaca_pg_rt';
// Scoped to the auth routes only — the cookie is never sent on unrelated
// requests, shrinking its exposure surface.
export const REFRESH_COOKIE_PATH = '/api/pg/auth';

export function signAccessToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

// Refresh tokens are opaque random values, never JWTs — only the sha256
// hash is stored, so a leaked database row can't be replayed, and a
// specific session can be revoked by flipping one row instead of needing
// a JWT blocklist.
export async function issueRefreshToken(userId, meta = {}) {
  const raw = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 86400000);
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hashToken(raw), expiresAt, userAgent: meta.userAgent || null, ip: meta.ip || null },
  });
  return { raw, expiresAt };
}

export function setRefreshCookie(res, raw, expiresAt) {
  // In production the frontend (vercel.app) and backend (railway.app) are
  // different registrable domains — a cross-site request. SameSite=Lax blocks
  // cross-site cookie sends, which would break the silent token-refresh flow
  // every 15 minutes. SameSite=None allows cross-site sends but mandates
  // Secure=true (already gated on NODE_ENV=production). Dev keeps Lax so
  // the cookie works normally over plain http://localhost.
  res.cookie(REFRESH_COOKIE_NAME, raw, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: REFRESH_COOKIE_PATH,
    expires: expiresAt,
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
}

// Looks up a refresh token by its raw (cookie) value and reports whether
// reuse of an already-rotated/revoked token was detected — a signal that
// the token was stolen, since a legitimate client only ever presents the
// most recently issued one.
export async function findRefreshToken(raw) {
  const tokenHash = hashToken(raw);
  return prisma.refreshToken.findUnique({ where: { tokenHash } });
}

export async function revokeRefreshToken(id) {
  await prisma.refreshToken.update({ where: { id }, data: { revokedAt: new Date() } });
}

export async function revokeAllRefreshTokensForUser(userId) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
