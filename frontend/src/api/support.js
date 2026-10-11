import apiClient from './client';

function toClientTicket(t) {
  if (!t) return t;
  return { ...t, _id: t.id, replies: (t.replies || []).map((r) => ({ ...r, _id: r.id })) };
}

// Public — no auth required. Also usable by a logged-in caller (apiClient
// already attaches a bearer token when one exists in localStorage), in
// which case the backend attaches the real account instead of the
// name/email fields.
export const submitContactTicket = (payload) =>
  apiClient.post('/support/tickets', payload).then((r) => toClientTicket(r.data.ticket));

export const createHospitalTicket = (payload) =>
  apiClient.post('/support/tickets/hospital', payload).then((r) => toClientTicket(r.data.ticket));

export const listMyTickets = (params) =>
  apiClient.get('/support/tickets/mine', { params }).then((r) => ({ ...r.data, tickets: r.data.tickets.map(toClientTicket) }));

export const getTicket = (id) =>
  apiClient.get(`/support/tickets/${id}`).then((r) => toClientTicket(r.data.ticket));

export const replyToTicket = (id, payload) =>
  apiClient.post(`/support/tickets/${id}/replies`, payload).then((r) => ({ ...r.data.reply, _id: r.data.reply.id }));

export const listAllTicketsAsAdmin = (params) =>
  apiClient.get('/support/admin/tickets', { params }).then((r) => ({ ...r.data, tickets: r.data.tickets.map(toClientTicket) }));

export const updateTicketAsAdmin = (id, payload) =>
  apiClient.patch(`/support/admin/tickets/${id}`, payload).then((r) => toClientTicket(r.data.ticket));
