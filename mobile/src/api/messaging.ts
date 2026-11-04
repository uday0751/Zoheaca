import apiClient from './client';

export interface ConversationParticipant {
  id: string;
  userId: string;
  user?: {
    id: string;
    name: string;
    role: string;
  };
}

export interface Conversation {
  id: string;
  subject?: string | null;
  unreadCount?: number;
  lastMessageAt?: string | null;
  participants: ConversationParticipant[];
  lastMessage?: {
    body: string;
    createdAt: string;
  };
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender?: {
    id: string;
    name: string;
  };
}

export const messagingApi = {
  // List conversations
  listConversations: async (): Promise<{ conversations: Conversation[] }> => {
    const res = await apiClient.get<{ conversations: Conversation[] }>('/messaging/conversations');
    return res.data;
  },

  // Get conversation detail
  getConversation: async (id: string): Promise<{ conversation: Conversation }> => {
    const res = await apiClient.get<{ conversation: Conversation }>(`/messaging/conversations/${id}`);
    return res.data;
  },

  // List messages in conversation
  listMessages: async (conversationId: string): Promise<{ messages: Message[] }> => {
    const res = await apiClient.get<{ messages: Message[] }>(`/messaging/conversations/${conversationId}/messages`);
    return res.data;
  },

  // Send message
  sendMessage: async (conversationId: string, body: string): Promise<{ message: Message }> => {
    const res = await apiClient.post<{ message: Message }>(`/messaging/conversations/${conversationId}/messages`, {
      body,
    });
    return res.data;
  },

  // Mark conversation read
  markConversationRead: async (conversationId: string) => {
    const res = await apiClient.patch(`/messaging/conversations/${conversationId}/read`);
    return res.data;
  },

  // Get unread message count
  getUnreadCount: async (): Promise<{ count: number }> => {
    const res = await apiClient.get<{ count: number }>('/messaging/unread-count');
    return res.data;
  },
};
