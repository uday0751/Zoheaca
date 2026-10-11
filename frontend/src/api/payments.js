import apiClient from './client';

function toClientPayment(p) {
  if (!p) return p;
  return { ...p, _id: p.id };
}

export const listMyPayments = () =>
  apiClient.get('/payments/mine').then((r) => r.data.payments.map(toClientPayment));

export const getPaymentEvents = (id) =>
  apiClient.get(`/payments/${id}/events`).then((r) => r.data.events);
