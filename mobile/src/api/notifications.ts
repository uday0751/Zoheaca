import apiClient from './client';

export interface NotificationItem {
  id: string;
  type: string;
  category: string;
  priority: 'low' | 'normal' | 'high';
  title: string;
  message: string;
  isRead: boolean;
  actionUrl?: string | null;
  createdAt: string;
}

export interface NotificationPreferences {
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
  inApp: boolean;
}

export const notificationsApi = {
  listNotifications: async (params?: { unreadOnly?: boolean; page?: number }): Promise<{ notifications: NotificationItem[] }> => {
    const res = await apiClient.get<{ notifications: NotificationItem[] }>('/notifications', { params });
    return res.data;
  },

  getUnreadCount: async (): Promise<{ unreadCount: number }> => {
    const res = await apiClient.get<{ unreadCount: number }>('/notifications/unread-count');
    return res.data;
  },

  markRead: async (id: string): Promise<{ notification: NotificationItem }> => {
    const res = await apiClient.patch<{ notification: NotificationItem }>(`/notifications/${id}/read`);
    return res.data;
  },

  markAllRead: async (): Promise<{ count: number }> => {
    const res = await apiClient.patch<{ count: number }>('/notifications/read-all');
    return res.data;
  },

  getPreferences: async (): Promise<{ preferences: NotificationPreferences }> => {
    const res = await apiClient.get<{ preferences: NotificationPreferences }>('/notifications/preferences');
    return res.data;
  },

  updatePreferences: async (channels: NotificationPreferences): Promise<{ preferences: NotificationPreferences }> => {
    const res = await apiClient.put<{ preferences: NotificationPreferences }>('/notifications/preferences', channels);
    return res.data;
  },
};
