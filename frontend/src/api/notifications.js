import apiClient from './client';

export const listNotifications = (params) => apiClient.get('/notifications', { params }).then((response) => response.data);
export const getUnreadNotificationCount = () => apiClient.get('/notifications/unread-count').then((response) => response.data.unreadCount);
export const markNotificationRead = (id) => apiClient.patch(`/notifications/${id}/read`).then((response) => response.data.notification);
export const markAllNotificationsRead = () => apiClient.patch('/notifications/read-all').then((response) => response.data);
