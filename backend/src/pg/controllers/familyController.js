import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notifyUser } from '../services/notifications/index.js';

// A FamilyRelationship row alone grants NOTHING — it only records that two
// accounts are linked and, once accepted, that the related party consented.
// Actual access to the related user's medical records/appointments still
// requires an explicit DocumentAccessGrant on each document, issued by its
// owner — never implied by this relationship. See documentController.js's
// grant endpoints.

export const createFamilyRelationship = asyncHandler(async (req, res) => {
  const { relatedUserEmail, relationshipType } = req.body;
  const VALID_TYPES = ['spouse', 'child', 'parent', 'sibling', 'guardian', 'other'];
  if (!relatedUserEmail || !relationshipType) {
    return res.status(400).json({ message: 'relatedUserEmail and relationshipType are required' });
  }
  if (!VALID_TYPES.includes(relationshipType)) {
    return res.status(400).json({ message: `relationshipType must be one of: ${VALID_TYPES.join(', ')}` });
  }

  const relatedUser = await prisma.user.findUnique({ where: { email: relatedUserEmail.toLowerCase() } });
  if (!relatedUser) return res.status(404).json({ message: 'No account found with that email' });
  if (relatedUser.id === req.user.id) return res.status(400).json({ message: 'You cannot link yourself' });

  const existing = await prisma.familyRelationship.findFirst({
    where: {
      OR: [
        { primaryUserId: req.user.id, relatedUserId: relatedUser.id },
        { primaryUserId: relatedUser.id, relatedUserId: req.user.id },
      ],
    },
  });
  if (existing) return res.status(409).json({ message: 'A relationship with this person already exists' });

  const relationship = await prisma.familyRelationship.create({
    data: {
      primaryUserId: req.user.id,
      relatedUserId: relatedUser.id,
      relationshipType,
      requestedById: req.user.id,
    },
  });

  res.status(201).json({ relationship });

  notifyUser(relatedUser.id, {
    actor: req.user.id, type: 'family_relationship_requested', category: 'account', priority: 'normal',
    title: 'Family link request',
    message: `${req.user.name || 'Someone'} would like to link accounts as your ${relationshipType}.`,
    details: { relationshipId: relationship.id, relationshipType },
    entityType: 'family_relationship', entityId: relationship.id, actionUrl: '/family-healthcare',
  }).catch((err) => console.error('Family-relationship-request notification failed:', err));
});

export const listMyFamilyRelationships = asyncHandler(async (req, res) => {
  const relationships = await prisma.familyRelationship.findMany({
    where: { OR: [{ primaryUserId: req.user.id }, { relatedUserId: req.user.id }] },
    include: {
      primaryUser: { select: { id: true, name: true, email: true } },
      relatedUser: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ relationships });
});

export const acceptFamilyRelationship = asyncHandler(async (req, res) => {
  const relationship = await prisma.familyRelationship.findUnique({ where: { id: req.params.id } });
  if (!relationship) return res.status(404).json({ message: 'Relationship not found' });
  // Only the related party can consent — the requester accepting their own
  // request would defeat the whole point of a consent mechanic.
  if (relationship.relatedUserId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  if (relationship.status !== 'pending') {
    return res.status(400).json({ message: `Cannot accept a relationship with status ${relationship.status}` });
  }

  const updated = await prisma.familyRelationship.update({
    where: { id: relationship.id },
    data: { status: 'accepted', respondedAt: new Date() },
  });
  res.json({ relationship: updated });

  notifyUser(relationship.requestedById, {
    actor: req.user.id, type: 'family_relationship_accepted', category: 'account', priority: 'normal',
    title: 'Family link accepted',
    message: `${req.user.name || 'Your family member'} accepted your family link request.`,
    details: { relationshipId: relationship.id },
    entityType: 'family_relationship', entityId: relationship.id, actionUrl: '/family-healthcare',
  }).catch((err) => console.error('Family-relationship-accepted notification failed:', err));
});

export const revokeFamilyRelationship = asyncHandler(async (req, res) => {
  const relationship = await prisma.familyRelationship.findUnique({ where: { id: req.params.id } });
  if (!relationship) return res.status(404).json({ message: 'Relationship not found' });
  // Either party may end the relationship at any time.
  if (relationship.primaryUserId !== req.user.id && relationship.relatedUserId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  if (relationship.status === 'revoked') return res.json({ relationship });

  const updated = await prisma.familyRelationship.update({
    where: { id: relationship.id },
    data: { status: 'revoked', respondedAt: new Date() },
  });
  res.json({ relationship: updated });
});
