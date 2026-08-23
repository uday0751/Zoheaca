import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { myAppointments, updateAppointmentStatus } from '../../api/appointments';
import DoctorLayout from './DoctorLayout';
import AppointmentDetailDrawer from './AppointmentDetailDrawer';

const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const ROW_HEIGHT = 72;
const DEFAULT_DURATION_MIN = 45;

const STATUS_STYLE = {
  pending: { block: 'bg-warning/15 border-warning', badge: 'bg-warning/15 text-warning', dot: 'bg-warning' },
  confirmed: { block: 'bg-secondary/15 border-secondary', badge: 'bg-secondary/15 text-secondary', dot: 'bg-secondary' },
  completed: { block: 'bg-primary/15 border-primary', badge: 'bg-primary/15 text-primary', dot: 'bg-primary' },
  rejected: { block: 'bg-destructive/10 border-destructive', badge: 'bg-destructive/10 text-destructive', dot: 'bg-destructive' },
  cancelled: { block: 'bg-destructive/10 border-destructive', badge: 'bg-destructive/10 text-destructive', dot: 'bg-destructive' },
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
function formatFullDate(date) {
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}
function formatMonthDay(date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function DoctorAppointments() {
  const { user } = useSelector((state) => state.auth);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('day');
  const [cursor, setCursor] = useState(() => new Date());
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    const data = await myAppointments();
    setAppointments(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const weekStart = useMemo(() => startOfWeek(cursor), [cursor]);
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
    map.forEach((list) => list.sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)));
    return map;
  }, [appointments]);

  const todayKey = dateKey(new Date());
  const cursorKey = dateKey(cursor);

  const dayAppointments = appointmentsByDay.get(cursorKey) || [];

  const stats = useMemo(() => {
    const today = appointmentsByDay.get(todayKey) || [];
    const pending = appointments.filter((a) => a.status === 'pending').length;
    const confirmed = appointments.filter((a) => a.status === 'confirmed').length;
    return { today: today.length, pending, confirmed, total: appointments.length };
  }, [appointments, appointmentsByDay, todayKey]);

  const monthMatrix = useMemo(() => {
    const start = startOfWeek(monthCursor);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [monthCursor]);

  const upcomingList = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return appointments
      .filter((a) => (a.status === 'pending' || a.status === 'confirmed') && parseApptDate(a) && parseApptDate(a) >= today)
      .sort((a, b) => `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`))
      .slice(0, 6);
  }, [appointments]);

  const goToday = () => {
    const now = new Date();
    setCursor(now);
    setMonthCursor(startOfMonth(now));
  };

  const jumpToDate = (date) => {
    setCursor(date);
    setMonthCursor(startOfMonth(date));
    setView((v) => (v === 'month' ? 'day' : v));
  };

  const step = (n) => {
    if (view === 'week') setCursor((c) => addDays(c, 7 * n));
    else if (view === 'month') setMonthCursor((m) => addMonths(m, n));
    else setCursor((c) => addDays(c, n));
  };

  const handleStatus = async (id, status) => {
    await updateAppointmentStatus(id, status);
    await load();
    setSelected(null);
  };

  const handleAppointmentUpdated = (updated) => {
    setAppointments((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
    setSelected(updated);
  };

  const currentTimeTop = useMemo(() => {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes() - HOURS[0] * 60;
    if (minutes < 0 || minutes > (HOURS.length - 1) * 60) return null;
    return (minutes / 60) * ROW_HEIGHT;
  }, []);

  const headerLabel =
    view === 'month'
      ? `${MONTH_LABELS[monthCursor.getMonth()]} ${monthCursor.getFullYear()}`
      : view === 'week'
      ? `${formatMonthDay(weekDates[0])} – ${formatMonthDay(weekDates[6])}`
      : formatFullDate(cursor);

  return (
    <DoctorLayout>
      <div className="flex flex-col">
        {/* Sub-header: calendar navigation & controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-8 py-6">
          <div className="flex flex-wrap items-center gap-6">
            <h1 className="text-h1-mobile text-on-background">Calendar</h1>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-container px-3 py-2">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => step(-1)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant transition-colors hover:bg-surface-container-high"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>
                <button
                  onClick={() => step(1)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant transition-colors hover:bg-surface-container-high"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </div>
              <span className="min-w-[180px] text-body-sm font-semibold text-on-surface">{headerLabel}</span>
              <button
                onClick={goToday}
                className="rounded-full bg-primary/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary transition-colors hover:bg-primary/25"
              >
                Today
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex rounded-xl border border-border bg-surface-container p-1">
              {['day', 'week', 'month'].map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`rounded-lg px-5 py-2 text-body-sm font-medium capitalize transition-all ${
                    view === v ? 'bg-surface-container-high text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-body-sm text-on-surface-variant">Loading calendar…</p>
        ) : (
          <div className="flex flex-1 gap-6 p-8">
            {/* Main calendar column */}
            <div className="flex flex-1 flex-col gap-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <MiniStat label="Today" value={stats.today} icon="today" />
                <MiniStat label="Follow Up" value={stats.pending} icon="assignment_late" tone="warning" />
                <MiniStat label="Confirmed" value={stats.confirmed} icon="event_available" tone="secondary" />
                <MiniStat label="Total" value={stats.total} icon="calendar_month" />
              </div>

              {view === 'month' ? (
                <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-container shadow-sm">
                  <div className="grid grid-cols-7 border-b border-border bg-background/40">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="border-r border-border py-3 text-center text-caption-label uppercase text-on-surface-variant last:border-r-0">
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid flex-1 grid-cols-7 grid-rows-6">
                    {monthMatrix.map((d, i) => {
                      const inMonth = d.getMonth() === monthCursor.getMonth();
                      const key = dateKey(d);
                      const isToday = key === todayKey;
                      const dayAppts = appointmentsByDay.get(key) || [];
                      return (
                        <button
                          key={i}
                          onClick={() => jumpToDate(d)}
                          className={`flex min-h-[110px] flex-col items-start gap-1 border-b border-r border-border p-2 text-left transition-colors last:border-r-0 hover:bg-surface-container-high ${
                            !inMonth ? 'opacity-40' : ''
                          }`}
                        >
                          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-body-sm ${isToday ? 'bg-primary text-on-primary' : 'text-on-surface'}`}>
                            {d.getDate()}
                          </span>
                          <div className="flex w-full flex-col gap-1">
                            {dayAppts.slice(0, 2).map((a) => (
                              <span
                                key={a._id}
                                className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${(STATUS_STYLE[a.status] || STATUS_STYLE.pending).badge}`}
                              >
                                {a.timeSlot} {a.patient.name}
                              </span>
                            ))}
                            {dayAppts.length > 2 && (
                              <span className="text-[10px] text-on-surface-variant">+{dayAppts.length - 2} more</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : view === 'week' ? (
                <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-container shadow-sm">
                  <div className="grid grid-cols-8 border-b border-border bg-background/40">
                    <div className="flex items-center justify-center border-r border-border p-4">
                      <span className="material-symbols-outlined text-on-surface-variant">schedule</span>
                    </div>
                    {weekDates.map((d, i) => {
                      const isToday = dateKey(d) === todayKey;
                      return (
                        <div
                          key={i}
                          onClick={() => jumpToDate(d)}
                          className={`cursor-pointer border-r border-border p-4 text-center transition-colors last:border-r-0 hover:bg-surface-container-high ${
                            isToday ? 'border-b-2 border-b-primary bg-primary/5' : ''
                          }`}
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
                          <div key={h} className="flex items-start justify-center border-b border-border pt-2" style={{ height: ROW_HEIGHT }}>
                            <span className="text-caption-label text-on-surface-variant">{h > 12 ? h - 12 : h}:00 {h >= 12 ? 'PM' : 'AM'}</span>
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
                    {weekDates.map((d, dayIndex) => {
                      const key = dateKey(d);
                      const list = appointmentsByDay.get(key) || [];
                      return list.map((appt) => {
                        const { h, m } = parseTime(appt.timeSlot);
                        const startMin = h * 60 + m - HOURS[0] * 60;
                        if (startMin < 0 || startMin > (HOURS.length - 1) * 60) return null;
                        const top = (startMin / 60) * ROW_HEIGHT;
                        const height = Math.max((DEFAULT_DURATION_MIN / 60) * ROW_HEIGHT, 44);
                        const style = STATUS_STYLE[appt.status] || STATUS_STYLE.pending;
                        return (
                          <div
                            key={appt._id}
                            className="absolute z-10 cursor-pointer p-1"
                            style={{ top, height, left: `${((dayIndex + 1) / 8) * 100}%`, width: `${(1 / 8) * 100}%` }}
                            onClick={() => setSelected(appt)}
                          >
                            <div className={`h-full overflow-hidden rounded-md border-l-4 p-2 shadow-sm transition-all hover:scale-[1.02] hover:shadow-md ${style.block}`}>
                              <p className="truncate text-body-sm font-semibold leading-tight text-on-surface">{appt.patient.name}</p>
                              <p className="mt-0.5 truncate text-caption-label text-on-surface-variant">{appt.timeSlot}</p>
                            </div>
                          </div>
                        );
                      });
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-container shadow-sm">
                  <div className="relative overflow-y-auto" style={{ height: ROW_HEIGHT * HOURS.length }}>
                    <div className="absolute inset-0 flex">
                      <div className="flex w-24 flex-shrink-0 flex-col border-r border-border">
                        {HOURS.map((h) => (
                          <div key={h} className="flex items-start justify-center border-b border-border pt-2" style={{ height: ROW_HEIGHT }}>
                            <span className="text-caption-label font-semibold text-on-surface-variant">
                              {h > 12 ? h - 12 : h}:00 {h >= 12 ? 'PM' : 'AM'}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="relative flex-1">
                        {HOURS.map((h) => (
                          <div key={h} className="border-b border-border" style={{ height: ROW_HEIGHT }} />
                        ))}
                        {cursorKey === todayKey && currentTimeTop !== null && (
                          <div className="pointer-events-none absolute left-0 right-0 z-20 flex items-center" style={{ top: currentTimeTop }}>
                            <div className="relative w-full border-t-2 border-dashed border-primary">
                              <div className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-primary ring-4 ring-primary/20" />
                            </div>
                          </div>
                        )}
                        {dayAppointments.length === 0 && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <p className="text-body-sm text-on-surface-variant">Nothing scheduled for this day.</p>
                          </div>
                        )}
                        {dayAppointments.map((appt) => {
                          const { h, m } = parseTime(appt.timeSlot);
                          const startMin = h * 60 + m - HOURS[0] * 60;
                          if (startMin < 0 || startMin > (HOURS.length - 1) * 60) return null;
                          const top = (startMin / 60) * ROW_HEIGHT;
                          const height = Math.max((DEFAULT_DURATION_MIN / 60) * ROW_HEIGHT, 56);
                          const style = STATUS_STYLE[appt.status] || STATUS_STYLE.pending;
                          return (
                            <div
                              key={appt._id}
                              className="absolute left-3 right-3 z-10 cursor-pointer"
                              style={{ top, height }}
                              onClick={() => setSelected(appt)}
                            >
                              <div className={`flex h-full flex-col justify-center overflow-hidden rounded-xl border-l-4 p-3 shadow-sm transition-all hover:scale-[1.01] hover:shadow-md ${style.block}`}>
                                <div className="flex items-center justify-between">
                                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style.badge}`}>
                                    {appt.status}
                                  </span>
                                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant">more_vert</span>
                                </div>
                                <p className="mt-1 truncate font-semibold text-on-surface">{appt.patient.name}</p>
                                <p className="truncate text-caption-label text-on-surface-variant">
                                  {appt.timeSlot} · Clinic Visit
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right sidebar */}
            <div className="flex w-[320px] flex-shrink-0 flex-col gap-6">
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
                    const isSelected = key === cursorKey;
                    const hasAppt = appointmentsByDay.has(key);
                    return (
                      <button
                        key={i}
                        onClick={() => jumpToDate(d)}
                        className={`relative rounded-md py-1 transition-colors ${
                          !inMonth
                            ? 'text-on-surface-variant/30'
                            : isSelected
                            ? 'bg-primary text-on-primary shadow-sm'
                            : isToday
                            ? 'border border-primary text-primary'
                            : 'text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {d.getDate()}
                        {hasAppt && !isSelected && (
                          <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-1 flex-col rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
                <h3 className="mb-6 text-h3 text-on-surface">Upcoming</h3>
                {upcomingList.length === 0 ? (
                  <p className="text-body-sm text-on-surface-variant">Nothing scheduled.</p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {upcomingList.map((appt) => {
                      const d = parseApptDate(appt);
                      const style = STATUS_STYLE[appt.status] || STATUS_STYLE.pending;
                      return (
                        <button
                          key={appt._id}
                          onClick={() => setSelected(appt)}
                          className="-mx-2 flex items-center gap-4 rounded-xl p-2 text-left transition-colors hover:bg-surface-container-high"
                        >
                          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-caption-label font-semibold text-primary">
                            {initials(appt.patient.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-on-surface">{appt.patient.name}</p>
                            <p className="mt-0.5 truncate text-caption-label text-on-surface-variant">
                              {d ? formatMonthDay(d) : appt.date} · {appt.timeSlot}
                            </p>
                          </div>
                          <span className={`h-2 w-2 flex-shrink-0 rounded-full ${style.dot}`} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <AppointmentDetailDrawer
          appointment={selected}
          patient={selected.patient}
          doctorUser={user}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatus}
          onUpdated={handleAppointmentUpdated}
        />
      )}
    </DoctorLayout>
  );
}

function MiniStat({ label, value, icon, tone = 'primary' }) {
  const toneClasses = {
    primary: 'bg-primary/10 text-primary',
    warning: 'bg-warning/15 text-warning',
    secondary: 'bg-secondary/15 text-secondary',
  };
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface-container p-4 shadow-sm">
      <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
        <span className="material-symbols-outlined text-[20px]">{icon}</span>
      </div>
      <div>
        <p className="text-stat-number text-on-surface">{value}</p>
        <p className="text-caption-label uppercase text-on-surface-variant">{label}</p>
      </div>
    </div>
  );
}
