// Same seam as emailChannel.js, for a future SMS/OTP provider (Twilio,
// MSG91, SNS, etc.).
export const smsChannel = {
  name: 'sms',
  async deliver(notification) {
    console.log(`[DEV SMS STUB] would text notification ${notification.id} to recipient ${notification.recipientId}`);
    return { status: 'failed', errorMessage: 'SMS provider not configured' };
  },
};
