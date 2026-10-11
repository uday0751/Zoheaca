import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  Activity,
  Search,
  Filter,
  Download,
  RotateCcw,
  Clock,
  Shield,
  CheckCircle2,
  AlertCircle,
  FileCode,
  ExternalLink,
  Zap,
  Globe,
  Terminal,
} from 'lucide-react';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import { listAdminAuditLogs, listActivityLogs } from '../../api/adminPg';

// Every action code that shows up in real AdminAuditLog/ActivityLog rows,
// bucketed into this page's filter categories. Unmapped codes fall back
// to 'operations' (ActivityLog rows) or 'audit' (AdminAuditLog rows) —
// still real data, just uncategorized rather than guessed at.
const CATEGORY_BY_ACTION = {
  create_hospital: 'onboarding', verify_doctor: 'onboarding', verify_hospital: 'onboarding', unverify_hospital: 'onboarding',
  update_user_access: 'security', update_staff_permissions: 'security', revoke_session: 'security',
  review_security_event: 'security', create_security_incident: 'security',
  admin_refund_payment: 'billing',
  block_appointment: 'operations', accept_appointment: 'operations', reject_appointment: 'operations',
  update_appointment_status: 'operations', view_medical_document: 'operations',
  broadcast_notification: 'operations',
};
const CATEGORY_TONE = { onboarding: 'blue', security: 'rose', billing: 'purple', operations: 'default', audit: 'amber' };
const ACTION_LABEL = (action) => action.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

function mapAuditLog(log) {
  const category = CATEGORY_BY_ACTION[log.action] || 'audit';
  return {
    id: log.id,
    actor: { name: log.admin?.name || 'System', role: 'admin', avatar: null },
    category, badgeTone: CATEGORY_TONE[category],
    ip: 'Not tracked',
    action: ACTION_LABEL(log.action),
    target: log.targetType,
    details: log.description,
    timestamp: new Date(log.createdAt).toLocaleString(),
    raw: log,
  };
}
function mapActivityLog(log) {
  const category = CATEGORY_BY_ACTION[log.action] || 'operations';
  return {
    id: log.id,
    actor: { name: log.actorName, role: log.actorRole, avatar: null },
    category, badgeTone: CATEGORY_TONE[category],
    ip: 'Not tracked',
    action: ACTION_LABEL(log.action),
    target: log.targetType,
    details: log.description,
    timestamp: new Date(log.createdAt).toLocaleString(),
    raw: log,
  };
}

export default function AdminActivityCentre() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [selectedPayload, setSelectedPayload] = useState(null);

  // Merges two real, independent event streams — platform admin actions
  // (AdminAuditLog) and org-level operational actions (ActivityLog) —
  // into one chronological feed, exactly what this page's UI expects.
  const fetchEvents = async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const [auditData, activityData] = await Promise.all([
        listAdminAuditLogs({ limit: 40 }),
        listActivityLogs({ limit: 40 }),
      ]);
      const merged = [...auditData.logs.map(mapAuditLog), ...activityData.logs.map(mapActivityLog)]
        .sort((a, b) => new Date(b.raw.createdAt) - new Date(a.raw.createdAt));
      setEvents(merged);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const filtered = events.filter((evt) => {
    const matchesCategory =
      filterCategory === 'all' ||
      evt.category.toLowerCase() === filterCategory.toLowerCase();

    const matchesSearch =
      evt.actor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.target.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.id.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const getBadgeClass = (tone) => {
    switch (tone) {
      case 'rose':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'amber':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'blue':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'purple':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      default:
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
  };

  return (
    <AdminLayout activeTitle="Activity Centre">
      
      {/* Payload Inspection Modal */}
      {selectedPayload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-slate-900 text-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <Terminal className="h-4 w-4" />
                <span>Audit Event Payload: {selectedPayload.id}</span>
              </div>
              <button
                onClick={() => setSelectedPayload(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close (ESC)
              </button>
            </div>
            <pre className="text-[11px] font-mono text-emerald-300 bg-slate-950 p-4 rounded-xl overflow-x-auto max-h-72 border border-slate-800">
              {JSON.stringify(selectedPayload, null, 2)}
            </pre>
          </div>
        </div>
      )}

      <div className="space-y-3 pb-8">
        
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-2xs">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Activity Centre &amp; Audit Stream
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  <Zap className="h-2.5 w-2.5 text-amber-600" /> Real Data · Refresh to Update
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Immutable chronological event trail of all administrative and automated actions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const rows = filtered.map((e) => [e.timestamp, e.actor.name, e.actor.role, e.category, e.action, e.target, `"${e.details.replace(/"/g, '""')}"`]);
                const csv = [['Timestamp', 'Actor', 'Role', 'Category', 'Action', 'Target', 'Details'].join(','), ...rows.map((r) => r.join(','))].join('\n');
                const link = document.createElement('a');
                link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
                link.download = `zoheaca_activity_stream_${new Date().toISOString().slice(0, 10)}.csv`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Stream</span>
            </button>
            <button
              onClick={fetchEvents}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Filter by actor, target, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200/80">
            {['all', 'onboarding', 'security', 'operations', 'billing', 'audit'].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold capitalize transition-all ${
                  filterCategory === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Activity Stream List */}
        {isLoading ? (
          <AdminLoadingState message="Loading activity stream..." />
        ) : errorState ? (
          <AdminErrorState message={errorState} onRetry={fetchEvents} />
        ) : (
        <div className="rounded-2xl border border-slate-200/90 bg-white divide-y divide-slate-100 shadow-xs overflow-hidden">
          {filtered.length === 0 && (
            <div className="p-8 text-center text-slate-400 text-xs">No activity events match your filters.</div>
          )}
          {filtered.map((item) => (
            <div
              key={item.id}
              className="p-3.5 sm:p-4 hover:bg-slate-50/60 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-amber-600 font-black text-xs border border-slate-200 shadow-2xs">
                  {item.actor.avatar ? (
                    <img src={item.actor.avatar} alt={item.actor.name} className="h-full w-full rounded-xl object-cover" />
                  ) : (
                    item.actor.name.charAt(0)
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-900">{item.actor.name}</span>
                    <span className="text-[10px] text-slate-400">({item.actor.role})</span>
                    <span className={`inline-flex items-center rounded-md px-1.5 py-0.2 text-[9px] font-extrabold uppercase border ${getBadgeClass(item.badgeTone)}`}>
                      {item.category}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                      <Globe className="h-2.5 w-2.5" /> {item.ip}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-800">
                    <span className="font-extrabold">{item.action}: </span>
                    <span className="font-semibold text-amber-800">{item.target}</span>
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                    {item.details}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {item.timestamp}
                </span>

                <button
                  onClick={() => setSelectedPayload(item)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800"
                >
                  <FileCode className="h-3 w-3" />
                  <span>Payload Diff</span>
                </button>
              </div>
            </div>
          ))}
        </div>
        )}

      </div>
    </AdminLayout>
  );
}
