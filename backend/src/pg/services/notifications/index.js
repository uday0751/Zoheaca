import { prisma } from '../../../config/prisma.js';
import { inAppChannel } from './channels/inAppChannel.js';
import { emailChannel } from './channels/emailChannel.js';
import { smsChannel } from './channels/smsChannel.js';
import { whatsappChannel } from './channels/whatsappChannel.js';

const CHANNELS = { in_app: inAppChannel, email: emailChannel, sms: smsChannel, whatsapp: whatsappChannel };

// What's attempted when the recipient has no explicit NotificationPreference
// row for a channel: in-app is always on (it's free and has no delivery
// risk); the unimplemented channels default OFF so a user is never shown a
// "failed" delivery for a channel they never asked for and that isn't
// wired to a real provider yet.
const DEFAULT_ENABLED = { in_app: true, email: false, sms: false, whatsapp: false };

async function resolveEnabledChannels(userId, category) {
  const prefs = await prisma.notificationPreference.findMany({ where: { userId, category } });
  const overrides = new Map(prefs.map((p) => [p.channel, p.enabled]));
  return Object.keys(CHANNELS).filter((channel) => (overrides.has(channel) ? overrides.get(channel) : DEFAULT_ENABLED[channel]));
}

// Creates the notification row, then fans out to every channel currently
// enabled for this recipient/category, recording one NotificationDelivery
// per channel attempted — this is what makes delivery tracking real
// instead of a bare Notification.create() with no record of what actually
// happened. A channel failing never blocks the others or the caller.
export async function notifyUser(recipientId, payload) {
  const notification = await prisma.notification.create({
    data: {
      recipientId,
      actorId: payload.actor || null,
      type: payload.type,
      category: payload.category || 'system',
      priority: payload.priority || 'normal',
      title: payload.title,
      message: payload.message,
      details: payload.details || {},
      entityType: payload.entityType || '',
      entityId: payload.entityId || null,
      actionUrl: payload.actionUrl || '',
    },
  });

  const channels = await resolveEnabledChannels(recipientId, notification.category);
  await Promise.all(channels.map(async (channelName) => {
    const delivery = await prisma.notificationDelivery.create({
      data: { notificationId: notification.id, channel: channelName, provider: channelName === 'in_app' ? null : 'unconfigured', status: 'queued' },
    });
    try {
      const result = await CHANNELS[channelName].deliver(notification, delivery);
      await prisma.notificationDelivery.update({
        where: { id: delivery.id },
        data: {
          status: result.status,
          providerMessageId: result.providerMessageId || null,
          errorMessage: result.errorMessage || null,
          sentAt: new Date(),
          deliveredAt: result.deliveredAt || null,
        },
      });
    } catch (err) {
      await prisma.notificationDelivery.update({ where: { id: delivery.id }, data: { status: 'failed', errorMessage: err.message } });
    }
  }));

  return notification;
}

export async function notifyUsers(recipientIds, payload) {
  const uniqueIds = [...new Set(recipientIds)];
  return Promise.all(uniqueIds.map((id) => notifyUser(id, payload)));
}

export async function notifyOrganization(organizationId, payload) {
  const [org, members] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.organizationMember.findMany({ where: { organizationId }, select: { userId: true } }),
  ]);
  if (!org) return [];
  return notifyUsers([org.ownerId, ...members.map((m) => m.userId)], payload);
}

export async function notifyAdmins(payload) {
  const admins = await prisma.user.findMany({ where: { role: 'admin' }, select: { id: true } });
  return notifyUsers(admins.map((a) => a.id), payload);
}
