import apiClient from './client';

export interface SupportTicketReply {
  id: string;
  ticketId: string;
  userId: string;
  message: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    role: string;
  };
}

export interface SupportTicket {
  id: string;
  ticketNumber?: string;
  subject: string;
  message: string;
  category?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority?: string;
  createdAt: string;
  replies?: SupportTicketReply[];
}

export const supportApi = {
  // Submit support ticket (public / authenticated)
  createTicket: async (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
    category?: string;
    priority?: string;
  }): Promise<{ ticket: SupportTicket }> => {
    const res = await apiClient.post<{ ticket: SupportTicket }>('/support/tickets', payload);
    return res.data;
  },

  // Patient's tickets
  listMyTickets: async (): Promise<{ tickets: SupportTicket[] }> => {
    const res = await apiClient.get<{ tickets: SupportTicket[] }>('/support/tickets/mine');
    return res.data;
  },

  // Get ticket detail with replies
  getTicket: async (id: string): Promise<{ ticket: SupportTicket }> => {
    const res = await apiClient.get<{ ticket: SupportTicket }>(`/support/tickets/${id}`);
    return res.data;
  },

  // Reply to ticket
  replyTicket: async (id: string, message: string): Promise<{ reply: SupportTicketReply }> => {
    const res = await apiClient.post<{ reply: SupportTicketReply }>(`/support/tickets/${id}/replies`, {
      message,
    });
    return res.data;
  },
};
