import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getPatientDetail } from '../../api/patients';
import { updateAppointmentStatus } from '../../api/appointments';
import DoctorLayout from './DoctorLayout';
import AppointmentDetailDrawer from './AppointmentDetailDrawer';

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  completed: 'bg-teal-50 text-teal-700 border border-teal-200',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border border-slate-200',
};

function initials(name) {
  return (name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function calcAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age;
}

export default function DoctorPatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [actingId, setActingId] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await getPatientDetail(id);
      setPatient(data.patient);
      setAppointments(data.appointments);
    } catch {
      setError(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const stats = useMemo(() => {
    const total = appointments.length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    const upcoming = appointments.filter((a) => a.status === 'pending' || a.status === 'confirmed').length;
    const cancelled = appointments.filter((a) => a.status === 'cancelled' || a.status === 'rejected').length;
    return { total, completed, upcoming, cancelled };
  }, [appointments]);

  const age = calcAge(patient?.dob);

  const handleStatus = async (appointmentId, status) => {
    setActingId(appointmentId);
    await updateAppointmentStatus(appointmentId, status);
    await load();
    setActingId(null);
    setSelected(null);
  };

  const handleAppointmentUpdated = (updated) => {
    setAppointments((prev) => prev.map((a) => (a._id === updated._id ? updated : a)));
    setSelected(updated);
  };

  if (loading) {
    return (
      <DoctorLayout>
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-8">
          <p className="text-body-sm text-on-surface-variant">Loading patient…</p>
        </div>
      </DoctorLayout>
    );
  }

  if (error || !patient) {
    return (
      <DoctorLayout>
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-8">
          <button
            onClick={() => navigate('/doctor/patients')}
            className="flex w-fit items-center gap-1 text-body-sm text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Back to patients
          </button>
          <div className="rounded-2xl border border-border bg-surface-container p-10 text-center">
            <p className="text-body-sm text-on-surface-variant">
              This patient wasn't found, or you don't have any appointments with them.
            </p>
          </div>
        </div>
      </DoctorLayout>
    );
  }

  return (
    <DoctorLayout>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 p-8">
        <button
          onClick={() => navigate('/doctor/patients')}
          className="flex w-fit items-center gap-1 text-body-sm text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to patients
        </button>

        {/* Header */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0FA87A] via-emerald-700 to-teal-900 p-6 text-white shadow-md lg:col-span-5">
            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="relative z-10 flex items-center gap-4">
              <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-white/20 text-xl font-semibold">
                {initials(patient.name)}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-h2 text-white">{patient.name}</h1>
                <p className="text-body-sm text-emerald-100">
                  {patient.gender ? `${patient.gender.charAt(0).toUpperCase()}${patient.gender.slice(1)}` : 'Gender not set'}
                  {age !== null ? ` • ${age} yrs` : ''}
                </p>
              </div>
            </div>
            <div className="relative z-10 mt-6 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 text-body-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">mail</span>
                <span className="truncate">{patient.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">call</span>
                <span className="truncate">{patient.phone || 'No phone on file'}</span>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">location_on</span>
                <span className="truncate">{patient.address || 'No address on file'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-7">
            <StatCard label="Total Visits" value={stats.total} icon="calendar_month" />
            <StatCard label="Completed" value={stats.completed} icon="task_alt" />
            <StatCard label="Upcoming" value={stats.upcoming} icon="event_upcoming" tone="warning" />
            <StatCard label="Cancelled / Rejected" value={stats.cancelled} icon="cancel" tone="destructive" />
          </div>
        </div>

        {/* Appointment history */}
        <div className="flex flex-col rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
          <h2 className="mb-4 text-h3 text-on-surface">Appointment History</h2>
          {appointments.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">No appointments recorded.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {appointments.map((appt) => (
                <button
                  key={appt._id}
                  onClick={() => setSelected(appt)}
                  className={`flex flex-col gap-3 rounded-xl border-l-4 border border-border bg-surface p-4 text-left transition-colors hover:border-emerald-300 hover:bg-surface-container-high sm:flex-row sm:items-center sm:justify-between ${
                    appt.status === 'confirmed'
                      ? 'border-l-emerald-600'
                      : appt.status === 'completed'
                      ? 'border-l-teal-600'
                      : appt.status === 'pending'
                      ? 'border-l-amber-500'
                      : 'border-l-rose-500'
                  }`}
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-on-surface">{formatDate(appt.date)}</p>
                      <span className="text-caption-label text-on-surface-variant">{appt.timeSlot}</span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                          STATUS_BADGE[appt.status] || STATUS_BADGE.pending
                        }`}
                      >
                        {appt.status}
                      </span>
                      <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[11px] font-medium capitalize text-on-surface-variant">
                        {appt.type === 'clinic' ? 'Clinic Visit' : appt.type}
                      </span>
                    </div>
                    <p className="mt-2 text-body-sm text-on-surface-variant">
                      {appt.notes ? appt.notes : 'No notes were added for this visit.'}
                    </p>
                  </div>

                  {appt.status === 'pending' ? (
                    <div className="flex flex-shrink-0 gap-2">
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStatus(appt._id, 'confirmed');
                        }}
                        className={`rounded-md bg-emerald-600 px-3 py-1.5 text-caption-label font-medium text-white hover:bg-emerald-700 ${
                          actingId === appt._id ? 'pointer-events-none opacity-60' : ''
                        }`}
                      >
                        Confirm
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStatus(appt._id, 'rejected');
                        }}
                        className={`rounded-md border border-border px-3 py-1.5 text-caption-label font-medium text-on-surface-variant hover:bg-surface-container-high ${
                          actingId === appt._id ? 'pointer-events-none opacity-60' : ''
                        }`}
                      >
                        Reject
                      </span>
                    </div>
                  ) : appt.status === 'confirmed' ? (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStatus(appt._id, 'completed');
                      }}
                      className={`flex-shrink-0 rounded-md border border-border px-3 py-1.5 text-caption-label font-medium text-on-surface-variant hover:bg-surface-container-high ${
                        actingId === appt._id ? 'pointer-events-none opacity-60' : ''
                      }`}
                    >
                      Mark completed
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {selected && (
        <AppointmentDetailDrawer
          appointment={selected}
          patient={patient}
          doctorUser={user}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatus}
          onUpdated={handleAppointmentUpdated}
        />
      )}
    </DoctorLayout>
  );
}

function StatCard({ label, value, icon, tone = 'primary' }) {
  const toneClasses = {
    primary: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
    warning: 'bg-amber-50 text-amber-600 border border-amber-100',
    destructive: 'bg-rose-50 text-rose-600 border border-rose-100',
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
