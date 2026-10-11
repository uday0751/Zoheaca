import rateLimit from 'express-rate-limit';

// In-memory store — fine for a single dev instance. A multi-instance
// production deployment would need a shared store (e.g. Redis) so limits
// are enforced across all instances; out of scope for this phase.
const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { message } });

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { keyGeneratorIpFallback: false },
  keyGenerator: (req) => `${req.ip || '127.0.0.1'}_${(req.body?.email || '').toLowerCase()}`,
  message: { message: 'Too many login attempts. Try again in a few minutes.' },
});
export const registerLimiter = make(60 * 60 * 1000, 20, 'Too many registration attempts. Try again later.');
// Separate budgets: requesting a code is the spam/cost vector (each one is
// a real SMS/email/WhatsApp send once a provider is wired up), so it stays
// tight; verifying tolerates a couple of mistyped-code retries on top of
// the per-code attemptCount already enforced in otpVerify itself.
export const otpRequestLimiter = make(10 * 60 * 1000, 5, 'Too many OTP requests. Try again in a few minutes.');
export const otpVerifyLimiter = make(10 * 60 * 1000, 15, 'Too many OTP verification attempts. Try again in a few minutes.');
export const refreshLimiter = make(15 * 60 * 1000, 30, 'Too many token refresh attempts. Try again shortly.');
export const passwordResetLimiter = make(60 * 60 * 1000, 10, 'Too many password reset attempts. Try again later.');
// Every send is a real (or real-attempted) WhatsApp Business API call —
// capped to blunt a compromised account or a buggy retry loop from
// blasting a contact or racking up provider costs.
export const whatsappSendLimiter = make(15 * 60 * 1000, 30, 'Too many WhatsApp messages sent. Try again in a few minutes.');
// Order creation and verification hit a real payment provider (or at
// least attempt to) — capped against runaway retries or probing.
export const paymentLimiter = make(15 * 60 * 1000, 20, 'Too many payment requests. Try again in a few minutes.');
// Each call can notify every user on the platform at once — capped
// against a compromised admin token or a runaway script turning one
// mistake into thousands of real notifications.
export const broadcastLimiter = make(60 * 60 * 1000, 10, 'Too many broadcasts sent. Try again later.');
// The public contact-form endpoint requires no auth at all — capped
// against automated spam submissions.
export const supportTicketLimiter = make(15 * 60 * 1000, 10, 'Too many support requests. Try again in a few minutes.');
