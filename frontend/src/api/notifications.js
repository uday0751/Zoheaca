import apiClient from './client';

// Real Postgres notifications use `id`, not Mongo's `_id` — NotificationsPage.jsx
// reads `._id` directly (see markRead/markAllRead below), so every
// notification is aliased on the way out. Same-shaped response envelope
// as before ({notifications, total, page, limit, ...}).
function toClientNotification(n) {
  return { ...n, _id: n.id };
}

export const listNotifications = (params) =>
  apiClient.get('/notifications', { params }).then((response) => ({
    ...response.data,
    notifications: response.data.notifications.map(toClientNotification),
  }));

export const getUnreadNotificationCount = () =>
  apiClient.get('/notifications/unread-count').then((response) => response.data.count);

export const markNotificationRead = (id) =>
  apiClient.patch(`/notifications/${id}/read`).then((response) => toClientNotification(response.data.notification));

export const markAllNotificationsRead = () =>
  apiClient.patch('/notifications/read-all').then((response) => response.data);
