import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { getHospitalQueue, checkInPatient, updateQueueEntryStatus, listHospitalPatients } from '../../api/hospital';
import EmptyState from './components/ui/EmptyState';
import { CardSkeletonRow, TableSkeleton } from './components/ui/Skeleton';
import {
  Ticket,
  Search,
  Clock,
  CheckCircle2,
  Building2,
  Plus,
  X,
} from 'lucide-react';

export default function HospitalReception() {
  const [queue, setQueue] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [filterStatus, setFilterStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [checkInPatientId, setCheckInPatientId] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [entries, patientList] = await Promise.all([getHospitalQueue(), listHospitalPatients()]);
      setQueue(entries || []);
      setPatients(patientList || []);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setQueue([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const waiting = queue.filter((t) => t.status === 'waiting');
  const inProgress = queue.filter((t) => t.status === 'in_progress');
  const served = queue.filter((t) => t.status === 'completed').length;

  const nowServing = inProgress[0];
  const nextUp = waiting[0];

  const filteredQueue = queue.filter((item) => {
    if (filterStatus !== 'All' && item.status !== filterStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return item.patient?.name?.toLowerCase().includes(q);
    }
    return true;
  });

  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (!checkInPatientId) return;
    setCheckingIn(true);
    setActionError(null);
    try {
      await checkInPatient({ patientId: checkInPatientId });
      setIsCheckInOpen(false);
      setCheckInPatientId('');
      await load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not check in this patient.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    setActionError(null);
    try {
      await updateQueueEntryStatus(id, status);
      await load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update queue status.');
    }
  };

  return (
    <HospitalLayout activeTitle="Reception">
      <div className="w-full space-y-6 pb-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Operations Management</span>
              <span>•</span>
              <span>Front Desk &amp; Queue</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Reception Check-In Queue
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Real front-desk queue for patients with an existing relationship at this facility.
            </p>
          </div>

          <button
            onClick={() => setIsCheckInOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
          >
            <Ticket className="h-4 w-4" /> Check In Patient
          </button>
        </div>

        {actionError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{actionError}</div>
        )}

        {loading ? (
          <div className="space-y-5">
            <CardSkeletonRow count={3} />
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white">
            <EmptyState
              icon={Ticket}
              tone="error"
              title="Unable to load the reception queue"
              description={loadError}
              action={<button onClick={load} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
            />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="col-span-1 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-900 via-emerald-950 to-slate-900 p-5 text-white shadow-md">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">Now Serving</span>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-4xl font-extrabold tracking-tight text-white font-mono">
                    {nowServing ? `#${nowServing.queueNumber}` : '—'}
                  </span>
                  <span className="text-base font-bold text-emerald-100 truncate">
                    {nowServing?.patient?.name || 'No one currently in progress'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Next Up</span>
                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-slate-900 font-mono">
                      {nextUp ? `#${nextUp.queueNumber}` : '—'}
                    </span>
                    <span className="text-sm font-bold text-slate-800">{nextUp?.patient?.name || 'Queue clear'}</span>
                  </div>
                </div>
                {nextUp && (
                  <button
                    onClick={() => handleStatusChange(nextUp._id, 'in_progress')}
                    className="mt-3 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700 self-start"
                  >
                    Call Now
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Today's Throughput</span>
                <div className="grid grid-cols-3 gap-2 text-center my-3">
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Waiting</span>
                    <p className="text-xl font-bold text-slate-900 mt-0.5">{waiting.length}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-2 border border-emerald-100">
                    <span className="text-[10px] uppercase font-bold text-emerald-600">In Progress</span>
                    <p className="text-xl font-bold text-emerald-900 mt-0.5">{inProgress.length}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-2 border border-emerald-100">
                    <span className="text-[10px] uppercase font-bold text-emerald-600">Served</span>
                    <p className="text-xl font-bold text-emerald-900 mt-0.5">{served}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <div className="border-b border-slate-200 p-4 space-y-3 bg-slate-50/40">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-1 overflow-x-auto">
                    {['All', 'waiting', 'in_progress', 'completed', 'no_show'].map((status) => (
                      <button
                        key={status}
                        onClick={() => setFilterStatus(status)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all capitalize ${
                          filterStatus === status ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {status === 'All' ? 'All' : status.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                  <div className="relative min-w-[200px]">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search patient…"
                      className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto min-h-[200px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Queue # &amp; Patient</th>
                      <th className="py-3 px-4">Checked In</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredQueue.length === 0 ? (
                      <tr><td colSpan={4}>
                        <EmptyState icon={Ticket} title={queue.length === 0 ? 'No queue entries today' : 'No matching entries'} description={queue.length === 0 ? 'Patients checked in at reception will appear here.' : 'Try a different status filter or search term.'} />
                      </td></tr>
                    ) : (
                      filteredQueue.map((item) => (
                        <tr key={item._id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-11 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-bold text-white">
                                #{item.queueNumber}
                              </span>
                              <p className="font-bold text-slate-900">{item.patient?.name}</p>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(item.checkedInAt).toLocaleTimeString()}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                              item.status === 'in_progress' ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : item.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : item.status === 'no_show' ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {item.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {item.status === 'waiting' && (
                                <button onClick={() => handleStatusChange(item._id, 'in_progress')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700">
                                  Call In
                                </button>
                              )}
                              {item.status === 'in_progress' && (
                                <button onClick={() => handleStatusChange(item._id, 'completed')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700">
                                  <CheckCircle2 className="h-3 w-3 inline mr-1" />Complete
                                </button>
                              )}
                              {(item.status === 'waiting' || item.status === 'in_progress') && (
                                <button onClick={() => handleStatusChange(item._id, 'no_show')} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                                  No-show
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {isCheckInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex w-full max-w-md flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Check In Patient</h3>
              </div>
              <button onClick={() => setIsCheckInOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCheckIn} className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Patient</label>
                <select
                  required
                  value={checkInPatientId}
                  onChange={(e) => setCheckInPatientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-emerald-500"
                >
                  <option value="">Select a patient with a real appointment here…</option>
                  {patients.map((p) => <option key={p._id} value={p._id}>{p.name} — {p.email}</option>)}
                </select>
              </div>

              {actionError && <p className="text-rose-600 font-medium">{actionError}</p>}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsCheckInOpen(false)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" disabled={checkingIn} className="rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  {checkingIn ? 'Checking in…' : 'Check In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </HospitalLayout>
  );
}
