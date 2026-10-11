import crypto from 'crypto';

export const OTP_TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES || 5);
export const OTP_MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS || 5);

export function generateOtp() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

export function hashOtp(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export function hashResetToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

// No real email/SMS/WhatsApp provider exists yet (that's Phase 7/9) — this
// is the delivery seam future phases plug into. For now it just logs, and
// the code/token is echoed back in the API response outside production so
// the flow is testable end-to-end without a provider.
export function deliverOtp(destination, channel, code) {
  console.log(`[DEV OTP] channel=${channel} destination=${destination} code=${code}`);
}

export function deliverResetLink(destination, rawToken) {
  console.log(`[DEV PASSWORD RESET] destination=${destination} token=${rawToken}`);
}
