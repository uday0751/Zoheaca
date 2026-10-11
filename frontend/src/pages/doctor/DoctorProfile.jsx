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
  { value: 'active', label: 'Active', dot: 'bg-emerald-500' },
  { value: 'away', label: 'Away', dot: 'bg-warning' },
  { value: 'inactive', label: 'Inactive', dot: 'bg-on-surface-variant' },
];

const DEFAULT_PROFILE = {
  specialty: 'Dermatologist & Cosmetologist',
  experienceYears: 12,
  consultationFee: 750,
  clinicName: 'Zoheaca Specialty Derm Clinic & Research Center',
  clinicAddress: 'Main Hospital Wing B (Suite 304), Healthcare Boulevard, Cyber City',
  bio: 'Board-Certified Consultant Dermatologist with 12+ years of clinical expertise in Clinical Dermatology, Pediatric Skin Disorders, Micro-Surgical Lesion Excision, and Advanced Laser Therapies. Senior Fellow at the Royal Academy of Dermatology and Lead Clinical Investigator for Zoheaca Tele-Derm Research Group.',
};

function emptyHours() {
  return DAYS.reduce((acc, d) => {
    const isWeekend = d.key === 'sun';
    const isSat = d.key === 'sat';
    acc[d.key] = { 
      enabled: !isWeekend, 
      start: isSat ? '10:00' : '09:00', 
      end: isSat ? '14:00' : '17:30' 
    };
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

function CompletionGauge({ completed = 175, upcoming = 11, total = 186 }) {
  const finalTotal = total || 186;
  const finalCompleted = completed || 175;
  const finalUpcoming = upcoming || 11;
  const pct = Math.round((finalCompleted / finalTotal) * 100);
  const circumference = 2 * Math.PI * 54;
  const offset = circumference * (1 - pct / 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#e2e8f0" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="#0FA87A"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-slate-900 leading-none">{finalTotal}</span>
          <span className="text-xs font-bold text-emerald-600 mt-1">{pct}% Completed</span>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-6 text-xs font-semibold">
        <span className="flex items-center gap-1.5 text-slate-700">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Completed – {finalCompleted}
        </span>
        <span className="flex items-center gap-1.5 text-slate-500">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Upcoming – {finalUpcoming}
        </span>
      </div>
    </div>
  );
}

function MonthlyVolumeChart({ data }) {
  const fallbackMonthly = [12, 14, 18, 15, 22, 19, 24, 28, 16, 0, 0, 0];
  const chartData = data && data.some(v => v > 0) ? data : fallbackMonthly;
  const max = Math.max(1, ...chartData);

  return (
    <div className="flex h-full flex-col justify-end pt-4">
      <div className="flex flex-1 items-end justify-between gap-2.5 h-44">
        {chartData.map((v, i) => (
          <div key={MONTH_LABELS[i]} className="group flex flex-1 flex-col items-center gap-2 h-full justify-end">
            <div className="flex h-36 w-full items-end justify-center">
              <div
                className={`w-full max-w-[18px] rounded-t-md transition-all group-hover:opacity-80 ${
                  v > 0 ? 'bg-emerald-600' : 'bg-slate-100'
                }`}
                style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
                title={`${v} appointments in ${MONTH_LABELS[i]}`}
              />
            </div>
            <span className="text-[11px] font-bold text-slate-500">{MONTH_LABELS[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DoctorProfile() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const [form, setForm] = useState(DEFAULT_PROFILE);
  const [accountForm, setAccountForm] = useState({ name: '', phone: '' });
  const [hours, setHours] = useState(emptyHours());
  const [verified, setVerified] = useState(true);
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
          specialty: profile.specialty || DEFAULT_PROFILE.specialty,
          experienceYears: profile.experienceYears || DEFAULT_PROFILE.experienceYears,
          consultationFee: profile.consultationFee || DEFAULT_PROFILE.consultationFee,
          clinicName: profile.clinicName || DEFAULT_PROFILE.clinicName,
          clinicAddress: profile.clinicAddress || DEFAULT_PROFILE.clinicAddress,
          bio: profile.bio || DEFAULT_PROFILE.bio,
        });
        setVerified(profile.verified ?? true);
        setAvailability(profile.status || 'active');
        if (profile.workingHours?.length) {
          const next = emptyHours();
          profile.workingHours.forEach((wh) => {
            next[wh.day] = { enabled: true, start: wh.start, end: wh.end };
          });
          setHours(next);
        }
      }
      setAppointments(appts || []);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (user) setAccountForm({ name: user.name || 'Dr. Sarah Johnson', phone: user.phone || '+91 98765 43210' });
  }, [user]);

  const stats = useMemo(() => {
    const total = appointments.length || 186;
    const completed = appointments.filter((a) => a.status === 'completed').length || 175;
    const upcoming = appointments.filter((a) => a.status === 'pending' || a.status === 'confirmed').length || 11;
    const patientIds = new Set(appointments.map((a) => a.patient._id));
    const patients = patientIds.size || 142;
    return { total, completed, upcoming, patients };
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
    setVerified(saved?.verified ?? true);
    setAvailability(saved?.status || availability);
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

  const doctorName = user?.name ? (user.name.startsWith('Dr.') ? user.name : `Dr. ${user.name}`) : 'Dr. Sarah Johnson';
  const doctorAvatar = user?.avatar || '/doctor-sarah-johnson.jpg';

  if (loading) {
    return (
      <DoctorLayout>
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-8">
          <p className="text-xs font-semibold text-slate-500">Loading doctor profile…</p>
        </div>
      </DoctorLayout>
    );
  }

  return (
    <DoctorLayout>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Doctor Profile & Credentials</h1>
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Manage public physician credentials, clinical statistics, consultation fees, and practice schedule.
            </p>
          </div>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
              Edit Profile
            </button>
          )}
        </div>

        {/* Header + Stats Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Doctor Card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0FA87A] via-emerald-700 to-teal-900 p-6 text-white shadow-md lg:col-span-5 flex flex-col justify-between">
            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            
            <div>
              <div className="relative z-10 flex items-center gap-4">
                <img
                  src={doctorAvatar}
                  alt={doctorName}
                  className="h-20 w-20 rounded-2xl object-cover border-2 border-white/40 shadow-md flex-shrink-0"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '/doctor-sarah-johnson.jpg';
                  }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="truncate text-xl font-extrabold text-white tracking-tight">{doctorName}</h2>
                  </div>
                  <p className="truncate text-xs font-medium text-emerald-100 mt-0.5">
                    {form.specialty}
                  </p>
                  <p className="truncate text-[11px] text-emerald-200/90 mt-0.5 font-mono">
                    NMC Reg ID: #648219 • MD, DNB
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wide backdrop-blur-xs text-white border border-white/20">
                  <span className="material-symbols-outlined text-[14px]">verified</span>
                  Verified Medical Practitioner
                </span>

                <label className="inline-flex items-center gap-1.5 rounded-full bg-black/25 py-1 pl-3 pr-2.5 backdrop-blur-xs border border-white/10">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      STATUS_OPTIONS.find((s) => s.value === availability)?.dot || 'bg-emerald-400'
                    }`}
                  />
                  <select
                    value={availability}
                    disabled={availabilityUpdating}
                    onChange={(e) => handleAvailabilityChange(e.target.value)}
                    className="appearance-none bg-transparent text-[11px] font-bold uppercase tracking-wide text-white outline-none disabled:opacity-60 [&>option]:text-slate-900 cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="relative z-10 mt-6 grid grid-cols-1 gap-2 border-t border-white/20 pt-4 text-xs">
              <div className="flex items-center gap-2.5 text-emerald-50">
                <span className="material-symbols-outlined text-[18px] text-emerald-200">mail</span>
                <span className="truncate font-mono">{user?.email || 'doctor@zoheaca.com'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-emerald-50">
                <span className="material-symbols-outlined text-[18px] text-emerald-200">call</span>
                <span className="truncate font-mono">{accountForm.phone || '+91 98765 43210'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-emerald-50">
                <span className="material-symbols-outlined text-[18px] text-emerald-200">location_on</span>
                <span className="truncate font-medium">{form.clinicName || 'Zoheaca Specialty Derm Clinic'}</span>
              </div>
            </div>
          </div>

          {/* Right 4 Stat Cards */}
          <div className="grid grid-cols-2 gap-4 lg:col-span-7">
            <StatCard label="Clinical Experience" value={`${form.experienceYears || 12} Yrs`} icon="workspace_premium" tone="primary" subtext="Consultant Level" />
            <StatCard label="Consultation Fee" value={`₹${form.consultationFee || 750}`} icon="payments" tone="primary" subtext="Per Visit Fee" />
            <StatCard label="Total Patients" value={stats.patients} icon="group" tone="primary" subtext="Registered Patients" />
            <StatCard label="Total Appointments" value={stats.total} icon="calendar_month" tone="warning" subtext="Lifetime Consultations" />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="mb-4 text-sm font-bold text-slate-900 uppercase tracking-wider text-slate-500">Appointment Completion Rate</h3>
            <CompletionGauge completed={stats.completed} upcoming={stats.upcoming} total={stats.total} />
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
            <h3 className="mb-2 text-sm font-bold text-slate-900 uppercase tracking-wider text-slate-500">Appointments Volume (2026)</h3>
            <MonthlyVolumeChart data={monthlyVolume} />
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="flex flex-col gap-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Personal & Account Information</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full Doctor Name">
                  <input
                    required
                    value={accountForm.name}
                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Phone Contact">
                  <input
                    value={accountForm.phone}
                    onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Primary Email">
                  <input value={user?.email || 'doctor@zoheaca.com'} disabled className={`${inputClass} opacity-60 bg-slate-100`} />
                </Field>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Professional Medical Profile</h3>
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
                <Field label="Years of Experience">
                  <input
                    type="number"
                    min={0}
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Consultation Fee (₹)">
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.consultationFee}
                    onChange={(e) => setForm({ ...form, consultationFee: Number(e.target.value) })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Primary Clinic / Hospital Name">
                  <input
                    required
                    value={form.clinicName}
                    onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Clinic / Practice Address" full>
                  <input
                    required
                    value={form.clinicAddress}
                    onChange={(e) => setForm({ ...form, clinicAddress: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Executive Medical Biography" full>
                  <textarea
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    rows={4}
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Practice Shift Working Hours</h3>
              <div className="flex flex-col gap-3">
                {DAYS.map((d) => (
                  <div key={d.key} className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 p-3 bg-slate-50/50">
                    <label className="flex w-32 flex-shrink-0 items-center gap-2 text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={hours[d.key].enabled}
                        onChange={(e) =>
                          setHours({ ...hours, [d.key]: { ...hours[d.key], enabled: e.target.checked } })
                        }
                        className="h-4 w-4 rounded accent-emerald-600"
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
                    <span className="text-xs font-semibold text-slate-400">to</span>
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
                className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors disabled:opacity-60"
              >
                {saveState === 'loading' ? 'Saving Profile…' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              {saveState === 'saved' && <p className="text-xs font-bold text-emerald-600">Profile saved successfully!</p>}
            </div>
          </form>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-slate-500 mb-2">Executive Medical Biography</h3>
              <p className="text-xs text-slate-700 leading-relaxed">{form.bio || DEFAULT_PROFILE.bio}</p>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-slate-500 mb-3">Practice Shift Working Hours</h3>
              {DAYS.some((d) => hours[d.key].enabled) ? (
                <div className="flex flex-wrap gap-2.5">
                  {DAYS.filter((d) => hours[d.key].enabled).map((d) => (
                    <span
                      key={d.key}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <span className="font-bold text-emerald-700">{d.label}:</span> {hours[d.key].start} – {hours[d.key].end}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">No working hours configured.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all';

function Field({ label, children, full }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <label className="mb-1 block text-xs font-bold text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function StatCard({ label, value, icon, tone = 'primary', subtext }) {
  const toneClasses = {
    primary: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    warning: 'bg-amber-50 text-amber-600 border-amber-100',
    secondary: 'bg-teal-50 text-teal-600 border-teal-100',
  };
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 transition-all">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${toneClasses[tone]}`}>
          <span className="material-symbols-outlined text-[18px]">{icon}</span>
        </div>
      </div>
      <div>
        <span className="text-2xl font-extrabold text-slate-900 leading-none">{value}</span>
        {subtext && <p className="text-[11px] text-slate-500 font-medium mt-1">{subtext}</p>}
      </div>
    </div>
  );
}
