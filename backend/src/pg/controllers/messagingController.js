import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { isOrgAffiliated, hasDoctorPatientRelationship } from '../utils/messagingAccess.js';
import { notifyUser } from '../services/notifications/index.js';

const PARTICIPANT_INCLUDE = { participants: { include: { user: { select: { id: true, name: true, email: true, role: true } } } } };
const SENDER_SELECT = { sender: { select: { id: true, name: true, role: true } } };

// Two conversation shapes share one model:
//   - a 1:1 with no organizationId: only ever allowed between a patient
//     and a doctor who have an actual appointment relationship.
//   - an org-scoped conversation (organizationId set, 2+ participants):
//     every single participant, including the creator, must be
//     affiliated with that SAME organization (owner, staff, or an
//     affiliated doctor). Patients are never org-affiliated by design —
//     a patient thread never carries an organizationId.
export const createConversation = asyncHandler(async (req, res) => {
  const { participantIds, organizationId, subject } = req.body;
  if (!Array.isArray(participantIds) || !participantIds.length) {
    return res.status(400).json({ message: 'participantIds must be a non-empty array' });
  }
  const allIds = [...new Set([req.user.id, ...participantIds])];
  if (allIds.length < 2) return res.status(400).json({ message: 'A conversation needs at least one other participant' });

  const users = await prisma.user.findMany({ where: { id: { in: allIds } } });
  if (users.length !== allIds.length) return res.status(404).json({ message: 'One or more participants not found' });
  const userById = new Map(users.map((u) => [u.id, u]));

  if (organizationId) {
    for (const id of allIds) {
      if (!(await isOrgAffiliated(userById.get(id), organizationId))) {
        return res.status(403).json({ message: `User ${id} is not affiliated with this organization` });
      }
    }
  } else if (allIds.length === 2) {
    const [a, b] = allIds.map((id) => userById.get(id));
    const isPatientDoctorPair = (a.role === 'patient' && b.role === 'doctor') || (a.role === 'doctor' && b.role === 'patient');
    if (!isPatientDoctorPair) {
      return res.status(403).json({ message: 'organizationId is required unless this is a patient-doctor conversation' });
    }
    const doctor = a.role === 'doctor' ? a : b;
    const patient = a.role === 'patient' ? a : b;
    if (!(await hasDoctorPatientRelationship(doctor.id, patient.id))) {
      return res.status(403).json({ message: 'No appointment relationship exists between these users' });
    }
  } else {
    return res.status(400).json({ message: 'organizationId is required for group conversations' });
  }

  // Reuse an existing identical 1:1 thread instead of spawning duplicates.
  if (allIds.length === 2) {
    const candidates = await prisma.conversation.findMany({
      where: { organizationId: organizationId || null, participants: { some: { userId: allIds[0] } } },
      include: { participants: true },
    });
    const existing = candidates.find((c) => c.participants.length === 2 && c.participants.some((p) => p.userId === allIds[1]));
    if (existing) {
      const full = await prisma.conversation.findUnique({ where: { id: existing.id }, include: PARTICIPANT_INCLUDE });
      return res.status(200).json({ conversation: full, reused: true });
    }
  }

  const conversation = await prisma.conversation.create({
    data: {
      organizationId: organizationId || null,
      subject: subject || '',
      createdById: req.user.id,
      participants: { create: allIds.map((id) => ({ userId: id })) },
    },
    include: PARTICIPANT_INCLUDE,
  });

  res.status(201).json({ conversation });
});

// Admin gets read-only oversight (?scope=all) — never a substitute for
// being an actual participant, which is what everyone else is scoped to.
export const listConversations = asyncHandler(async (req, res) => {
  const where = req.user.role === 'admin' && req.query.scope === 'all'
    ? {}
    : { participants: { some: { userId: req.user.id } } };

  const conversations = await prisma.conversation.findMany({
    where,
    include: { ...PARTICIPANT_INCLUDE, messages: { orderBy: { createdAt: 'desc' }, take: 1, include: SENDER_SELECT } },
    orderBy: { createdAt: 'desc' },
  });

  const unreadRows = await prisma.messageDeliveryStatus.findMany({
    where: { recipientId: req.user.id, status: { not: 'read' }, message: { conversationId: { in: conversations.map((c) => c.id) } } },
    select: { message: { select: { conversationId: true } } },
  });
  const unreadByConvo = new Map();
  for (const row of unreadRows) {
    unreadByConvo.set(row.message.conversationId, (unreadByConvo.get(row.message.conversationId) || 0) + 1);
  }

  res.json({
    conversations: conversations.map((c) => ({
      ...c,
      lastMessage: c.messages[0] || null,
      messages: undefined,
      unreadCount: unreadByConvo.get(c.id) || 0,
    })),
  });
});

export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id }, include: PARTICIPANT_INCLUDE });
  if (!conversation) return res.status(404).json({ message: 'Conversation not found' });

  const isParticipant = conversation.participants.some((p) => p.userId === req.user.id);
  if (!isParticipant && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

  res.json({ conversation });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { body } = req.body;
  if (!body || !body.trim()) return res.status(400).json({ message: 'body is required' });

  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id }, include: { participants: true } });
  if (!conversation) return res.status(404).json({ message: 'Conversation not found' });

  const isParticipant = conversation.participants.some((p) => p.userId === req.user.id);
  // Admin can VIEW any conversation for oversight, but sending requires
  // being an actual participant — oversight is read-only by design.
  if (!isParticipant) return res.status(403).json({ message: 'Forbidden' });

  const otherParticipantIds = conversation.participants.map((p) => p.userId).filter((id) => id !== req.user.id);
  const trimmed = body.trim();

  const messageId = await prisma.$transaction(async (tx) => {
    const msg = await tx.message.create({ data: { conversationId: conversation.id, senderId: req.user.id, body: trimmed } });
    if (otherParticipantIds.length) {
      // In-app delivery has no external hop — it's "delivered" the
      // instant the row exists, same reasoning as inAppChannel.js.
      await tx.messageDeliveryStatus.createMany({
        data: otherParticipantIds.map((recipientId) => ({ messageId: msg.id, channel: 'in_app', recipientId, status: 'delivered' })),
      });
    }
    return msg.id;
  });

  const full = await prisma.message.findUnique({ where: { id: messageId }, include: SENDER_SELECT });
  res.status(201).json({ message: full });

  Promise.all(otherParticipantIds.map((recipientId) => notifyUser(recipientId, {
    actor: req.user.id, type: 'new_message', category: 'message', priority: 'normal',
    title: `New message from ${full.sender.name}`,
    message: trimmed.length > 140 ? `${trimmed.slice(0, 140)}…` : trimmed,
    entityType: 'conversation', entityId: conversation.id, actionUrl: '/messages',
  }))).catch((err) => console.error('Message notification failed:', err));
});

export const listMessages = asyncHandler(async (req, res) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id }, include: { participants: true } });
  if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
  const isParticipant = conversation.participants.some((p) => p.userId === req.user.id);
  if (!isParticipant && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

  const { page, limit } = req.query;
  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : 20;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;

  const total = await prisma.message.count({ where: { conversationId: conversation.id } });
  const rows = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    include: { ...SENDER_SELECT, deliveryStatuses: true },
    orderBy: { createdAt: 'desc' },
    skip: (pageNum - 1) * limitNum, take: limitNum,
  });

  res.json({
    messages: rows.reverse(), // chronological order within the returned page
    total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)),
  });
});

export const markConversationRead = asyncHandler(async (req, res) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.id }, include: { participants: true } });
  if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
  const isParticipant = conversation.participants.some((p) => p.userId === req.user.id);
  if (!isParticipant) return res.status(403).json({ message: 'Forbidden' });

  const result = await prisma.messageDeliveryStatus.updateMany({
    where: { recipientId: req.user.id, status: { not: 'read' }, message: { conversationId: conversation.id } },
    data: { status: 'read', readAt: new Date() },
  });
  res.json({ updated: result.count });
});

export const getTotalUnreadCount = asyncHandler(async (req, res) => {
  const count = await prisma.messageDeliveryStatus.count({ where: { recipientId: req.user.id, status: { not: 'read' } } });
  res.json({ count });
});

// Read receipts for a single message — who it was delivered to and
// whether/when each recipient has read it.
export const getMessageDeliveryStatus = asyncHandler(async (req, res) => {
  const message = await prisma.message.findUnique({
    where: { id: req.params.messageId },
    include: { conversation: { include: { participants: true } } },
  });
  if (!message) return res.status(404).json({ message: 'Message not found' });
  const isParticipant = message.conversation.participants.some((p) => p.userId === req.user.id);
  if (!isParticipant && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

  const statuses = await prisma.messageDeliveryStatus.findMany({ where: { messageId: message.id } });
  const users = await prisma.user.findMany({ where: { id: { in: statuses.map((s) => s.recipientId) } }, select: { id: true, name: true } });
  const nameById = new Map(users.map((u) => [u.id, u.name]));

  res.json({ deliveryStatuses: statuses.map((s) => ({ ...s, recipientName: nameById.get(s.recipientId) || null })) });
});
