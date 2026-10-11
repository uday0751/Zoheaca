import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { resolveActor } from '../utils/permissions.js';
import { notifyUser } from '../services/notifications/index.js';

const CATEGORIES = ['general', 'billing', 'technical', 'medical', 'account', 'other'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pagination(query, defaultLimit = 20) {
  const parsedLimit = parseInt(query.limit, 10);
  const limitNum = query.limit && Number.isFinite(parsedLimit) ? Math.max(1, Math.min(100, parsedLimit)) : defaultLimit;
  const parsedPage = parseInt(query.page, 10);
  const pageNum = query.page && Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;
  return { limitNum, pageNum, skip: (pageNum - 1) * limitNum, take: limitNum };
}

// Best-effort optional auth: a public contact submission has no token at
// all, but a logged-in patient using the same form should have their real
// identity attached instead of duplicating name/email as free text. A
// missing/invalid/expired token is never an error here — it just means
// "anonymous", exactly like not sending one.
async function tryResolveUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: decoded.id }, select: { id: true, name: true, email: true, role: true } });
    return user || null;
  } catch {
    return null;
  }
}

const TICKET_SAFE_INCLUDE = {
  requester: { select: { id: true, name: true, email: true, role: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  organization: { select: { id: true, name: true } },
};

// Only an admin may see internal notes — every requester (an anonymous
// public submitter, a patient, or an org's own hospital/staff on their own
// org-raised ticket) has them filtered out here, not left to the frontend.
function withVisibleReplies(ticket, isAdmin) {
  if (!ticket) return ticket;
  const replies = isAdmin ? ticket.replies : ticket.replies.filter((r) => !r.isInternal);
  return { ...ticket, replies };
}

async function isAuthorizedForTicket(req, ticket) {
  if (req.user?.role === 'admin') return true;
  if (ticket.requesterId && req.user?.id === ticket.requesterId) return true;
  if (ticket.organizationId && req.user && ['hospital', 'staff'].includes(req.user.role)) {
    const actor = await resolveActor(req.user);
    if (actor && actor.organizationId === ticket.organizationId) return true;
  }
  return false;
}

// Public — no auth required. Also usable by a logged-in caller: if a valid
// bearer token is present, the ticket is attached to that real account
// instead of storing name/email as free text.
export const createPublicTicket = asyncHandler(async (req, res) => {
  const { name, email, subject, body, category } = req.body;
  const user = await tryResolveUser(req);

  if (!user && (!name || !name.trim())) return res.status(400).json({ message: 'name is required' });
  if (!user && (!email || !EMAIL_RE.test(email))) return res.status(400).json({ message: 'A valid email is required' });
  if (!subject || !subject.trim()) return res.status(400).json({ message: 'subject is required' });
  if (!body || !body.trim()) return res.status(400).json({ message: 'body is required' });
  if (category && !CATEGORIES.includes(category)) return res.status(400).json({ message: `category must be one of: ${CATEGORIES.join(', ')}` });

  const ticket = await prisma.supportTicket.create({
    data: {
      requesterId: user ? user.id : null,
      requesterName: user ? user.name : name.trim(),
      requesterEmail: user ? user.email : email.trim(),
      category: category || 'general',
      subject: subject.trim(),
      body: body.trim(),
    },
    include: TICKET_SAFE_INCLUDE,
  });

  res.status(201).json({ ticket: { ...ticket, replies: [] } });
});

// requireAuth, requireRole('hospital','staff'), attachActor() applied in routes.
export const createHospitalTicket = asyncHandler(async (req, res) => {
  const { subject, body, category, priority } = req.body;
  if (!subject || !subject.trim()) return res.status(400).json({ message: 'subject is required' });
  if (!body || !body.trim()) return res.status(400).json({ message: 'body is required' });
  if (category && !CATEGORIES.includes(category)) return res.status(400).json({ message: `category must be one of: ${CATEGORIES.join(', ')}` });
  if (priority && !PRIORITIES.includes(priority)) return res.status(400).json({ message: `priority must be one of: ${PRIORITIES.join(', ')}` });

  const ticket = await prisma.supportTicket.create({
    data: {
      requesterId: req.user.id,
      organizationId: req.orgActor.organizationId,
      category: category || 'general',
      priority: priority || 'normal',
      subject: subject.trim(),
      body: body.trim(),
    },
    include: TICKET_SAFE_INCLUDE,
  });

  res.status(201).json({ ticket: { ...ticket, replies: [] } });
});

// requireAuth — any role's own tickets.
export const listMyTickets = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const where = { requesterId: req.user.id };
  if (status) where.status = status;

  const [total, tickets] = await Promise.all([
    prisma.supportTicket.count({ where }),
    prisma.supportTicket.findMany({ where, include: TICKET_SAFE_INCLUDE, orderBy: { createdAt: 'desc' }, skip, take }),
  ]);

  res.json({ tickets, total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) });
});

// requireAuth — ownership checked inside (requester, org member, or admin).
export const getTicket = asyncHandler(async (req, res) => {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: req.params.id },
    include: { ...TICKET_SAFE_INCLUDE, replies: { include: { author: { select: { id: true, name: true, role: true } } }, orderBy: { createdAt: 'asc' } } },
  });
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (!(await isAuthorizedForTicket(req, ticket))) return res.status(403).json({ message: 'Forbidden' });

  // Same rule as replyToTicket: an internal note is admin-only, hidden
  // from every requester — including an org's own staff on their own
  // org-raised ticket, not just an anonymous/patient submitter.
  res.json({ ticket: withVisibleReplies(ticket, req.user.role === 'admin') });
});

// requireAuth — ownership checked inside. isInternal can only be set true
// by staff/hospital/admin, never by the ticket's own requester.
export const replyToTicket = asyncHandler(async (req, res) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (!(await isAuthorizedForTicket(req, ticket))) return res.status(403).json({ message: 'Forbidden' });

  const { body } = req.body;
  if (!body || !body.trim()) return res.status(400).json({ message: 'body is required' });

  // Internal notes are platform-admin-only deliberation about a ticket —
  // including one an organization raised about itself — so only an admin
  // may write one. A hospital/staff org member is always "the requester
  // side" for this ticket type (an org's own outgoing ticket to admin),
  // never the party an internal note would be hidden from.
  const isInternal = req.user.role === 'admin' && req.body.isInternal === true;

  const reply = await prisma.supportTicketReply.create({
    data: { ticketId: ticket.id, authorId: req.user.id, body: body.trim(), isInternal },
    include: { author: { select: { id: true, name: true, role: true } } },
  });

  if (!isInternal && ticket.requesterId && ticket.requesterId !== req.user.id) {
    notifyUser(ticket.requesterId, {
      actor: req.user.id, type: 'support_ticket_reply', category: 'system', priority: 'normal',
      title: 'New reply on your support ticket', message: `"${ticket.subject}" received a new reply.`,
      entityType: 'support_ticket', entityId: ticket.id, actionUrl: '/support',
    }).catch((err) => console.error('Support ticket reply notification failed:', err));
  }

  res.status(201).json({ reply });
});

// Admin-only — every ticket, filterable.
export const listAllTickets = asyncHandler(async (req, res) => {
  const { status, category, priority, organizationId } = req.query;
  const { limitNum, pageNum, skip, take } = pagination(req.query);
  const where = {};
  if (status) where.status = status;
  if (category) where.category = category;
  if (priority) where.priority = priority;
  if (organizationId) where.organizationId = organizationId;

  const [total, tickets] = await Promise.all([
    prisma.supportTicket.count({ where }),
    prisma.supportTicket.findMany({ where, include: TICKET_SAFE_INCLUDE, orderBy: { createdAt: 'desc' }, skip, take }),
  ]);

  res.json({ tickets, total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)) });
});

// Admin-only — status/priority/assignment. Every change is audited.
export const updateTicketAsAdmin = asyncHandler(async (req, res) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  const { status, priority, assignedToId } = req.body;
  if (status && !STATUSES.includes(status)) return res.status(400).json({ message: `status must be one of: ${STATUSES.join(', ')}` });
  if (priority && !PRIORITIES.includes(priority)) return res.status(400).json({ message: `priority must be one of: ${PRIORITIES.join(', ')}` });

  const data = {};
  if (status) { data.status = status; data.resolvedAt = status === 'resolved' ? new Date() : ticket.resolvedAt; }
  if (priority) data.priority = priority;
  if (assignedToId !== undefined) data.assignedToId = assignedToId || null;

  const updated = await prisma.supportTicket.update({ where: { id: ticket.id }, data, include: TICKET_SAFE_INCLUDE });

  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'update_support_ticket', targetType: 'support_ticket', targetId: ticket.id,
      description: `Updated ticket "${ticket.subject}"`, metadata: { status, priority, assignedToId },
    },
  });

  if (status && status !== ticket.status && ticket.requesterId) {
    notifyUser(ticket.requesterId, {
      actor: req.user.id, type: 'support_ticket_status', category: 'system', priority: 'normal',
      title: 'Your support ticket was updated', message: `"${ticket.subject}" is now ${status.replace('_', ' ')}.`,
      entityType: 'support_ticket', entityId: ticket.id, actionUrl: '/support',
    }).catch((err) => console.error('Support ticket status notification failed:', err));
  }

  res.json({ ticket: updated });
});
