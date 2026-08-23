import { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { getHospitalActivity } from '../../api/hospital';
import { ACTION_META } from '../../constants/staffRoles';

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

  return (
    <HospitalLayout>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 px-8 py-10">
        <section>
          <h1 className="text-h1-mobile md:text-h1 tracking-tight text-on-surface">Activity Logs</h1>
          <p className="text-body-lg text-on-surface-variant">
            A complete trail of who did what across your hospital's staff and doctor management.
          </p>
        </section>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { icon: 'history', value: logs.length, label: 'Total Actions' },
            { icon: 'group', value: stats.totalActors, label: 'People Involved' },
            { icon: 'assignment_ind', value: stats.byAction.assign_doctor || 0, label: 'Doctors Assigned' },
            {
              icon: 'block',
              value: (stats.byAction.reject_appointment || 0) + (stats.byAction.block_appointment || 0),
              label: 'Rejected/Blocked',
            },
          ].map((m) => (
            <div key={m.label} className="flex flex-col rounded-2xl bg-surface-container-low p-5 shadow-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <span className="material-symbols-outlined">{m.icon}</span>
              </div>
              <p className="mb-1 text-stat-number text-on-surface">{m.value}</p>
              <p className="text-body-sm text-on-surface-variant">{m.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col overflow-hidden rounded-2xl bg-surface-container-low shadow-sm">
          <div className="flex flex-col gap-4 p-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary">history</span>
              <div>
                <h3 className="text-h3 text-on-surface">All Activity</h3>
                <p className="text-body-sm text-on-surface-variant">Every change made by staff and doctors, newest first.</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or action…"
                className="rounded-xl border border-border bg-surface px-3 py-2 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {ROLE_FILTERS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="px-6 pb-6 text-body-sm text-on-surface-variant">Loading activity…</p>
          ) : filteredLogs.length === 0 ? (
            <p className="px-6 pb-6 text-body-sm text-on-surface-variant">No activity matches your filters.</p>
          ) : (
            <div className="flex flex-col">
              {filteredLogs.map((log) => {
                const action = ACTION_META[log.action] || {
                  icon: 'circle',
                  label: log.action,
                  tone: 'text-on-surface-variant bg-surface-container-high',
                };
                return (
                  <div
                    key={log._id}
                    className="flex items-start gap-4 border-t border-border px-6 py-4 transition-colors hover:bg-surface-container/40"
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${action.tone}`}>
                      <span className="material-symbols-outlined text-[20px]">{action.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-body-sm font-bold text-on-surface">{log.actorName}</span>
                        <span className="inline-flex items-center rounded-full bg-surface-container-highest px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                          {log.actorRole === 'hospital' ? 'Owner' : 'Staff'}
                        </span>
                        <span className="text-caption-label font-bold uppercase tracking-wide text-on-surface-variant">
                          {action.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-body-default text-on-surface">{log.description}</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-caption-label text-on-surface-variant">
                      {formatDateTime(log.createdAt)}
                    </span>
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
