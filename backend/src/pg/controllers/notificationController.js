import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

// Must mirror the Prisma NotificationCategory enum exactly — 'message'
// was previously missing here, which silently made it impossible for a
// user to ever create a NotificationPreference override for message
// notifications (updatePreferences rejected it, getPreferences never
// listed it), so resolveEnabledChannels() always fell back to the
// in-app-only default for that category with no way to opt into others.
const CATEGORIES = ['appointment', 'medical', 'billing', 'account', 'system', 'message'];
const CHANNELS = ['in_app', 'email', 'sms', 'whatsapp'];

export const listNotifications = asyncHandler(async (req, res) => {
  const { unread, category, page, limit } = req.query;
  const where = { recipientId: req.user.id };
  if (unread === 'true') where.readAt = null;
  if (category) where.category = category;

  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : 20;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  const [total, notifications] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where, orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum, take: limitNum,
    }),
  ]);

  res.json({ notifications, total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await prisma.notification.count({ where: { recipientId: req.user.id, readAt: null } });
  res.json({ count });
});

// Ownership via the WHERE clause itself: a findOneAndUpdate-equivalent
// that scopes the recipient, so no separate 403 branch can be forgotten —
// a notification belonging to someone else simply won't match and 404s.
export const markNotificationRead = asyncHandler(async (req, res) => {
  const result = await prisma.notification.updateMany({
    where: { id: req.params.id, recipientId: req.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  if (result.count === 0) {
    const exists = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!exists) return res.status(404).json({ message: 'Notification not found' });
    if (exists.recipientId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
    // Already read — idempotent success.
  }
  const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
  res.json({ notification });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await prisma.notification.updateMany({
    where: { recipientId: req.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  res.json({ updated: result.count });
});

// Delivery tracking, exposed read-only: the recipient can see how their
// own notification was (or wasn't) delivered on each channel; admin can
// too, for support/debugging.
export const getDeliveries = asyncHandler(async (req, res) => {
  const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  if (req.user.role !== 'admin' && notification.recipientId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  const deliveries = await prisma.notificationDelivery.findMany({ where: { notificationId: notification.id }, orderBy: { createdAt: 'asc' } });
  res.json({ deliveries });
});

// Returns every category x channel combination with its effective value
// (explicit override if one exists, otherwise the service default) so the
// client always gets a complete, unambiguous preference grid.
export const getPreferences = asyncHandler(async (req, res) => {
  const rows = await prisma.notificationPreference.findMany({ where: { userId: req.user.id } });
  const overrideByKey = new Map(rows.map((r) => [`${r.category}:${r.channel}`, r.enabled]));
  const defaults = { in_app: true, email: false, sms: false, whatsapp: false };

  const preferences = [];
  for (const category of CATEGORIES) {
    for (const channel of CHANNELS) {
      const key = `${category}:${channel}`;
      preferences.push({ category, channel, enabled: overrideByKey.has(key) ? overrideByKey.get(key) : defaults[channel] });
    }
  }
  res.json({ preferences });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const { preferences } = req.body;
  if (!Array.isArray(preferences) || !preferences.length) {
    return res.status(400).json({ message: 'preferences must be a non-empty array of { category, channel, enabled }' });
  }
  for (const p of preferences) {
    if (!CATEGORIES.includes(p.category) || !CHANNELS.includes(p.channel) || typeof p.enabled !== 'boolean') {
      return res.status(400).json({ message: 'each preference needs a valid category, channel, and boolean enabled' });
    }
  }

  await prisma.$transaction(
    preferences.map((p) => prisma.notificationPreference.upsert({
      where: { userId_category_channel: { userId: req.user.id, category: p.category, channel: p.channel } },
      update: { enabled: p.enabled },
      create: { userId: req.user.id, category: p.category, channel: p.channel, enabled: p.enabled },
    })),
  );

  res.json({ message: 'Preferences updated' });
});
