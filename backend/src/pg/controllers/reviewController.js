import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

function paginate(query, defaultLimit = 20) {
  const parsedLimit = parseInt(query.limit, 10);
  const limitNum = query.limit && Number.isFinite(parsedLimit) ? Math.max(1, Math.min(100, parsedLimit)) : defaultLimit;
  const parsedPage = parseInt(query.page, 10);
  const pageNum = query.page && Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;
  return { limitNum, pageNum, skip: (pageNum - 1) * limitNum, take: limitNum };
}

const REVIEW_AUTHOR_SELECT = { id: true, name: true };

// A patient may only review an appointment they own that has actually
// completed — the appointment IS the eligibility proof, never a
// client-asserted doctorId/organizationId.
export const createReview = asyncHandler(async (req, res) => {
  const { appointmentId, rating, body } = req.body;
  if (!appointmentId) return res.status(400).json({ message: 'appointmentId is required' });
  const ratingNum = Number(rating);
  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ message: 'rating must be an integer from 1 to 5' });
  }

  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
  if (appointment.patientId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  if (appointment.status !== 'completed') {
    return res.status(400).json({ message: 'You can only review a completed appointment' });
  }
  if (!appointment.doctorId) {
    return res.status(400).json({ message: 'This appointment has no assigned doctor to review' });
  }

  try {
    const review = await prisma.review.create({
      data: {
        appointmentId,
        patientId: req.user.id,
        doctorId: appointment.doctorId,
        organizationId: appointment.organizationId,
        rating: ratingNum,
        body: body || '',
        status: 'pending',
      },
    });
    res.status(201).json({ review });
  } catch (err) {
    // Unique constraint on appointmentId — a review already exists.
    if (err.code === 'P2002') return res.status(409).json({ message: 'You already reviewed this appointment' });
    throw err;
  }
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await prisma.review.findMany({
    where: { patientId: req.user.id },
    include: { doctor: { select: REVIEW_AUTHOR_SELECT }, organization: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ reviews });
});

// Public — approved reviews only, never a patient's contact details.
// doctorId/organizationId are optional filters, not requirements: with
// neither supplied this is a platform-wide "browse all reviews" feed
// (what PatientReviews.jsx needs); with one supplied it narrows to a
// single doctor/facility's approved reviews (what Landing.jsx needs).
export const listPublicReviews = asyncHandler(async (req, res) => {
  const { doctorId, organizationId } = req.query;
  const where = { status: 'approved' };
  if (doctorId) where.doctorId = doctorId;
  if (organizationId) where.organizationId = organizationId;

  const { limitNum, pageNum, skip, take } = paginate(req.query);
  const total = await prisma.review.count({ where });
  const reviews = await prisma.review.findMany({
    where,
    include: { patient: { select: REVIEW_AUTHOR_SELECT }, doctor: { select: REVIEW_AUTHOR_SELECT } },
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });

  res.json({
    reviews, total, page: pageNum, limit: limitNum,
    totalPages: Math.max(1, Math.ceil(total / limitNum)),
  });
});

// A doctor sees every review about themselves regardless of status, so
// they know what's pending moderation.
export const listReviewsForOwnDoctor = asyncHandler(async (req, res) => {
  const reviews = await prisma.review.findMany({
    where: { doctorId: req.user.id },
    include: { patient: { select: REVIEW_AUTHOR_SELECT } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ reviews });
});

export const listAllReviewsAsAdmin = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = {};
  if (status) where.status = status;

  const { limitNum, pageNum, skip, take } = paginate(req.query);
  const total = await prisma.review.count({ where });
  const reviews = await prisma.review.findMany({
    where,
    include: {
      patient: { select: REVIEW_AUTHOR_SELECT },
      doctor: { select: REVIEW_AUTHOR_SELECT },
      organization: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });

  res.json({
    reviews, total, page: pageNum, limit: limitNum,
    totalPages: Math.max(1, Math.ceil(total / limitNum)),
  });
});

// The transactional core of moderation: a status change and the doctor's
// public aggregate must never be allowed to drift apart, so both writes —
// the review's own status and the full recompute of avgRating/ratingCount
// from every currently-approved review — happen in one transaction.
export const moderateReview = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'status must be approved or rejected' });
  }

  const existing = await prisma.review.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ message: 'Review not found' });

  const affectsAggregate = existing.status !== status && (existing.status === 'approved' || status === 'approved');

  const [updated] = await prisma.$transaction(async (tx) => {
    const review = await tx.review.update({
      where: { id: req.params.id },
      data: { status, moderatedById: req.user.id, moderatedAt: new Date() },
    });

    if (affectsAggregate) {
      const agg = await tx.review.aggregate({
        where: { doctorId: existing.doctorId, status: 'approved' },
        _avg: { rating: true },
        _count: true,
      });
      await tx.doctorProfile.update({
        where: { userId: existing.doctorId },
        data: { avgRating: agg._avg.rating || 0, ratingCount: agg._count },
      });
    }

    await tx.adminAuditLog.create({
      data: {
        adminId: req.user.id,
        action: status === 'approved' ? 'approve_review' : 'reject_review',
        targetType: 'review',
        targetId: review.id,
        description: `${status === 'approved' ? 'Approved' : 'Rejected'} review ${review.id} for doctor ${existing.doctorId}`,
        metadata: { doctorId: existing.doctorId, rating: existing.rating },
      },
    });

    return [review];
  });

  res.json({ review: updated });
});
