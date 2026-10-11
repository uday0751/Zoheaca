// The only channel that's actually functional right now. There's no
// external hop for an in-app notification — the Notification row itself
// is the delivery, so it's "delivered" the instant it's created.
export const inAppChannel = {
  name: 'in_app',
  async deliver() {
    return { status: 'delivered', deliveredAt: new Date() };
  },
};
