import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { myAppointments, updateAppointmentStatus } from '../../api/appointments';
import { getOwnDoctorProfile } from '../../api/doctors';
import DoctorLayout from './DoctorLayout';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_BADGE = {
  pending: 'bg-warning/15 text-warning',
  confirmed: 'bg-secondary-container/20 text-secondary-container',
  completed: 'bg-primary/15 text-primary',
  rejected: 'bg-destructive/10 text-destructive',
  cancelled: 'bg-destructive/10 text-destructive',
};

const GENDER_COLORS = {
  male: 'var(--color-secondary-container)',
  female: 'var(--color-primary)',
  other: 'var(--color-on-surface-variant)',
};

function pad(n) {
  return String(n).padStart(2, '0');
}
function parseApptDate(appt) {
  const parts = (appt.date || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}
function initials(name) {
  return (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function Sparkline({ values }) {
  const max = Math.max(1, ...values);
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${28 - (v / max) * 24}`)
    .join(' ');
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="h-8 w-20 flex-shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MonthlyBarChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.new + d.returning));
  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-center gap-5 text-caption-label text-on-surface-variant">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary" /> New patients
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary/30" /> Returning patients
        </span>
      </div>
      <div className="flex flex-1 items-end justify-between gap-2">
        {data.map((d) => (
          <div key={d.label} className="group flex flex-1 flex-col items-center gap-2">
            <div className="flex h-40 w-full items-end justify-center gap-0.5">
              <div
                className="w-2.5 rounded-t-sm bg-primary transition-all group-hover:opacity-80"
                style={{ height: `${(d.new / max) * 100}%` }}
                title={`${d.new} new`}
              />
              <div
                className="w-2.5 rounded-t-sm bg-primary/30 transition-all group-hover:opacity-80"
                style={{ height: `${(d.returning / max) * 100}%` }}
                title={`${d.returning} returning`}
              />
            </div>
            <span className="text-caption-label text-on-surface-variant">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CompletionGauge({ completed, upcoming, total }) {
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const circumference = 2 * Math.PI * 54;
  const offset = circumference * (1 - pct / 100);
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--color-surface-container-high)" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-stat-number text-on-surface">{total}</span>
          <span className="text-body-sm font-medium text-primary">{pct}%</span>
        </div>
      </div>
      <div className="mt-6 flex items-center gap-6 text-caption-label">
        <span className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="h-2 w-2 rounded-full bg-primary" /> Completed – {completed}
        </span>
        <span className="flex items-center gap-1.5 text-on-surface-variant">
          <span className="h-2 w-2 rounded-full bg-surface-container-high" /> Upcoming – {upcoming}
        </span>
      </div>
    </div>
  );
}

function GenderPie({ slices }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (!total) {
    return <p className="text-body-sm text-on-surface-variant">No patient gender data recorded yet.</p>;
  }
  let cursor = 0;
  const gradientStops = slices
    .filter((s) => s.value > 0)
    .map((s) => {
      const start = (cursor / total) * 360;
      cursor += s.value;
      const end = (cursor / total) * 360;
      return `${s.color} ${start}deg ${end}deg`;
    })
    .join(', ');

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className="h-44 w-44 rounded-full"
        style={{ background: `conic-gradient(${gradientStops})` }}
      />
      <div className="flex flex-col gap-2 self-start">
        {slices
          .filter((s) => s.value > 0)
          .map((s) => (
            <span key={s.label} className="flex items-center gap-2 text-body-sm text-on-surface">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
              <span className="text-on-surface-variant">{Math.round((s.value / total) * 100)}%</span>
            </span>
          ))}
      </div>
    </div>
  );
}

export default function DoctorDashboard() {
  const { user } = useSelector((state) => state.auth);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(true);
  const [actingId, setActingId] = useState(null);

  const load = async () => {
    const [appts, profile] = await Promise.all([myAppointments(), getOwnDoctorProfile()]);
    setAppointments(appts);
    setVerified(profile ? profile.verified : false);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const pending = appointments.filter((a) => a.status === 'pending').length;
    const confirmed = appointments.filter((a) => a.status === 'confirmed').length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    const patientIds = new Set(appointments.map((a) => a.patient._id));
    return { total: appointments.length, pending, confirmed, completed, patients: patientIds.size };
  }, [appointments]);

  const last7Days = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    });
    return days.map((key) => appointments.filter((a) => (a.createdAt || '').slice(0, 10) === key).length);
  }, [appointments]);

  const upcomingAppointments = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return appointments
      .filter((a) => (a.status === 'pending' || a.status === 'confirmed') && parseApptDate(a) && parseApptDate(a) >= today)
      .sort((a, b) => `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`))
      .slice(0, 4);
  }, [appointments]);

  const monthlyData = useMemo(() => {
    const year = new Date().getFullYear();
    const months = MONTH_LABELS.map((label) => ({ label, new: 0, returning: 0 }));
    const firstApptByPatient = new Map();
    appointments.forEach((a) => {
      const pid = a.patient._id;
      if (!firstApptByPatient.has(pid) || a.date < firstApptByPatient.get(pid)) {
        firstApptByPatient.set(pid, a.date);
      }
    });
    appointments.forEach((a) => {
      const d = parseApptDate(a);
      if (!d || d.getFullYear() !== year) return;
      const bucket = months[d.getMonth()];
      if (firstApptByPatient.get(a.patient._id) === a.date) bucket.new += 1;
      else bucket.returning += 1;
    });
    return months;
  }, [appointments]);

  const genderSlices = useMemo(() => {
    const seen = new Map();
    appointments.forEach((a) => {
      if (!seen.has(a.patient._id)) seen.set(a.patient._id, a.patient.gender);
    });
    const counts = { male: 0, female: 0, other: 0 };
    seen.forEach((g) => {
      if (g === 'male' || g === 'female') counts[g] += 1;
      else if (g) counts.other += 1;
    });
    return [
      { label: 'Female', value: counts.female, color: GENDER_COLORS.female },
      { label: 'Male', value: counts.male, color: GENDER_COLORS.male },
      { label: 'Other', value: counts.other, color: GENDER_COLORS.other },
    ];
  }, [appointments]);

  const recentRequests = useMemo(() => appointments.slice(0, 5), [appointments]);

  const handleStatus = async (id, status) => {
    setActingId(id);
    await updateAppointmentStatus(id, status);
    await load();
    setActingId(null);
  };

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <DoctorLayout>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 p-8">
        <div>
          <h1 className="text-h1-mobile text-on-background">Welcome back, Dr. {user?.name?.split(' ')[0]}</h1>
          <p className="mt-1 text-body-sm text-on-surface-variant">{todayLabel}</p>
        </div>

        {!verified && (
          <div className="flex items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 px-5 py-3 text-body-sm text-warning">
            <span className="material-symbols-outlined text-[20px]">info</span>
            Your clinic profile is pending admin verification — patients can't book you yet.
          </div>
        )}

        {loading ? (
          <p className="text-body-sm text-on-surface-variant">Loading dashboard…</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Appointments" value={stats.total} icon="calendar_month" hint={`${stats.confirmed} confirmed`}>
                <Sparkline values={last7Days} />
              </StatCard>
              <StatCard label="Follow Up" value={stats.pending} icon="assignment_late" hint="Awaiting your response" />
              <StatCard label="Patients" value={stats.patients} icon="groups" hint="Unique patients treated" />
              <StatCard label="Operations" value={stats.completed} icon="task_alt" hint="Consultations closed" />
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr_1fr]">
              <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <h2 className="mb-4 text-h3 text-on-surface">Appointments Overview</h2>
                <MonthlyBarChart data={monthlyData} />
              </div>

              <div className="flex flex-col items-center rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <h2 className="mb-4 self-start text-h3 text-on-surface">Appointments</h2>
                <CompletionGauge completed={stats.completed} upcoming={stats.pending + stats.confirmed} total={stats.total} />
              </div>

              <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <h2 className="mb-2 text-h3 text-on-surface">Upcoming Appointments</h2>
                {upcomingAppointments.length === 0 ? (
                  <p className="mt-4 text-body-sm text-on-surface-variant">Nothing scheduled.</p>
                ) : (
                  <div className="mt-4 flex flex-col gap-3">
                    {upcomingAppointments.map((appt) => {
                      const d = parseApptDate(appt);
                      return (
                        <div key={appt._id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                          <div className="flex h-11 w-11 flex-shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <span className="text-[10px] font-semibold uppercase leading-none">
                              {d ? DAY_LABELS[d.getDay()].slice(0, 3) : ''}
                            </span>
                            <span className="text-body-default font-bold leading-none">{d ? d.getDate() : '-'}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-on-surface">{appt.patient.name}</p>
                            <p className="truncate text-caption-label text-on-surface-variant">{appt.timeSlot}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
              <div className="flex flex-col rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-h3 text-on-surface">Recent Appointment Requests</h2>
                </div>
                {recentRequests.length === 0 ? (
                  <p className="text-body-sm text-on-surface-variant">No appointments yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-border text-caption-label uppercase text-on-surface-variant">
                          <th className="py-3 pr-4 font-medium">Patient Name</th>
                          <th className="py-3 pr-4 font-medium">Type</th>
                          <th className="py-3 pr-4 font-medium">Date &amp; Time</th>
                          <th className="py-3 pr-4 font-medium">Status</th>
                          <th className="py-3 pr-4 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentRequests.map((appt) => (
                          <tr key={appt._id} className="border-b border-border last:border-b-0">
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-caption-label font-semibold text-primary">
                                  {initials(appt.patient.name)}
                                </div>
                                <span className="font-medium text-on-surface">{appt.patient.name}</span>
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-body-sm text-on-surface-variant">Clinic Visit</td>
                            <td className="py-3 pr-4 text-body-sm text-on-surface-variant">
                              {appt.date} · {appt.timeSlot}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                                  STATUS_BADGE[appt.status] || STATUS_BADGE.pending
                                }`}
                              >
                                {appt.status}
                              </span>
                            </td>
                            <td className="py-3 pr-4">
                              {appt.status === 'pending' ? (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleStatus(appt._id, 'confirmed')}
                                    disabled={actingId === appt._id}
                                    className="rounded-md bg-primary px-3 py-1.5 text-caption-label font-medium text-on-primary hover:bg-primary/90 disabled:opacity-60"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => handleStatus(appt._id, 'rejected')}
                                    disabled={actingId === appt._id}
                                    className="rounded-md border border-border px-3 py-1.5 text-caption-label font-medium text-on-surface-variant hover:bg-surface-container-high disabled:opacity-60"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : appt.status === 'confirmed' ? (
                                <button
                                  onClick={() => handleStatus(appt._id, 'completed')}
                                  disabled={actingId === appt._id}
                                  className="rounded-md border border-border px-3 py-1.5 text-caption-label font-medium text-on-surface-variant hover:bg-surface-container-high disabled:opacity-60"
                                >
                                  Mark completed
                                </button>
                              ) : (
                                <span className="text-caption-label text-on-surface-variant">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <h2 className="mb-4 text-h3 text-on-surface">Patient Gender</h2>
                <GenderPie slices={genderSlices} />
              </div>
            </div>
          </>
        )}
      </div>
    </DoctorLayout>
  );
}

function StatCard({ label, value, icon, hint, children }) {
  return (
    <div className="rounded-2xl border border-border bg-surface-container p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-caption-label uppercase text-on-surface-variant">
          {label}
          <span className="material-symbols-outlined text-[14px]">info</span>
        </p>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <span className="material-symbols-outlined text-[18px]">{icon}</span>
        </div>
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="text-stat-number text-on-surface">{value}</span>
        {children}
      </div>
      {hint && <p className="mt-1 text-caption-label text-on-surface-variant">{hint}</p>}
    </div>
  );
}
