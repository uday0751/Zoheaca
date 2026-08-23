import { useCallback, useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import AssignDoctorDialog from './AssignDoctorDialog';
import {
  acceptAppointment,
  assignAppointmentDoctor,
  blockAppointment,
  listHospitalAppointmentsPage,
  rejectAppointment,
} from '../../api/hospital';

const PAGE_SIZES = [10, 20, 50];
const TABS = [
  { key: 'needs_action', label: 'Needs Action', statuses: ['pending', 'assigned'] },
  { key: 'confirmed', label: 'Confirmed', statuses: ['confirmed'] },
  { key: 'completed', label: 'Completed', statuses: ['completed'] },
  { key: 'closed', label: 'Cancelled', statuses: ['cancelled', 'rejected', 'blocked'] },
];
const STATUS_BADGE = {
  pending: 'bg-warning/15 text-warning',
  assigned: 'bg-secondary/15 text-secondary',
  confirmed: 'bg-primary/15 text-primary',
  rejected: 'bg-destructive/10 text-destructive',
  blocked: 'bg-destructive/10 text-destructive',
  completed: 'bg-surface-container-highest text-on-surface-variant',
  cancelled: 'bg-surface-container-highest text-on-surface-variant',
};

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?';
}

function formatDate(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? dateStr
    : date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  return [...pages].filter((page) => page > 0 && page <= total).sort((a, b) => a - b);
}

export default function HospitalAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [activeTab, setActiveTab] = useState('needs_action');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actingId, setActingId] = useState(null);
  const [assigningAppointment, setAssigningAppointment] = useState(null);

  const activeStatuses = useMemo(
    () => TABS.find((tab) => tab.key === activeTab)?.statuses || [],
    [activeTab]
  );

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => setPage(1), [activeTab, debouncedSearch, pageSize]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await listHospitalAppointmentsPage({
        status: activeStatuses.join(','),
        search: debouncedSearch || undefined,
        page,
        limit: pageSize,
      });
      setAppointments(result.appointments);
      setStatusCounts(result.statusCounts || {});
      setTotal(result.total);
      setTotalPages(result.totalPages);
      if (result.page !== page) setPage(result.page);
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Failed to load appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [activeStatuses, debouncedSearch, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const countForTab = (tab) => tab.statuses.reduce((sum, status) => sum + (statusCounts[status] || 0), 0);
  const overallTotal = Object.values(statusCounts).reduce((sum, value) => sum + value, 0);
  const needsAction = (statusCounts.pending || 0) + (statusCounts.assigned || 0);
  const decided = (statusCounts.completed || 0) + (statusCounts.cancelled || 0) +
    (statusCounts.rejected || 0) + (statusCounts.blocked || 0);
  const attendanceRate = decided ? Math.round(((statusCounts.completed || 0) / decided) * 100) : 0;
  const rangeStart = total ? (page - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(page * pageSize, total);
  const pageNumbers = getPageNumbers(page, totalPages);

  const runAction = async (action, appointmentId) => {
    setActionError(null);
    setActingId(appointmentId);
    try {
      await action(appointmentId);
      await load();
    } catch (error) {
      setActionError(error.response?.data?.message || 'Action failed. Please try again.');
    } finally {
      setActingId(null);
    }
  };

  const handleAssign = async (doctorId) => {
    if (!assigningAppointment) return;
    setActionError(null);
    setActingId(assigningAppointment._id);
    try {
      await assignAppointmentDoctor(assigningAppointment._id, doctorId);
      setAssigningAppointment(null);
      await load();
    } catch (error) {
      setActionError(error.response?.data?.message || 'Failed to assign doctor.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <HospitalLayout>
      <div className="w-full">
        <header className="border-b border-border px-5 py-6 lg:px-8">
          <span className="text-caption-label uppercase tracking-widest text-primary">Schedule Overview</span>
          <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-h1-mobile text-on-surface">Patient Appointments</h1>
              <p className="mt-1 text-body-sm text-on-surface-variant">
                Review and manage a high-volume appointment queue efficiently.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['calendar_today', overallTotal, 'All'],
                ['pending_actions', needsAction, 'Needs action'],
                ['event_available', statusCounts.confirmed || 0, 'Confirmed'],
                ['bolt', `${attendanceRate}%`, 'Attendance'],
              ].map(([icon, value, label]) => (
                <div key={label} className="flex min-w-28 items-center gap-2 rounded-xl bg-surface-container-highest px-3 py-2">
                  <span className="material-symbols-outlined text-[19px] text-primary">{icon}</span>
                  <div><p className="text-body-default font-semibold leading-tight text-on-surface">{value}</p><p className="text-[11px] text-on-surface-variant">{label}</p></div>
                </div>
              ))}
            </div>
          </div>
        </header>

        <section className="px-5 py-5 lg:px-8">
          <div className="rounded-2xl border border-border bg-surface-container-low">
            <div className="flex flex-col gap-3 border-b border-border p-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex gap-1 overflow-x-auto pb-1 xl:pb-0">
                {TABS.map((tab) => (
                  <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                    className={`whitespace-nowrap rounded-lg px-3 py-2 text-body-sm font-semibold transition-colors ${activeTab === tab.key ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-highest'}`}>
                    {tab.label} <span className="ml-1 opacity-75">{countForTab(tab)}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative min-w-0 sm:w-72">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">search</span>
                  <input value={search} onChange={(event) => setSearch(event.target.value)} type="search"
                    placeholder="Search patient name or email"
                    className="w-full rounded-lg border border-border bg-surface-container py-2 pl-10 pr-3 text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <label className="flex items-center gap-2 whitespace-nowrap text-caption-label text-on-surface-variant">
                  Show
                  <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}
                    className="rounded-lg border border-border bg-surface-container px-2 py-2 text-body-sm text-on-surface outline-none">
                    {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                  </select>
                </label>
              </div>
            </div>

            {(loadError || actionError) && (
              <div className="m-4 flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-body-sm text-destructive">
                <span>{loadError || actionError}</span>
                {loadError && <button onClick={load} className="font-semibold underline">Retry</button>}
              </div>
            )}

            <div className="min-h-[420px]">
              {loading ? (
                <div className="flex h-72 items-center justify-center gap-2 text-body-sm text-on-surface-variant">
                  <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span> Loading appointments…
                </div>
              ) : appointments.length === 0 ? (
                <div className="flex h-72 flex-col items-center justify-center text-center">
                  <span className="material-symbols-outlined text-[38px] text-on-surface-variant">event_busy</span>
                  <p className="mt-2 font-semibold text-on-surface">No appointments found</p>
                  <p className="text-body-sm text-on-surface-variant">Try another tab or clear your search.</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {appointments.map((appointment) => {
                    const tagged = Boolean(appointment.requestedDoctor);
                    const canAssign = !tagged && appointment.status === 'pending' && !appointment.doctor;
                    const canDecide = ['pending', 'assigned'].includes(appointment.status);
                    const busy = actingId === appointment._id;
                    return (
                      <article key={appointment._id} className="grid gap-3 px-4 py-3 transition-colors hover:bg-surface-container/60 lg:grid-cols-[minmax(220px,1.4fr)_minmax(170px,0.8fr)_minmax(180px,1fr)_auto] lg:items-center">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-caption-label font-semibold text-primary">{initials(appointment.patient?.name)}</div>
                          <div className="min-w-0"><p className="truncate text-body-sm font-semibold text-on-surface">{appointment.patient?.name}</p><p className="truncate text-caption-label text-on-surface-variant">{appointment.patient?.email}</p></div>
                        </div>
                        <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
                          <span className="material-symbols-outlined text-[18px]">schedule</span>
                          <span><span className="text-on-surface">{formatDate(appointment.date)}</span><br className="hidden lg:block" /> <span className="text-caption-label">{appointment.timeSlot}</span></span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[appointment.status] || STATUS_BADGE.pending}`}>{appointment.status}</span>
                            <span className="text-[11px] text-on-surface-variant">{tagged ? 'Tagged request' : 'Any doctor'}</span>
                          </div>
                          <p className="mt-1 truncate text-caption-label text-on-surface-variant">
                            {appointment.doctor?.name || appointment.requestedDoctor?.name || 'Doctor not assigned'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-start gap-1.5 lg:justify-end">
                          {canAssign && <button onClick={() => setAssigningAppointment(appointment)} disabled={busy}
                            className="rounded-lg bg-secondary px-3 py-1.5 text-caption-label font-semibold text-on-secondary hover:bg-secondary/90 disabled:opacity-50">Assign doctor</button>}
                          {canDecide && <>
                            <button onClick={() => runAction(acceptAppointment, appointment._id)} disabled={busy || (!tagged && !appointment.doctor)} aria-label={`Accept appointment for ${appointment.patient?.name}`}
                              className="rounded-lg bg-primary px-2.5 py-1.5 text-caption-label font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-40">Accept</button>
                            <button onClick={() => runAction(rejectAppointment, appointment._id)} disabled={busy}
                              className="rounded-lg border border-border px-2.5 py-1.5 text-caption-label font-semibold text-on-surface-variant hover:bg-surface-container-highest disabled:opacity-40">Reject</button>
                            <button onClick={() => runAction(blockAppointment, appointment._id)} disabled={busy} aria-label={`Block appointment for ${appointment.patient?.name}`}
                              className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10 disabled:opacity-40"><span className="material-symbols-outlined text-[18px]">block</span></button>
                          </>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <footer className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-caption-label text-on-surface-variant">Showing {rangeStart}–{rangeEnd} of {total} appointments</p>
              <nav className="flex items-center gap-1" aria-label="Appointment pagination">
                <button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1 || loading} aria-label="Previous page" className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-highest disabled:opacity-30"><span className="material-symbols-outlined text-[19px]">chevron_left</span></button>
                {pageNumbers.map((pageNumber, index) => <span key={pageNumber} className="contents">
                  {index > 0 && pageNumber - pageNumbers[index - 1] > 1 && <span className="px-1 text-on-surface-variant">…</span>}
                  <button onClick={() => setPage(pageNumber)} aria-current={page === pageNumber ? 'page' : undefined}
                    className={`h-8 min-w-8 rounded-lg px-2 text-caption-label font-semibold ${page === pageNumber ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-highest'}`}>{pageNumber}</button>
                </span>)}
                <button onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page === totalPages || loading} aria-label="Next page" className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-highest disabled:opacity-30"><span className="material-symbols-outlined text-[19px]">chevron_right</span></button>
              </nav>
            </footer>
          </div>
        </section>
      </div>

      {assigningAppointment && <AssignDoctorDialog appointment={assigningAppointment} assigning={actingId === assigningAppointment._id} onClose={() => setAssigningAppointment(null)} onAssign={handleAssign} />}
    </HospitalLayout>
  );
}
