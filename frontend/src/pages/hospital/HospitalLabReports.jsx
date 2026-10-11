import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { listOrganizationLabBookings, updateLabBookingStatus, updateLabBookingResult } from '../../api/labs';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';
import {
  TestTube,
  Search,
  Download,
  Clock,
  User,
  Stethoscope,
  Activity,
  CheckCircle2,
  AlertCircle,
  Building2,
  Plus,
  ChevronRight,
  Filter,
  Calendar,
  X,
  SlidersHorizontal,
  FileText,
  AlertTriangle,
  FileCheck,
} from 'lucide-react';

// LabBooking (Prisma) tracks scheduling/status plus real result values
// (LabResultItem rows) once staff record them via updateLabBookingResult.
// There is still no MRN or ordering-doctor field — this page shows real
// booking/workflow/result data, nothing fabricated.
export default function HospitalLabReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [resultSummary, setResultSummary] = useState('');
  const [resultItems, setResultItems] = useState([]);
  const [savingResult, setSavingResult] = useState(false);

  const load = () => {
    setLoading(true);
    setLoadError(null);
    listOrganizationLabBookings()
      .then((data) => setReports(data || []))
      .catch((err) => {
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setReports([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!selectedReport) return;
    setResultSummary(selectedReport.resultSummary || '');
    setResultItems(
      selectedReport.resultItems?.length
        ? selectedReport.resultItems.map((i) => ({ parameterName: i.parameterName, value: i.value, unit: i.unit, referenceRange: i.referenceRange, flag: i.flag }))
        : [{ parameterName: '', value: '', unit: '', referenceRange: '', flag: '' }]
    );
  }, [selectedReport]);

  const stats = useMemo(() => ({
    total: reports.length,
    pending: reports.filter((r) => r.status === 'pending').length,
    inProgress: reports.filter((r) => ['scheduled', 'collected'].includes(r.status)).length,
    completed: reports.filter((r) => r.status === 'completed').length,
  }), [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (activeTab === 'pending' && r.status !== 'pending') return false;
      if (activeTab === 'inProgress' && !['scheduled', 'collected'].includes(r.status)) return false;
      if (activeTab === 'completed' && r.status !== 'completed') return false;
      if (activeTab === 'cancelled' && r.status !== 'cancelled') return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (r.test?.name || '').toLowerCase().includes(q) ||
          (r.patient?.name || '').toLowerCase().includes(q) ||
          (r.patient?.email || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reports, activeTab, search]);

  const advanceStatus = async (booking, nextStatus) => {
    setActionError('');
    try {
      await updateLabBookingStatus(booking.id, nextStatus);
      load();
      setSelectedReport(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update this booking.');
    }
  };

  const updateResultItem = (index, field, value) =>
    setResultItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  const addResultItem = () => setResultItems((prev) => [...prev, { parameterName: '', value: '', unit: '', referenceRange: '', flag: '' }]);
  const removeResultItem = (index) => setResultItems((prev) => prev.filter((_, i) => i !== index));

  const saveResult = async () => {
    setActionError('');
    setSavingResult(true);
    try {
      const cleanItems = resultItems.filter((i) => i.parameterName.trim() || i.value.trim());
      await updateLabBookingResult(selectedReport.id, { resultSummary, items: cleanItems });
      load();
      setSelectedReport(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not save these results.');
    } finally {
      setSavingResult(false);
    }
  };

  return (
    <HospitalLayout activeTitle="Lab Reports">
      <div className="w-full space-y-5 pb-12">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Diagnostic Sciences</span>
              <span>•</span>
              <span>Pathology &amp; Radiology</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Diagnostics &amp; Lab Bookings
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Real lab-test bookings made against your facility's catalog — scheduling and status only, no clinical result values are stored yet.
            </p>
          </div>
        </div>

        {actionError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{actionError}</div>
        )}

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Bookings
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <TestTube className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
              <span className="text-[11px] text-slate-500">Lab tests</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Pending
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-900">{stats.pending}</span>
              <span className="text-[11px] text-amber-600 font-medium">Awaiting scheduling</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                In Progress
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.inProgress}</span>
              <span className="text-[11px] text-emerald-600 font-medium">Scheduled or collected</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Completed
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.completed}</span>
              <span className="text-[11px] text-emerald-600 font-medium">Sample tested</span>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs p-3.5 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              {[
                { key: 'all', label: 'All Bookings', count: stats.total },
                { key: 'pending', label: 'Pending', count: stats.pending, urgent: stats.pending > 0 },
                { key: 'inProgress', label: 'In Progress', count: stats.inProgress },
                { key: 'completed', label: 'Completed', count: stats.completed },
              ].map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap shadow-2xs ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : tab.urgent
                          ? 'bg-red-100 text-red-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[240px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search test name or patient…"
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs text-slate-800 outline-none focus:border-emerald-500 shadow-2xs"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bookings Table */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4 min-w-[170px]">Booking &amp; Requested On</th>
                  <th className="py-3 px-4 min-w-[220px]">Test</th>
                  <th className="py-3 px-4 min-w-[170px]">Patient</th>
                  <th className="py-3 px-4 min-w-[160px]">Mode &amp; Price</th>
                  <th className="py-3 px-4 min-w-[140px]">Status</th>
                  <th className="py-3 px-4 min-w-[140px] text-right sticky right-0 bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6}><TableSkeleton rows={6} cols={6} /></td></tr>
                ) : loadError ? (
                  <tr><td colSpan={6}>
                    <EmptyState icon={TestTube} tone="error" title="Unable to load lab bookings" description={loadError} />
                  </td></tr>
                ) : filteredReports.length === 0 ? (
                  <tr><td colSpan={6}>
                    <EmptyState
                      icon={TestTube}
                      title={reports.length === 0 ? 'No lab bookings yet' : 'No lab bookings found'}
                      description={reports.length === 0 ? 'Lab test bookings for your hospital will appear here.' : 'Try a different search or filter.'}
                    />
                  </td></tr>
                ) : filteredReports.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 whitespace-nowrap">
                            #{r.id.slice(0, 8)}
                          </span>
                          <p className="text-[10px] text-slate-400 whitespace-nowrap">{new Date(r.createdAt).toLocaleDateString()}</p>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-xs leading-snug">{r.test?.name}</p>
                          <span className="inline-block rounded bg-purple-50 px-2 py-0.2 text-[10px] font-semibold text-purple-700 border border-purple-100">
                            {r.test?.category}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 text-sm leading-tight">{r.patient?.name}</p>
                          <span className="text-[10px] text-slate-500">{r.patient?.email}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-xs text-slate-700 capitalize">{r.mode === 'home' ? 'Home collection' : 'In-lab visit'}</p>
                        <p className="text-[10px] text-slate-400">₹{Number(r.test?.price) || 0}</p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            r.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : r.status === 'cancelled'
                              ? 'bg-slate-100 text-slate-600 border border-slate-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${r.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                          {r.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedReport(r)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 shadow-2xs"
                          >
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Booking Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Lab Booking #{selectedReport.id.slice(0, 8)}</h3>
                <p className="text-[11px] text-slate-500">{selectedReport.test?.name}</p>
              </div>
              <button onClick={() => setSelectedReport(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Patient</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedReport.patient?.name}</p>
                  <p className="text-slate-600">{selectedReport.patient?.email}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Requested</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{new Date(selectedReport.createdAt).toLocaleString()}</p>
                  <p className="text-slate-500">Scheduled: {selectedReport.scheduledAt ? new Date(selectedReport.scheduledAt).toLocaleString() : 'Not yet'}</p>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 capitalize">Status: {selectedReport.status}</span>
                  {selectedReport.resultAvailableAt && (
                    <span className="text-[10px] text-emerald-600 font-semibold">
                      Results recorded {new Date(selectedReport.resultAvailableAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              {actionError && <p className="text-rose-600">{actionError}</p>}

              {selectedReport.status === 'collected' || selectedReport.status === 'completed' ? (
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Result Summary</label>
                    <textarea
                      value={resultSummary}
                      onChange={(e) => setResultSummary(e.target.value)}
                      rows={2}
                      placeholder="e.g. All parameters within normal range"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-400">Findings</label>
                    {resultItems.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-5 gap-1.5">
                        <input value={item.parameterName} onChange={(e) => updateResultItem(idx, 'parameterName', e.target.value)} placeholder="Parameter" className="col-span-1 rounded border border-slate-200 px-2 py-1 text-[11px]" />
                        <input value={item.value} onChange={(e) => updateResultItem(idx, 'value', e.target.value)} placeholder="Value" className="rounded border border-slate-200 px-2 py-1 text-[11px]" />
                        <input value={item.unit} onChange={(e) => updateResultItem(idx, 'unit', e.target.value)} placeholder="Unit" className="rounded border border-slate-200 px-2 py-1 text-[11px]" />
                        <input value={item.referenceRange} onChange={(e) => updateResultItem(idx, 'referenceRange', e.target.value)} placeholder="Ref. range" className="rounded border border-slate-200 px-2 py-1 text-[11px]" />
                        <div className="flex gap-1">
                          <input value={item.flag} onChange={(e) => updateResultItem(idx, 'flag', e.target.value)} placeholder="Flag" className="w-full rounded border border-slate-200 px-2 py-1 text-[11px]" />
                          <button onClick={() => removeResultItem(idx)} className="text-slate-400 hover:text-rose-600 px-1">×</button>
                        </div>
                      </div>
                    ))}
                    <button onClick={addResultItem} className="text-[11px] font-semibold text-emerald-600 hover:underline">+ Add finding</button>
                  </div>
                  <button
                    onClick={saveResult}
                    disabled={savingResult}
                    className="w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {savingResult ? 'Saving…' : 'Save Results & Complete'}
                  </button>
                </div>
              ) : null}

              {selectedReport.status !== 'completed' && selectedReport.status !== 'cancelled' && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {selectedReport.status === 'pending' && (
                    <button onClick={() => advanceStatus(selectedReport, 'scheduled')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">Mark Scheduled</button>
                  )}
                  {selectedReport.status === 'scheduled' && (
                    <button onClick={() => advanceStatus(selectedReport, 'collected')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">Mark Sample Collected</button>
                  )}
                  <button onClick={() => advanceStatus(selectedReport, 'cancelled')} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </HospitalLayout>
  );
}
