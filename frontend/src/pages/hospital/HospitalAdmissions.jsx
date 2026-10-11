import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import AllocateBedModal from './components/AllocateBedModal';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';
import { listHospitalAdmissions, dischargeHospitalAdmission } from '../../api/hospital';
import {
  Bed,
  Search,
  Stethoscope,
  CheckCircle2,
  AlertCircle,
  Building2,
  Plus,
  X,
} from 'lucide-react';

const TABS = [
  { key: 'all', label: 'All Inpatients' },
  { key: 'admitted', label: 'Admitted' },
  { key: 'discharged', label: 'Discharged' },
];

export default function HospitalAdmissions() {
  const [admissions, setAdmissions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const statusParam = activeTab === 'all' ? undefined : activeTab === 'admitted' ? 'admitted' : 'discharged';
      const result = await listHospitalAdmissions({ status: statusParam, limit: 100 });
      setAdmissions(result.admissions || []);
      setTotal(result.total || 0);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setAdmissions([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [activeTab]);

  const filtered = useMemo(() => {
    if (!search.trim()) return admissions;
    const q = search.toLowerCase();
    return admissions.filter((a) =>
      a.patient?.name?.toLowerCase().includes(q) ||
      a.doctor?.name?.toLowerCase().includes(q) ||
      a.ward?.name?.toLowerCase().includes(q) ||
      a.reason?.toLowerCase().includes(q)
    );
  }, [admissions, search]);

  const stats = useMemo(() => ({
    total,
    admittedNow: admissions.filter((a) => a.status === 'admitted').length,
    noBed: admissions.filter((a) => a.status === 'admitted' && !a.bed).length,
  }), [admissions, total]);

  const handleDischarge = async (id) => {
    setActionError(null);
    try {
      await dischargeHospitalAdmission(id);
      await load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not discharge this patient.');
    }
  };

  return (
    <HospitalLayout activeTitle="Admissions">
      <div className="w-full space-y-5 pb-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Operations Management</span>
              <span>•</span>
              <span>Inpatient Census</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Inpatient Admissions
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Real admission records, derived from actual ward and bed assignments.
            </p>
          </div>

          <button
            onClick={() => setIsAdmitModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
          >
            <Plus className="h-4 w-4" /> New Admission
          </button>
        </div>

        {actionError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{actionError}</div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Records</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100"><Bed className="h-4 w-4" /></div>
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">Currently Admitted</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100"><Building2 className="h-4 w-4" /></div>
            </div>
            <div className="mt-2 text-2xl font-bold text-purple-900">{stats.admittedNow}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">No Bed Assigned</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100"><AlertCircle className="h-4 w-4" /></div>
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-900">{stats.noBed}</div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs p-3.5 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-1.5 overflow-x-auto">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                    activeTab === tab.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="relative min-w-[240px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search patient, doctor, ward…"
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs text-slate-800 outline-none focus:border-emerald-500"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {loading ? (
            <TableSkeleton rows={6} cols={7} />
          ) : loadError ? (
            <EmptyState
              icon={Bed}
              tone="error"
              title="Unable to load admissions"
              description={loadError}
              action={<button onClick={load} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3 px-4 min-w-[200px]">Patient</th>
                    <th className="py-3 px-4 min-w-[180px]">Ward &amp; Bed</th>
                    <th className="py-3 px-4 min-w-[180px]">Doctor</th>
                    <th className="py-3 px-4 min-w-[220px]">Reason</th>
                    <th className="py-3 px-4 min-w-[150px]">Admitted</th>
                    <th className="py-3 px-4 min-w-[120px]">Status</th>
                    <th className="py-3 px-4 min-w-[120px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7}>
                      <EmptyState icon={Bed} title={admissions.length === 0 ? 'No admissions yet' : 'No admissions found'} description={admissions.length === 0 ? 'Inpatient admissions for your hospital will appear here.' : 'Try a different tab or search term.'} />
                    </td></tr>
                  ) : (
                    filtered.map((a) => (
                      <tr key={a._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900 text-sm">{a.patient?.name}</p>
                          <p className="text-[11px] text-slate-500">{a.patient?.email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          {a.bed ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800 border border-slate-200">
                              <Bed className="h-3.5 w-3.5 text-emerald-600" /> {a.ward?.name} · {a.bed.bedNumber}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                              <AlertCircle className="h-3 w-3" /> No bed assigned
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {a.doctor ? (
                            <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                              <Stethoscope className="h-3.5 w-3.5 text-slate-400" /> {a.doctor.name}
                            </span>
                          ) : <span className="text-slate-400">—</span>}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">{a.reason || '—'}</td>
                        <td className="py-3.5 px-4 text-slate-500">{new Date(a.admittedAt).toLocaleDateString()}</td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${
                            a.status === 'admitted' ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {a.status === 'admitted' ? <Bed className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                            {a.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {a.status === 'admitted' && (
                            <button onClick={() => handleDischarge(a._id)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs">
                              Discharge
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <AllocateBedModal
        isOpen={isAdmitModalOpen}
        onClose={() => setIsAdmitModalOpen(false)}
        onAllocated={load}
      />
    </HospitalLayout>
  );
}
