import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from './AdminLayout';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import AdminEmptyState from './components/AdminEmptyState';
import { LifeBuoy, X, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { listAllTicketsAsAdmin, updateTicketAsAdmin, getTicket, replyToTicket } from '../../api/support';

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const STATUS_BADGE = {
  open: 'bg-amber-50 text-amber-700 border-amber-200',
  in_progress: 'bg-blue-50 text-blue-700 border-blue-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
};
const PRIORITY_BADGE = {
  low: 'text-slate-500', normal: 'text-slate-700', high: 'text-amber-700', urgent: 'text-rose-700',
};

function TicketDetail({ ticketId, onClose, onChanged }) {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [replyBody, setReplyBody] = useState('');
  const [replyInternal, setReplyInternal] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getTicket(ticketId)
      .then(setTicket)
      .catch((err) => setError(err.response?.data?.message || 'Unable to load this ticket.'))
      .finally(() => setLoading(false));
  }, [ticketId]);

  useEffect(() => { load(); }, [load]);

  const handleStatusChange = async (status) => {
    setSaving(true);
    try {
      await updateTicketAsAdmin(ticketId, { status });
      load();
      onChanged();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status.');
    } finally {
      setSaving(false);
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    setSaving(true);
    try {
      await replyToTicket(ticketId, { body: replyBody.trim(), isInternal: replyInternal });
      setReplyBody('');
      setReplyInternal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send reply.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl max-h-[85vh]">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <h3 className="text-sm font-bold text-slate-900">Ticket detail</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {loading ? (
            <AdminLoadingState message="Loading ticket..." />
          ) : error && !ticket ? (
            <AdminErrorState message={error} onRetry={load} />
          ) : ticket && (
            <>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Subject</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{ticket.subject}</p>
                <p className="text-slate-600 mt-1 whitespace-pre-wrap">{ticket.body}</p>
              </div>
              <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
                <span>From: <span className="font-semibold text-slate-700">{ticket.requester?.name || ticket.requesterName || 'Anonymous'}</span> ({ticket.requester?.email || ticket.requesterEmail})</span>
                {ticket.organization && <span>Org: <span className="font-semibold text-slate-700">{ticket.organization.name}</span></span>}
                <span>Category: <span className="font-semibold text-slate-700 capitalize">{ticket.category}</span></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500">Status:</span>
                <select
                  value={ticket.status}
                  disabled={saving}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold capitalize"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="border-t border-slate-100 pt-3 space-y-2.5">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Replies</p>
                {ticket.replies.length === 0 ? (
                  <p className="text-slate-400">No replies yet.</p>
                ) : (
                  ticket.replies.map((r) => (
                    <div key={r._id} className={`rounded-lg border p-2.5 ${r.isInternal ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-slate-50'}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-700">{r.author?.name || 'System'}</span>
                        {r.isInternal && <span className="flex items-center gap-1 text-amber-700 font-bold text-[10px]"><Lock className="h-3 w-3" /> Internal note</span>}
                      </div>
                      <p className="text-slate-600 mt-0.5 whitespace-pre-wrap">{r.body}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleReply} className="border-t border-slate-100 pt-3 space-y-2">
                <textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  rows={3}
                  placeholder="Write a reply…"
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-900 focus:outline-none focus:border-blue-500"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <input type="checkbox" checked={replyInternal} onChange={(e) => setReplyInternal(e.target.checked)} />
                    Internal note (never visible to requester)
                  </label>
                  <button
                    type="submit"
                    disabled={saving || !replyBody.trim()}
                    className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Sending…' : 'Send reply'}
                  </button>
                </div>
              </form>
              {error && <p className="text-rose-600">{error}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminSupport() {
  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listAllTicketsAsAdmin({ status: status || undefined, priority: priority || undefined, page, limit: 20 })
      .then((res) => {
        setTickets(res.tickets || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setTickets([]);
      })
      .finally(() => setLoading(false));
  }, [status, priority, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, priority]);

  return (
    <AdminLayout activeTitle="Support & Escalations">
      <div className="space-y-4 pb-8">
        <div className="flex items-center gap-3 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shadow-2xs">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">Support &amp; Escalations</h1>
            <p className="text-[11px] text-slate-500">{total} ticket{total === 1 ? '' : 's'} across the platform.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white border border-slate-200/90 shadow-xs p-3">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold">
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {loading ? (
          <AdminLoadingState message="Loading support tickets..." />
        ) : error ? (
          <AdminErrorState message={error} onRetry={load} />
        ) : tickets.length === 0 ? (
          <AdminEmptyState icon={LifeBuoy} title="No tickets found" description="No support tickets match the current filters." />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <button
                  key={t._id}
                  onClick={() => setSelectedId(t._id)}
                  className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{t.subject}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {t.requester?.name || t.requesterName || 'Anonymous'} · {t.organization?.name || 'Platform'} · <span className={`font-bold capitalize ${PRIORITY_BADGE[t.priority]}`}>{t.priority}</span>
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize ${STATUS_BADGE[t.status]}`}>
                    {t.status.replace('_', ' ')}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500">
              <span>Page {page} of {totalPages}</span>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="p-1 rounded border border-slate-200 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /></button>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="p-1 rounded border border-slate-200 disabled:opacity-40"><ChevronRight className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedId && (
        <TicketDetail ticketId={selectedId} onClose={() => setSelectedId(null)} onChanged={load} />
      )}
    </AdminLayout>
  );
}
