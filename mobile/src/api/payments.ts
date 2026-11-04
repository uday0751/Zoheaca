import apiClient from './client';

export interface PaymentItem {
  id: string;
  patientId: string;
  organizationId?: string | null;
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  provider: string;
  providerPaymentId?: string | null;
  receiptNumber?: string | null;
  createdAt: string;
  invoice?: {
    id: string;
    description?: string;
  };
}

export interface PaymentEvent {
  id: string;
  paymentId: string;
  eventType: string;
  details?: any;
  createdAt: string;
}

export const paymentsApi = {
  // Patient's billing and payment history (view-only in v1)
  listMyPayments: async (): Promise<{ payments: PaymentItem[] }> => {
    const res = await apiClient.get<{ payments: PaymentItem[] }>('/payments/mine');
    return res.data;
  },

  // Payment detail
  getPayment: async (id: string): Promise<{ payment: PaymentItem }> => {
    const res = await apiClient.get<{ payment: PaymentItem }>(`/payments/${id}`);
    return res.data;
  },

  // Payment audit event timeline
  getPaymentEvents: async (id: string): Promise<{ events: PaymentEvent[] }> => {
    const res = await apiClient.get<{ events: PaymentEvent[] }>(`/payments/${id}/events`);
    return res.data;
  },
};
