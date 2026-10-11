import { metaCloudProvider } from './providers/metaCloudProvider.js';
import { twilioProvider } from './providers/twilioProvider.js';

const PROVIDERS = { meta: metaCloudProvider, twilio: twilioProvider };

// Provider selection through configuration alone (WHATSAPP_PROVIDER env
// var) — Meta is primary/default, Twilio is the drop-in secondary.
// Swapping which one is active, or adding a third later, never touches a
// controller or route.
export function getProvider(name) {
  const key = name || process.env.WHATSAPP_PROVIDER || 'meta';
  const provider = PROVIDERS[key];
  if (!provider) throw new Error(`Unknown WhatsApp provider "${key}"`);
  return provider;
}

export const WHATSAPP_WINDOW_HOURS = 24;

// WhatsApp Business rule: a business may send free-form messages only
// within 24 hours of the customer's last inbound message. Outside that
// window, only pre-approved templates are allowed.
export function isWithinServiceWindow(lastInteractionAt) {
  if (!lastInteractionAt) return false;
  return Date.now() - new Date(lastInteractionAt).getTime() < WHATSAPP_WINDOW_HOURS * 60 * 60 * 1000;
}
