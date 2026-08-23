import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import { listHospitalStaff, getStaffActivity } from '../../api/hospital';
import { ROLE_META, PERMISSIONS, ACTION_META } from '../../constants/staffRoles';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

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

function InfoCard({ title, children }) {
  return (
    <div className="rounded-2xl bg-surface-container-low p-6 shadow-sm">
      <h3 className="mb-4 text-caption-label font-bold uppercase tracking-wider text-on-surface-variant">{title}</h3>
      {children}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-body-sm text-on-surface-variant">{label}</span>
      <span className="text-body-sm font-bold text-on-surface">{value}</span>
    </div>
  );
}

export default function StaffDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [staff, setStaff] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const list = await listHospitalStaff();
      if (cancelled) return;
      const found = list.find((s) => s._id === id);
      if (!found) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setStaff(found);
      setLoading(false);

      setLogsLoading(true);
      const activity = await getStaffActivity(id);
      if (cancelled) return;
      setLogs(activity);
      setLogsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const stats = useMemo(() => {
    const byAction = {};
    for (const log of logs) {
      byAction[log.action] = (byAction[log.action] || 0) + 1;
    }
    return byAction;
  }, [logs]);

  if (loading) {
    return (
      <HospitalLayout>
        <div className="p-8 text-body-sm text-on-surface-variant">Loading staff profile…</div>
      </HospitalLayout>
    );
  }

  if (notFound) {
    return (
      <HospitalLayout>
        <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant">person_off</span>
          <p className="text-body-default text-on-surface-variant">This staff member could not be found.</p>
          <button
            onClick={() => navigate('/hospital/staff')}
            className="rounded-xl bg-primary px-5 py-2.5 text-body-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Back to Staff Management
          </button>
        </div>
      </HospitalLayout>
    );
  }

  const meta = ROLE_META[staff.staffRole] || { label: staff.staffRole, icon: 'badge', description: '' };

  return (
    <HospitalLayout>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 px-8 py-10">
        <button
          onClick={() => navigate('/hospital/staff')}
          className="flex w-fit items-center gap-1 text-body-sm text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Staff Management
        </button>

        {/* Header */}
        <section className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <h1 className="text-h1-mobile md:text-h1 tracking-tight text-on-surface">{staff.user?.name}</h1>
              <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-caption-label font-bold uppercase tracking-wider text-primary">
                {meta.label}
              </span>
            </div>
            <p className="text-body-lg text-on-surface-variant">{meta.description}</p>
          </div>
          <button
            disabled
            title="Editing staff accounts is coming soon"
            className="flex cursor-not-allowed items-center gap-2 rounded-xl bg-surface-container-highest px-5 py-2.5 text-body-default text-on-surface-variant opacity-60 shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">edit</span>
            Edit Profile
          </button>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <div className="flex flex-col items-center rounded-2xl bg-surface-container-low p-6 text-center shadow-sm">
              <div className="mb-4 flex h-28 w-28 items-center justify-center rounded-full bg-primary/15 text-h1 text-primary">
                {initials(staff.user?.name)}
              </div>
              <h2 className="mb-1 text-h3 text-on-surface">{staff.user?.name}</h2>
              <p className="mb-6 text-body-sm text-on-surface-variant">{meta.label}</p>
              <div className="flex w-full flex-col gap-3">
                <div className="flex items-center gap-4 rounded-xl bg-surface-container/50 p-3 text-left transition-colors hover:bg-surface-container">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                    <span className="material-symbols-outlined">mail</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-caption-label text-on-surface-variant">EMAIL</p>
                    <p className="truncate text-body-sm font-medium text-on-surface">{staff.user?.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 rounded-xl bg-surface-container/50 p-3 text-left transition-colors hover:bg-surface-container">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <span className="material-symbols-outlined">call</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-caption-label text-on-surface-variant">PHONE</p>
                    <p className="truncate text-body-sm font-medium text-on-surface">
                      {staff.user?.phone || 'Not provided'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <InfoCard title="Permissions">
              {staff.permissions?.length ? (
                <div className="flex flex-col gap-2">
                  {staff.permissions.map((p) => (
                    <div key={p} className="flex items-center gap-2 rounded-lg bg-surface-container/50 px-3 py-2">
                      <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                      <span className="text-body-sm text-on-surface">
                        {PERMISSIONS.find((perm) => perm.value === p)?.label || p}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-body-sm text-on-surface-variant">No permissions granted yet.</p>
              )}
            </InfoCard>

            <InfoCard title="Account">
              <div className="flex flex-col gap-4">
                <InfoRow label="Role" value={meta.label} />
                <InfoRow label="Member Since" value={formatDate(staff.createdAt)} />
                <div className="flex flex-col gap-1">
                  <span className="text-body-sm text-on-surface-variant">Login Email</span>
                  <span className="truncate text-body-sm font-bold text-on-surface">{staff.user?.email}</span>
                </div>
              </div>
            </InfoCard>
          </div>

          {/* Right column: activity log */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { icon: 'history', value: logs.length, label: 'Total Actions' },
                { icon: 'assignment_ind', value: stats.assign_doctor || 0, label: 'Doctors Assigned' },
                { icon: 'check_circle', value: stats.accept_appointment || 0, label: 'Accepted' },
                {
                  icon: 'block',
                  value: (stats.reject_appointment || 0) + (stats.block_appointment || 0),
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
              <div className="flex items-center gap-3 p-6 pb-4">
                <span className="material-symbols-outlined text-primary">history</span>
                <div>
                  <h3 className="text-h3 text-on-surface">Activity Log</h3>
                  <p className="text-body-sm text-on-surface-variant">
                    Actions this staff member has taken in the hospital namespace.
                  </p>
                </div>
              </div>
              {logsLoading ? (
                <p className="px-6 pb-6 text-body-sm text-on-surface-variant">Loading activity…</p>
              ) : logs.length === 0 ? (
                <p className="px-6 pb-6 text-body-sm text-on-surface-variant">
                  No activity recorded for this staff member yet.
                </p>
              ) : (
                <div className="flex flex-col">
                  {logs.map((log) => {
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
        </div>
      </div>
    </HospitalLayout>
  );
}
