// No email provider is wired up yet (real SES/SendGrid integration is
// later work). This is the seam a real provider plugs into: implement
// `deliver` to actually send, return { status: 'sent', providerMessageId }
// on success. Until then it fails loudly and visibly in
// notification_deliveries rather than silently pretending to send.
export const emailChannel = {
  name: 'email',
  async deliver(notification) {
    console.log(`[DEV EMAIL STUB] would email notification ${notification.id} to recipient ${notification.recipientId}`);
    return { status: 'failed', errorMessage: 'Email provider not configured' };
  },
};
