import { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { getHospitalActivity } from '../../api/hospital';
import { ACTION_META } from '../../constants/staffRoles';
import {
  History,
  Users,
  UserCheck,
  Ban,
  Search,
  Stethoscope,
  Badge,
  CheckCircle2,
  XCircle,
  Circle,
} from 'lucide-react';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton, CardSkeletonRow } from './components/ui/Skeleton';

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const ROLE_FILTERS = [
  { value: 'all', label: 'Everyone' },
  { value: 'hospital', label: 'Hospital Owner' },
  { value: 'staff', label: 'Staff' },
];

// ACTION_META (constants/staffRoles.js) is shared with StaffDetail.jsx,
// which still renders it via Material Symbol icon-name strings — that
// contract must not change. This page instead maps the same icon/tone
// strings onto lucide icons + emerald/slate Tailwind classes locally, so
// only this page's visuals change.
const ACTION_ICON = {
  stethoscope: Stethoscope,
  badge: Badge,
  assignment_ind: UserCheck,
  check_circle: CheckCircle2,
  cancel: XCircle,
  block: Ban,
  circle: Circle,
};
const ACTION_TONE = {
  'text-primary bg-primary/10': 'text-emerald-600 bg-emerald-50',
  'text-secondary bg-secondary/10': 'text-emerald-600 bg-emerald-50',
  'text-destructive bg-destructive/10': 'text-rose-600 bg-rose-50',
  'text-on-surface-variant bg-surface-container-high': 'text-slate-500 bg-slate-100',
};

export default function HospitalActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const data = await getHospitalActivity();
      if (!cancelled) {
        setLogs(data);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (roleFilter !== 'all' && log.actorRole !== roleFilter) return false;
      if (q && !log.actorName?.toLowerCase().includes(q) && !log.description?.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [logs, roleFilter, query]);

  const stats = useMemo(() => {
    const byActor = new Set(logs.map((l) => l.actor));
    const byAction = {};
    for (const log of logs) {
      byAction[log.action] = (byAction[log.action] || 0) + 1;
    }
    return { totalActors: byActor.size, byAction };
  }, [logs]);

  const kpis = [
    { icon: History, value: logs.length, label: 'Total Actions' },
    { icon: Users, value: stats.totalActors, label: 'People Involved' },
    { icon: UserCheck, value: stats.byAction.assign_doctor || 0, label: 'Doctors Assigned' },
    { icon: Ban, value: (stats.byAction.reject_appointment || 0) + (stats.byAction.block_appointment || 0), label: 'Rejected/Blocked' },
  ];

  return (
    <HospitalLayout activeTitle="Activity Logs">
      <div className="space-y-6 pb-12">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-xs">
              <History className="h-5 w-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Activity Logs</h1>
          </div>
          <p className="text-xs text-slate-500">A complete trail of who did what across your hospital's staff and doctor management.</p>
        </div>

        {loading ? (
          <CardSkeletonRow count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {kpis.map((m) => (
              <div key={m.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-400 mb-1.5">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider">{m.label}</span>
                  <m.icon className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <div className="text-xl font-black text-slate-900 font-mono tracking-tight">{m.value}</div>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">All Activity</h3>
              <p className="text-xs text-slate-500">Every change made by staff and doctors, newest first.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name or action…"
                  className="w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none transition"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
              >
                {ROLE_FILTERS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <TableSkeleton rows={6} cols={4} />
          ) : filteredLogs.length === 0 ? (
            <EmptyState
              icon={History}
              title={logs.length === 0 ? 'No activity recorded yet' : 'No activity matches your filters'}
              description={logs.length === 0 ? 'Staff and doctor actions across your hospital will appear here.' : 'Try a different search term or role filter.'}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredLogs.map((log) => {
                const action = ACTION_META[log.action] || { icon: 'circle', label: log.action, tone: 'text-on-surface-variant bg-surface-container-high' };
                const Icon = ACTION_ICON[action.icon] || Circle;
                const tone = ACTION_TONE[action.tone] || 'text-slate-500 bg-slate-100';
                return (
                  <div key={log._id} className="flex items-start gap-3.5 px-5 py-3.5 hover:bg-slate-50/70 transition-colors">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{log.actorName}</span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          {log.actorRole === 'hospital' ? 'Owner' : 'Staff'}
                        </span>
                        <span className="text-[10.5px] font-bold uppercase tracking-wide text-slate-400">{action.label}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{log.description}</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[11px] text-slate-400">{formatDateTime(log.createdAt)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </HospitalLayout>
  );
}
