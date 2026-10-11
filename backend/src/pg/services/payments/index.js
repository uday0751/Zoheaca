import { razorpayProvider } from './providers/razorpayProvider.js';

const PROVIDERS = { razorpay: razorpayProvider };

// Provider selection through configuration alone — Razorpay is the only
// implementation today, but business logic (order creation, verification,
// refunds, reconciliation) never references it by name directly, so a
// second provider drops in the same way Phase 9 added Twilio alongside Meta.
export function getProvider(name) {
  const key = name || process.env.PAYMENT_PROVIDER || 'razorpay';
  const provider = PROVIDERS[key];
  if (!provider) throw new Error(`Unknown payment provider "${key}"`);
  return provider;
}
