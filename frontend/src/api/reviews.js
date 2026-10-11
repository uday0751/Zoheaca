import apiClient from './client';

// Review is a Phase 2 model — no _id-aliasing legacy to preserve here,
// pages read `.id` directly.
export const createReview = (payload) =>
  apiClient.post('/reviews', payload).then((r) => r.data.review);

export const listMyReviews = () =>
  apiClient.get('/reviews/mine').then((r) => r.data.reviews);

// doctorId/organizationId are optional filters — omit both for a
// platform-wide feed of every approved review.
export const listPublicReviews = (params) =>
  apiClient.get('/reviews/public', { params }).then((r) => r.data);

export const listReviewsForOwnDoctor = () =>
  apiClient.get('/reviews/for-doctor/me').then((r) => r.data.reviews);

export const listAllReviewsAsAdmin = (params) =>
  apiClient.get('/reviews/admin', { params }).then((r) => r.data);

export const moderateReview = (id, status) =>
  apiClient.patch(`/reviews/admin/${id}`, { status }).then((r) => r.data.review);
