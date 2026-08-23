import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { myAppointments, updateAppointmentStatus } from '../../api/appointments';
import PatientLayout from './PatientLayout';

const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const ROW_HEIGHT = 64;
const DEFAULT_DURATION_MIN = 45;

const STATUS_STYLE = {
  pending: { block: 'bg-warning/15 border-warning', dot: 'bg-warning', text: 'text-warning' },
  confirmed: { block: 'bg-secondary/15 border-secondary', dot: 'bg-secondary', text: 'text-secondary' },
  completed: { block: 'bg-primary/15 border-primary', dot: 'bg-primary', text: 'text-primary' },
  rejected: { block: 'bg-destructive/10 border-destructive', dot: 'bg-destructive', text: 'text-destructive' },
  cancelled: { block: 'bg-destructive/10 border-destructive', dot: 'bg-destructive', text: 'text-destructive' },
};

function pad(n) {
  return String(n).padStart(2, '0');
}
function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}
function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
function addMonths(date, n) {
  return new Date(date.getFullYear(), date.getMonth() + n, 1);
}
function parseApptDate(appt) {
  const parts = (appt.date || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}
function parseTime(timeSlot) {
  const [h, m] = (timeSlot || '0:0').split(':').map(Number);
  return { h: Number.isNaN(h) ? 0 : h, m: Number.isNaN(m) ? 0 : m };
}
function initials(name) {
  return (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
function formatMonthDay(date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function MyAppointments() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [historyView, setHistoryView] = useState(false);
  const [doctorFilter, setDoctorFilter] = useState(null);
  const [selected, setSelected] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = async () => {
    setLoading(true);
    const data = await myAppointments();
    setAppointments(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const appointmentsByDay = useMemo(() => {
    const map = new Map();
    appointments.forEach((appt) => {
      const d = parseApptDate(appt);
      if (!d) return;
      const key = dateKey(d);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(appt);
    });
    return map;
  }, [appointments]);

  const doctors = useMemo(() => {
    const map = new Map();
    appointments.forEach((appt) => {
      const id = appt.doctor?._id || appt.doctor?.id;
      if (!id) return;
      if (!map.has(id)) map.set(id, { id, name: appt.doctor.name, email: appt.doctor.email, count: 0 });
      map.get(id).count += 1;
    });
    return Array.from(map.values());
  }, [appointments]);

  const stats = useMemo(() => {
    const total = appointments.length;
    const upcoming = appointments.filter((a) => a.status === 'pending' || a.status === 'confirmed').length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const next = appointments
      .filter((a) => (a.status === 'pending' || a.status === 'confirmed') && parseApptDate(a) && parseApptDate(a) >= today)
      .sort((a, b) => `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`))[0];
    return { total, upcoming, completed, next };
  }, [appointments]);

  const monthMatrix = useMemo(() => {
    const start = startOfWeek(monthCursor);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [monthCursor]);

  const todayKey = dateKey(new Date());

  const goToday = () => {
    const now = new Date();
    setWeekStart(startOfWeek(now));
    setMonthCursor(startOfMonth(now));
  };

  const jumpToDate = (date) => {
    setWeekStart(startOfWeek(date));
    setMonthCursor(startOfMonth(date));
  };

  const handleCancel = async (id) => {
    setCancelling(true);
    await updateAppointmentStatus(id, 'cancelled');
    await load();
    setCancelling(false);
    setSelected(null);
  };

  const currentTimeTop = useMemo(() => {
    const now = new Date();
    if (dateKey(startOfWeek(now)) !== dateKey(weekStart)) return null;
    const minutes = now.getHours() * 60 + now.getMinutes() - HOURS[0] * 60;
    if (minutes < 0 || minutes > (HOURS.length - 1) * 60) return null;
    return { top: (minutes / 60) * ROW_HEIGHT, dayIndex: now.getDay() };
  }, [weekStart]);

  return (
    <PatientLayout>
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-8 p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-h1-mobile text-on-background">My Appointments</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setHistoryView((v) => !v)}
              className="flex items-center gap-1 text-body-sm font-medium text-on-surface-variant transition-colors hover:text-on-surface"
            >
              {historyView ? 'Back to calendar' : 'Appointments history'}
              <span className="material-symbols-outlined text-[20px]">
                {historyView ? 'calendar_month' : 'list_alt'}
              </span>
            </button>
            <button
              onClick={() => navigate('/patient')}
              className="flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 font-medium text-on-primary shadow-sm transition-all hover:bg-primary/90"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              New Appointment
            </button>
          </div>
        </div>

        {historyView ? (
          <div className="flex flex-col gap-4">
            {loading ? (
              <p className="text-body-sm text-on-surface-variant">Loading…</p>
            ) : appointments.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant">No appointments yet.</p>
            ) : (
              appointments.map((appt) => {
                const style = STATUS_STYLE[appt.status] || STATUS_STYLE.pending;
                return (
                  <button
                    key={appt._id}
                    onClick={() => setSelected(appt)}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-container p-5 text-left transition-colors hover:border-primary/40"
                  >
                    <div>
                      <h2 className="font-medium text-on-surface">{appt.doctor.name}</h2>
                      <p className="text-body-sm text-on-surface-variant">
                        {appt.date} at {appt.timeSlot}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium capitalize ${style.block} ${style.text}`}>
                      {appt.status}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Main content */}
            <div className="flex flex-col gap-8 lg:col-span-8 xl:col-span-9">
              {/* Bento: profile + stats */}
              <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-12">
                <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-on-primary shadow-sm md:col-span-5 lg:col-span-4">
                  <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
                  <div className="relative z-10 flex h-full flex-col justify-between gap-6">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-white/20 text-lg font-semibold">
                        {initials(user?.name)}
                      </div>
                      <div>
                        <h2 className="text-h3 text-on-primary">{user?.name}</h2>
                        <p className="text-body-sm text-on-primary/80">Patient account</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 border-t border-white/20 pt-4">
                      <div>
                        <p className="mb-1 text-caption-label uppercase text-on-primary/70">Total</p>
                        <p className="text-h3">{stats.total}</p>
                      </div>
                      <div>
                        <p className="mb-1 text-caption-label uppercase text-on-primary/70">Upcoming</p>
                        <p className="text-h3">{stats.upcoming}</p>
                      </div>
                      <div>
                        <p className="mb-1 text-caption-label uppercase text-on-primary/70">Done</p>
                        <p className="text-h3">{stats.completed}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm md:col-span-7 lg:col-span-8">
                  <div className="grid h-full grid-cols-1 content-center gap-x-4 gap-y-6 sm:grid-cols-3">
                    <div>
                      <p className="mb-2 text-caption-label uppercase text-on-surface-variant">Email</p>
                      <p className="truncate font-medium text-on-surface">{user?.email}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-caption-label uppercase text-on-surface-variant">Role</p>
                      <p className="font-medium capitalize text-on-surface">{user?.role}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-caption-label uppercase text-on-surface-variant">Doctors seen</p>
                      <p className="font-medium text-on-surface">{doctors.length}</p>
                    </div>
                    <div className="sm:col-span-3">
                      <p className="mb-2 text-caption-label uppercase text-on-surface-variant">Next appointment</p>
                      <p className="font-medium text-on-surface">
                        {stats.next
                          ? `${stats.next.doctor.name} • ${stats.next.date} at ${stats.next.timeSlot}`
                          : 'Nothing scheduled'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Weekly schedule */}
              <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-container shadow-sm">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setWeekStart((w) => addDays(w, -7))}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    <button
                      onClick={() => setWeekStart((w) => addDays(w, 7))}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                    <span className="ml-2 text-body-sm font-medium text-on-surface">
                      {formatMonthDay(weekDates[0])} – {formatMonthDay(weekDates[6])}
                    </span>
                  </div>
                  <button
                    onClick={goToday}
                    className="rounded-lg border border-border px-3 py-1 text-caption-label text-on-surface-variant transition-colors hover:border-primary/50 hover:text-on-surface"
                  >
                    Today
                  </button>
                </div>

                <div className="grid grid-cols-8 border-b border-border bg-background/40">
                  <div className="flex items-center justify-center border-r border-border p-4">
                    <span className="material-symbols-outlined text-on-surface-variant">schedule</span>
                  </div>
                  {weekDates.map((d, i) => {
                    const isToday = dateKey(d) === todayKey;
                    return (
                      <div
                        key={i}
                        className={`cursor-pointer border-r border-border p-4 text-center transition-colors last:border-r-0 hover:bg-surface-container-high ${
                          isToday ? 'border-b-2 border-b-primary bg-primary/5' : ''
                        }`}
                        onClick={() => jumpToDate(d)}
                      >
                        <p className={`text-h3 ${isToday ? 'text-primary' : 'text-on-surface'}`}>{d.getDate()}</p>
                        <p className={`mt-1 text-caption-label uppercase ${isToday ? 'text-primary' : 'text-on-surface-variant'}`}>
                          {DAY_LABELS[i].slice(0, 3)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="relative overflow-y-auto" style={{ height: ROW_HEIGHT * HOURS.length }}>
                  <div className="absolute inset-0 grid grid-cols-8">
                    <div className="flex flex-col border-r border-border">
                      {HOURS.map((h) => (
                        <div key={h} className="flex items-center justify-center border-b border-border" style={{ height: ROW_HEIGHT }}>
                          <span className="text-caption-label text-on-surface-variant">{h}:00</span>
                        </div>
                      ))}
                    </div>
                    {weekDates.map((d, i) => (
                      <div key={i} className="flex flex-col border-r border-border last:border-r-0">
                        {HOURS.map((h) => (
                          <div key={h} className="border-b border-border" style={{ height: ROW_HEIGHT }} />
                        ))}
                      </div>
                    ))}
                  </div>

                  {currentTimeTop && (
                    <div
                      className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                      style={{ top: currentTimeTop.top }}
                    >
                      <div style={{ width: `${100 / 8}%` }} />
                      <div className="relative border-t-2 border-dashed border-primary" style={{ width: `${(100 / 8) * 7}%` }}>
                        <div className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-primary ring-4 ring-primary/20" />
                      </div>
                    </div>
                  )}

                  {weekDates.map((d, dayIndex) => {
                    const key = dateKey(d);
                    const dayAppointments = (appointmentsByDay.get(key) || []).filter(
                      (a) => !doctorFilter || (a.doctor._id || a.doctor.id) === doctorFilter
                    );
                    return dayAppointments.map((appt) => {
                      const { h, m } = parseTime(appt.timeSlot);
                      const startMin = h * 60 + m - HOURS[0] * 60;
                      if (startMin < 0 || startMin > (HOURS.length - 1) * 60) return null;
                      const top = (startMin / 60) * ROW_HEIGHT;
                      const height = Math.max((DEFAULT_DURATION_MIN / 60) * ROW_HEIGHT, 40);
                      const style = STATUS_STYLE[appt.status] || STATUS_STYLE.pending;
                      return (
                        <div
                          key={appt._id}
                          className="absolute z-10 cursor-pointer p-1"
                          style={{
                            top,
                            height,
                            left: `${((dayIndex + 1) / 8) * 100}%`,
                            width: `${(1 / 8) * 100}%`,
                          }}
                          onClick={() => setSelected(appt)}
                        >
                          <div
                            className={`h-full overflow-hidden rounded-md border-l-4 p-2 shadow-sm transition-all hover:scale-[1.02] hover:shadow-md ${style.block}`}
                          >
                            <p className="truncate text-body-sm font-semibold leading-tight text-on-surface">
                              {appt.doctor.name}
                            </p>
                            <p className="mt-0.5 truncate text-caption-label text-on-surface-variant">
                              {appt.timeSlot}
                            </p>
                          </div>
                        </div>
                      );
                    });
                  })}
                </div>
              </div>
            </div>

            {/* Right sidebar */}
            <div className="flex flex-col gap-6 lg:col-span-4 xl:col-span-3">
              <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <div className="mb-6 flex items-center justify-between">
                  <h3 className="text-h3 text-on-surface">
                    {MONTH_LABELS[monthCursor.getMonth()]} {monthCursor.getFullYear()}
                  </h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setMonthCursor((m) => addMonths(m, -1))}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-primary transition-colors hover:bg-primary/10"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    <button
                      onClick={() => setMonthCursor((m) => addMonths(m, 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-high text-primary transition-colors hover:bg-primary/10"
                    >
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                </div>
                <div className="mb-2 grid grid-cols-7 gap-1 text-center">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <span key={d} className="text-caption-label text-on-surface-variant/60">
                      {d}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-x-1 gap-y-2 text-center text-body-sm">
                  {monthMatrix.map((d, i) => {
                    const inMonth = d.getMonth() === monthCursor.getMonth();
                    const key = dateKey(d);
                    const isToday = key === todayKey;
                    const inSelectedWeek = weekDates.some((wd) => dateKey(wd) === key);
                    const hasAppt = appointmentsByDay.has(key);
                    return (
                      <button
                        key={i}
                        onClick={() => jumpToDate(d)}
                        className={`relative rounded-md py-1 transition-colors ${
                          !inMonth ? 'text-on-surface-variant/30' : isToday ? 'bg-primary text-on-primary shadow-sm' : inSelectedWeek ? 'bg-surface-container-high text-on-surface' : 'text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {d.getDate()}
                        {hasAppt && !isToday && (
                          <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-1 flex-col rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <div className="mb-6 flex items-center justify-between">
                  <h3 className="text-h3 text-on-surface">Doctors</h3>
                  {doctorFilter && (
                    <button
                      onClick={() => setDoctorFilter(null)}
                      className="text-caption-label text-primary hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {doctors.length === 0 ? (
                  <p className="text-body-sm text-on-surface-variant">No doctors yet.</p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {doctors.map((doc) => (
                      <button
                        key={doc.id}
                        onClick={() => setDoctorFilter((f) => (f === doc.id ? null : doc.id))}
                        className={`-mx-2 flex items-center gap-4 rounded-xl p-2 text-left transition-colors hover:bg-surface-container-high ${
                          doctorFilter === doc.id ? 'bg-surface-container-high' : ''
                        }`}
                      >
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-caption-label font-semibold text-primary">
                          {initials(doc.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-on-surface">{doc.name}</p>
                          <p className="mt-0.5 text-caption-label uppercase text-on-surface-variant">
                            {doc.count} appointment{doc.count === 1 ? '' : 's'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => navigate('/patient')}
                className="group relative overflow-hidden rounded-2xl bg-surface-container-high p-6 text-left shadow-sm"
              >
                <div className="absolute -bottom-8 -right-8 h-32 w-32 rounded-full bg-primary/10 blur-xl transition-colors group-hover:bg-primary/20" />
                <div className="relative z-10 w-2/3">
                  <h3 className="mb-4 text-h3 leading-tight text-on-surface">Book a new appointment</h3>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-md transition-all group-hover:translate-x-1">
                    <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-surface-container p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-h3 text-on-surface">{selected.doctor.name}</h2>
                <p className="text-body-sm text-on-surface-variant">{selected.doctor.email}</p>
              </div>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-1 text-[11px] font-medium capitalize ${
                  (STATUS_STYLE[selected.status] || STATUS_STYLE.pending).block
                } ${(STATUS_STYLE[selected.status] || STATUS_STYLE.pending).text}`}
              >
                {selected.status}
              </span>
            </div>
            <div className="flex flex-col gap-2 text-body-sm text-on-surface-variant">
              <p>
                <span className="font-medium text-on-surface">Date:</span> {selected.date}
              </p>
              <p>
                <span className="font-medium text-on-surface">Time:</span> {selected.timeSlot}
              </p>
              {selected.notes && (
                <p>
                  <span className="font-medium text-on-surface">Notes:</span> {selected.notes}
                </p>
              )}
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setSelected(null)}
                className="flex-1 rounded-md border border-border px-4 py-2 text-body-sm font-medium text-on-surface-variant hover:bg-surface-container-high"
              >
                Close
              </button>
              {(selected.status === 'pending' || selected.status === 'confirmed') && (
                <button
                  onClick={() => handleCancel(selected._id)}
                  disabled={cancelling}
                  className="flex-1 rounded-md bg-destructive px-4 py-2 text-body-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                >
                  {cancelling ? 'Cancelling…' : 'Cancel appointment'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </PatientLayout>
  );
}
