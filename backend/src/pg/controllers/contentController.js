import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const CONTENT_TYPES = ['page', 'banner', 'announcement', 'faq'];

export const listAdminContent = asyncHandler(async (req, res) => {
  const { type, status, page, limit } = req.query;
  const where = {};
  if (type) where.type = type;
  if (status) where.status = status;

  const limitNum = limit ? Math.max(1, parseInt(limit, 10)) : null;
  const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
  const total = await prisma.contentItem.count({ where });
  const items = await prisma.contentItem.findMany({
    where,
    include: { author: { select: { id: true, name: true } } },
    orderBy: { updatedAt: 'desc' },
    ...(limitNum ? { skip: (pageNum - 1) * limitNum, take: limitNum } : {}),
  });

  res.json({
    items, total, page: pageNum, limit: limitNum || total,
    totalPages: limitNum ? Math.max(1, Math.ceil(total / limitNum)) : 1,
  });
});

export const createAdminContent = asyncHandler(async (req, res) => {
  const { type, title, body, mediaUrl } = req.body;
  if (!type || !title) return res.status(400).json({ message: 'type and title are required' });
  if (!CONTENT_TYPES.includes(type)) return res.status(400).json({ message: `type must be one of: ${CONTENT_TYPES.join(', ')}` });

  const item = await prisma.contentItem.create({
    data: { type, title, body: body || '', mediaUrl: mediaUrl || null, authorId: req.user.id },
  });

  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'create_content', targetType: 'content_item', targetId: item.id, description: `Created ${type} "${title}"` },
  });

  res.status(201).json({ item });
});

export const updateAdminContent = asyncHandler(async (req, res) => {
  const existing = await prisma.contentItem.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ message: 'Content item not found' });

  const { title, body, mediaUrl, status } = req.body;
  if (status !== undefined && !['draft', 'published', 'archived'].includes(status)) {
    return res.status(400).json({ message: 'status must be draft, published, or archived' });
  }

  const item = await prisma.contentItem.update({
    where: { id: existing.id },
    data: {
      title: title !== undefined ? title : existing.title,
      body: body !== undefined ? body : existing.body,
      mediaUrl: mediaUrl !== undefined ? mediaUrl : existing.mediaUrl,
      status: status !== undefined ? status : existing.status,
      publishedAt: status === 'published' && !existing.publishedAt ? new Date() : existing.publishedAt,
    },
  });

  await prisma.adminAuditLog.create({
    data: {
      adminId: req.user.id, action: 'update_content', targetType: 'content_item', targetId: item.id,
      description: `Updated content "${item.title}"${status ? ` -> ${status}` : ''}`,
    },
  });

  res.json({ item });
});

// Soft-delete via status='archived' rather than a hard DELETE — an admin
// audit trail is meaningless if the record it refers to can just vanish.
export const archiveAdminContent = asyncHandler(async (req, res) => {
  const existing = await prisma.contentItem.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ message: 'Content item not found' });

  const item = await prisma.contentItem.update({ where: { id: existing.id }, data: { status: 'archived' } });

  await prisma.adminAuditLog.create({
    data: { adminId: req.user.id, action: 'archive_content', targetType: 'content_item', targetId: item.id, description: `Archived content "${item.title}"` },
  });

  res.json({ item });
});

// Public — what a real public-facing page (an FAQ section, a banner) would
// read. Never returns a draft or archived item.
export const listPublicContent = asyncHandler(async (req, res) => {
  const { type } = req.query;
  const where = { status: 'published' };
  if (type) where.type = type;
  const items = await prisma.contentItem.findMany({
    where,
    select: { id: true, type: true, title: true, body: true, mediaUrl: true, publishedAt: true },
    orderBy: { publishedAt: 'desc' },
  });
  res.json({ items });
});
