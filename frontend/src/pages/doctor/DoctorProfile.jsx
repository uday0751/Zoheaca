import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getOwnDoctorProfile, saveOwnDoctorProfile, updateOwnDoctorStatus } from '../../api/doctors';
import { myAppointments } from '../../api/appointments';
import { updateMe } from '../../features/auth/authSlice';
import DoctorLayout from './DoctorLayout';

const SPECIALTIES = ['Physician', 'ENT', 'Cardiologist', 'Dentist', 'Orthopedic'];
const DAYS = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STATUS_OPTIONS = [
  { value: 'active', label: 'Active', dot: 'bg-primary' },
  { value: 'away', label: 'Away', dot: 'bg-warning' },
  { value: 'inactive', label: 'Inactive', dot: 'bg-on-surface-variant' },
];

const EMPTY_PROFILE = {
  specialty: SPECIALTIES[0],
  experienceYears: 0,
  consultationFee: '',
  clinicName: '',
  clinicAddress: '',
  bio: '',
};

function emptyHours() {
  return DAYS.reduce((acc, d) => {
    acc[d.key] = { enabled: false, start: '09:00', end: '17:00' };
    return acc;
  }, {});
}

function initials(name) {
  return (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function parseApptDate(appt) {
  const parts = (appt.date || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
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
          <span className="text-body-sm font-medium text-primary">{pct}% completed</span>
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

function MonthlyVolumeChart({ data }) {
  const max = Math.max(1, ...data);
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 items-end justify-between gap-2">
        {data.map((v, i) => (
          <div key={MONTH_LABELS[i]} className="group flex flex-1 flex-col items-center gap-2">
            <div className="flex h-36 w-full items-end justify-center">
              <div
                className="w-3 rounded-t-sm bg-primary transition-all group-hover:opacity-80"
                style={{ height: `${(v / max) * 100}%` }}
                title={`${v} appointments`}
              />
            </div>
            <span className="text-caption-label text-on-surface-variant">{MONTH_LABELS[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DoctorProfile() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const [form, setForm] = useState(EMPTY_PROFILE);
  const [accountForm, setAccountForm] = useState({ name: '', phone: '' });
  const [hours, setHours] = useState(emptyHours());
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saveState, setSaveState] = useState('idle');
  const [appointments, setAppointments] = useState([]);
  const [availability, setAvailability] = useState('active');
  const [availabilityUpdating, setAvailabilityUpdating] = useState(false);

  useEffect(() => {
    Promise.all([getOwnDoctorProfile(), myAppointments()]).then(([profile, appts]) => {
      if (profile) {
        setForm({
          specialty: profile.specialty,
          experienceYears: profile.experienceYears,
          consultationFee: profile.consultationFee,
          clinicName: profile.clinicName,
          clinicAddress: profile.clinicAddress,
          bio: profile.bio,
        });
        setVerified(profile.verified);
        setAvailability(profile.status || 'active');
        if (profile.workingHours?.length) {
          const next = emptyHours();
          profile.workingHours.forEach((wh) => {
            next[wh.day] = { enabled: true, start: wh.start, end: wh.end };
          });
          setHours(next);
        }
      }
      setAppointments(appts);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (user) setAccountForm({ name: user.name || '', phone: user.phone || '' });
  }, [user]);

  const stats = useMemo(() => {
    const total = appointments.length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    const upcoming = appointments.filter((a) => a.status === 'pending' || a.status === 'confirmed').length;
    const patientIds = new Set(appointments.map((a) => a.patient._id));
    return { total, completed, upcoming, patients: patientIds.size };
  }, [appointments]);

  const monthlyVolume = useMemo(() => {
    const year = new Date().getFullYear();
    const buckets = Array(12).fill(0);
    appointments.forEach((a) => {
      const d = parseApptDate(a);
      if (d && d.getFullYear() === year) buckets[d.getMonth()] += 1;
    });
    return buckets;
  }, [appointments]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveState('loading');
    const workingHours = DAYS.filter((d) => hours[d.key].enabled).map((d) => ({
      day: d.key,
      start: hours[d.key].start,
      end: hours[d.key].end,
    }));
    const [saved] = await Promise.all([
      saveOwnDoctorProfile({ ...form, workingHours, status: availability }),
      dispatch(updateMe({ name: accountForm.name, phone: accountForm.phone })),
    ]);
    setVerified(saved.verified);
    setAvailability(saved.status || availability);
    setSaveState('saved');
    setEditing(false);
  };

  const handleAvailabilityChange = async (value) => {
    const previous = availability;
    setAvailability(value);
    setAvailabilityUpdating(true);
    try {
      await updateOwnDoctorStatus(value);
    } catch {
      setAvailability(previous);
    }
    setAvailabilityUpdating(false);
  };

  if (loading) {
    return (
      <DoctorLayout>
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-8">
          <p className="text-body-sm text-on-surface-variant">Loading profile…</p>
        </div>
      </DoctorLayout>
    );
  }

  return (
    <DoctorLayout>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-h1-mobile text-on-background">Doctor Profile</h1>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Your public profile, practice stats, and account details.
            </p>
          </div>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-body-sm font-medium text-on-surface transition-colors hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
              Edit profile
            </button>
          )}
        </div>

        {/* Header + stats */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-on-primary shadow-sm lg:col-span-5">
            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="relative z-10 flex items-center gap-4">
              <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-white/20 text-xl font-semibold">
                {initials(user?.name)}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-h2 text-on-primary">{user?.name}</h2>
                <p className="truncate text-body-sm text-on-primary/80">
                  {form.specialty} • {form.clinicName || 'No clinic name set'}
                </p>
              </div>
            </div>
            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
                  verified ? 'bg-white/20 text-on-primary' : 'bg-black/20 text-on-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">
                  {verified ? 'verified' : 'hourglass_top'}
                </span>
                {verified ? 'Verified' : 'Pending verification'}
              </span>

              <label className="inline-flex items-center gap-1.5 rounded-full bg-black/20 py-1 pl-3 pr-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    STATUS_OPTIONS.find((s) => s.value === availability)?.dot || 'bg-primary'
                  }`}
                />
                <select
                  value={availability}
                  disabled={availabilityUpdating}
                  onChange={(e) => handleAvailabilityChange(e.target.value)}
                  className="appearance-none bg-transparent text-[11px] font-bold uppercase tracking-wide text-on-primary outline-none disabled:opacity-60 [&>option]:text-on-surface"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="relative z-10 mt-6 grid grid-cols-1 gap-2 border-t border-white/20 pt-4 text-body-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">mail</span>
                <span className="truncate">{user?.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">call</span>
                <span className="truncate">{user?.phone || 'No phone on file'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">location_on</span>
                <span className="truncate">{form.clinicAddress || 'No clinic address set'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-7">
            <StatCard label="Experience" value={`${form.experienceYears || 0} yrs`} icon="workspace_premium" />
            <StatCard label="Consultation Fee" value={`₹${form.consultationFee || 0}`} icon="payments" />
            <StatCard label="Total Patients" value={stats.patients} icon="group" tone="secondary" />
            <StatCard label="Total Appointments" value={stats.total} icon="calendar_month" tone="warning" />
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
            <h3 className="mb-4 text-h3 text-on-surface">Appointment Completion</h3>
            <CompletionGauge completed={stats.completed} upcoming={stats.upcoming} total={stats.total} />
          </div>
          <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
            <h3 className="mb-4 text-h3 text-on-surface">Appointments This Year</h3>
            <MonthlyVolumeChart data={monthlyVolume} />
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="flex flex-col gap-6">
            <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
              <h3 className="mb-4 text-h3 text-on-surface">Personal Info</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full name">
                  <input
                    required
                    value={accountForm.name}
                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Phone">
                  <input
                    value={accountForm.phone}
                    onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Email">
                  <input value={user?.email || ''} disabled className={`${inputClass} opacity-60`} />
                </Field>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
              <h3 className="mb-4 text-h3 text-on-surface">Professional Info</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Specialty">
                  <select
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                    className={inputClass}
                  >
                    {SPECIALTIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Years of experience">
                  <input
                    type="number"
                    min={0}
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Consultation fee (₹)">
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.consultationFee}
                    onChange={(e) => setForm({ ...form, consultationFee: Number(e.target.value) })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Clinic name">
                  <input
                    required
                    value={form.clinicName}
                    onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Clinic address" full>
                  <input
                    required
                    value={form.clinicAddress}
                    onChange={(e) => setForm({ ...form, clinicAddress: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Bio" full>
                  <textarea
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    rows={3}
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
              <h3 className="mb-4 text-h3 text-on-surface">Working Hours</h3>
              <div className="flex flex-col gap-3">
                {DAYS.map((d) => (
                  <div key={d.key} className="flex flex-wrap items-center gap-4 rounded-xl border border-border p-3">
                    <label className="flex w-32 flex-shrink-0 items-center gap-2 text-body-sm text-on-surface">
                      <input
                        type="checkbox"
                        checked={hours[d.key].enabled}
                        onChange={(e) =>
                          setHours({ ...hours, [d.key]: { ...hours[d.key], enabled: e.target.checked } })
                        }
                        className="h-4 w-4 accent-primary"
                      />
                      {d.label}
                    </label>
                    <input
                      type="time"
                      disabled={!hours[d.key].enabled}
                      value={hours[d.key].start}
                      onChange={(e) => setHours({ ...hours, [d.key]: { ...hours[d.key], start: e.target.value } })}
                      className={`${inputClass} w-32 disabled:opacity-40`}
                    />
                    <span className="text-on-surface-variant">to</span>
                    <input
                      type="time"
                      disabled={!hours[d.key].enabled}
                      value={hours[d.key].end}
                      onChange={(e) => setHours({ ...hours, [d.key]: { ...hours[d.key], end: e.target.value } })}
                      className={`${inputClass} w-32 disabled:opacity-40`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="submit"
                disabled={saveState === 'loading'}
                className="rounded-xl bg-primary px-6 py-3 text-body-sm font-medium text-on-primary hover:bg-primary/90 disabled:opacity-60"
              >
                {saveState === 'loading' ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl border border-border px-6 py-3 text-body-sm font-medium text-on-surface hover:bg-surface-container"
              >
                Cancel
              </button>
              {saveState === 'saved' && <p className="text-body-sm text-primary">Saved.</p>}
            </div>
          </form>
        ) : (
          <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
            <h3 className="mb-4 text-h3 text-on-surface">Bio</h3>
            <p className="text-body-sm text-on-surface-variant">{form.bio || 'No bio added yet.'}</p>
            <h3 className="mb-4 mt-6 text-h3 text-on-surface">Working Hours</h3>
            {DAYS.some((d) => hours[d.key].enabled) ? (
              <div className="flex flex-wrap gap-2">
                {DAYS.filter((d) => hours[d.key].enabled).map((d) => (
                  <span
                    key={d.key}
                    className="rounded-full border border-border bg-surface px-3 py-1.5 text-caption-label text-on-surface"
                  >
                    {d.label}: {hours[d.key].start} – {hours[d.key].end}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-body-sm text-on-surface-variant">No working hours set yet.</p>
            )}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}

const inputClass =
  'w-full rounded-md border border-border bg-surface px-3 py-2 text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/50';

function Field({ label, children, full }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <label className="mb-1 block text-body-sm font-medium text-on-surface-variant">{label}</label>
      {children}
    </div>
  );
}

function StatCard({ label, value, icon, tone = 'primary' }) {
  const toneClasses = {
    primary: 'bg-primary/10 text-primary',
    warning: 'bg-warning/15 text-warning',
    secondary: 'bg-secondary/15 text-secondary',
  };
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface-container p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-caption-label uppercase text-on-surface-variant">{label}</p>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
          <span className="material-symbols-outlined text-[18px]">{icon}</span>
        </div>
      </div>
      <span className="text-stat-number text-on-surface">{value}</span>
    </div>
  );
}
