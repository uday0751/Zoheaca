// Same seam as emailChannel.js. Phase 9 introduces a proper
// WhatsAppProvider abstraction (Meta Cloud API / Twilio, switchable via
// config) for actual message sends — this stub is what the notification
// service calls until that provider is wired in here.
export const whatsappChannel = {
  name: 'whatsapp',
  async deliver(notification) {
    console.log(`[DEV WHATSAPP STUB] would message notification ${notification.id} to recipient ${notification.recipientId}`);
    return { status: 'failed', errorMessage: 'WhatsApp provider not configured' };
  },
};
