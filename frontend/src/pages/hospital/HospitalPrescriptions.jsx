import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { listHospitalPrescriptions } from '../../api/hospital';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';
import { exportToCsv } from './utils/exportCsv';
import {
  Pill,
  Search,
  Download,
  Clock,
  User,
  Stethoscope,
  CheckCircle2,
  AlertCircle,
  Building2,
  ChevronRight,
  Filter,
  Calendar,
  X,
  SlidersHorizontal,
  FileText,
  Printer,
  Check,
  PackageCheck,
  CreditCard,
} from 'lucide-react';

// The real Prescription model has no pharmacy-dispensing workflow at all
// (no status field, no counter, no per-item billing) — only medicineName/
// dosage/frequency/duration on a Consultation. The backend returns one
// flat row per medicine; group them back into one order per consultation
// to match this page's existing "Rx order with N medications" shape.
// "Dispensed/Pending/Verification" status, pharmacy counter, and bill
// amount are all honestly marked "Not tracked" rather than invented —
// there is nowhere in Postgres this phase could persist a dispense action.
function groupPrescriptionsByConsultation(rows) {
  const byConsultation = new Map();
  for (const row of rows) {
    const consult = row.consultation;
    const appt = consult?.appointment;
    const key = consult?.appointmentId || row._id;
    if (!byConsultation.has(key)) {
      byConsultation.set(key, {
        rxId: key ? key.slice(0, 8).toUpperCase() : 'N/A',
        date: appt?.date || '—',
        patientName: appt?.patient?.name || 'Unknown patient',
        mrn: appt?.patient?.id ? appt.patient.id.slice(0, 8).toUpperCase() : 'N/A',
        doctor: appt?.doctor?.name || 'Unassigned',
        department: 'General',
        pharmacyCounter: 'Not tracked',
        totalAmount: 'Not tracked',
        status: 'Not tracked',
        medications: [],
      });
    }
    byConsultation.get(key).medications.push({
      name: row.medicineName,
      dosage: row.dosage || '—',
      instruction: row.frequency || '—',
      duration: row.duration || '—',
    });
  }
  return [...byConsultation.values()];
}

export default function HospitalPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedRx, setSelectedRx] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listHospitalPrescriptions({ limit: 500 })
      .then((res) => { if (!cancelled) setPrescriptions(groupPrescriptionsByConsultation(res.prescriptions || [])); })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setPrescriptions([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const stats = useMemo(() => {
    return {
      total: prescriptions.length,
      dispensed: prescriptions.filter((p) => p.status === 'Dispensed').length,
      pending: prescriptions.filter((p) => p.status === 'Pending Fulfillment').length,
      verification: prescriptions.filter((p) => p.status === 'Verification Required').length,
    };
  }, [prescriptions]);

  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter((p) => {
      if (activeTab === 'dispensed' && p.status !== 'Dispensed') return false;
      if (activeTab === 'pending' && p.status !== 'Pending Fulfillment') return false;
      if (activeTab === 'verification' && p.status !== 'Verification Required') return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.rxId.toLowerCase().includes(q) ||
          p.patientName.toLowerCase().includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          p.doctor.toLowerCase().includes(q) ||
          p.medications.some((m) => m.name.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [prescriptions, activeTab, search]);

  return (
    <HospitalLayout activeTitle="Prescriptions">
      <div className="w-full space-y-5 pb-12">
        {/* Top Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Clinical Operations</span>
              <span>•</span>
              <span>Pharmacy Orders</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Pharmacy &amp; Prescriptions
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage hospital-wide digital e-prescriptions, pharmacy dispensary fulfillment, and drug dosage records.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportToCsv(
                'prescriptions.csv',
                ['Date', 'Patient', 'Doctor', 'Medications'],
                prescriptions.map((p) => [p.date, p.patientName, p.doctor, p.medications.map((m) => `${m.name} (${m.dosage})`).join('; ')]),
              )}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" /> Export Pharmacy Log
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Rx Orders
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Pill className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
              <span className="text-[11px] text-slate-500">Issued today</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Pending Pharmacy
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-900">{stats.pending}</span>
              <span className="text-[11px] text-amber-600 font-medium">Awaiting fulfillment</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Dispensed Today
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.dispensed}</span>
              <span className="text-[11px] text-emerald-600 font-medium">Completed orders</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                Verify Dose
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
                <AlertCircle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-purple-900">{stats.verification}</span>
              <span className="text-[11px] text-purple-600 font-medium">Pharmacist review</span>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs p-3.5 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {[
                { key: 'all', label: 'All Prescriptions', count: stats.total },
                { key: 'pending', label: 'Pending Fulfillment', count: stats.pending },
                { key: 'dispensed', label: 'Dispensed', count: stats.dispensed },
                { key: 'verification', label: 'Needs Verification', count: stats.verification },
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
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[260px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search drug, Rx ID, patient, doctor…"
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

        {/* Master Prescriptions Table */}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs"><TableSkeleton rows={6} cols={6} /></div>
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState icon={Pill} tone="error" title="Unable to load prescriptions" description={loadError} />
          </div>
        ) : filteredPrescriptions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState
              icon={Pill}
              title={prescriptions.length === 0 ? 'No prescriptions yet' : 'No prescriptions match this filter'}
              description={prescriptions.length === 0 ? 'Prescriptions written during consultations will appear here.' : 'Try a different search or status filter.'}
            />
          </div>
        ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4 min-w-[170px]">Rx ID &amp; Date</th>
                  <th className="py-3 px-4 min-w-[170px]">Patient</th>
                  <th className="py-3 px-4 min-w-[180px]">Prescriber</th>
                  <th className="py-3 px-4 min-w-[280px]">Prescribed Medications</th>
                  <th className="py-3 px-4 min-w-[170px]">Dispensary &amp; Bill</th>
                  <th className="py-3 px-4 min-w-[140px]">Status</th>
                  <th className="py-3 px-4 min-w-[140px] text-right sticky right-0 bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPrescriptions.map((rx) => {
                  return (
                    <tr key={rx.rxId} className="hover:bg-slate-50/80 transition-colors group">
                      {/* Rx ID & Date */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 whitespace-nowrap">
                            {rx.rxId}
                          </span>
                          <p className="text-[10px] text-slate-400">{rx.date}</p>
                        </div>
                      </td>

                      {/* Patient */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 text-sm leading-tight">{rx.patientName}</p>
                          <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                            {rx.mrn}
                          </span>
                        </div>
                      </td>

                      {/* Doctor */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 text-xs flex items-center gap-1">
                            <Stethoscope className="h-3.5 w-3.5 text-slate-400" /> {rx.doctor}
                          </p>
                          <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.2 text-[10px] font-semibold text-emerald-700">
                            {rx.department}
                          </span>
                        </div>
                      </td>

                      {/* Medications */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          {rx.medications.map((med, idx) => (
                            <div key={idx} className="flex items-baseline justify-between gap-2 text-xs border-b border-slate-100 pb-1 last:border-0 last:pb-0">
                              <span className="font-bold text-slate-800 truncate">{med.name}</span>
                              <span className="text-[10px] text-slate-500 font-mono flex-shrink-0">{med.instruction} ({med.duration})</span>
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* Dispensary & Bill */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="text-xs text-slate-700 font-medium">{rx.pharmacyCounter}</p>
                          <p className="text-[11px] text-slate-500">
                            Bill Amount: <strong className="text-slate-900 font-mono">{rx.totalAmount}</strong>
                          </p>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                          {rx.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedRx(rx)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shadow-2xs"
                          >
                            View Rx
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </div>

      {/* Prescription Detail Modal */}
      {selectedRx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Pill className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Hospital e-Prescription ({selectedRx.rxId})</h3>
              </div>
              <button onClick={() => setSelectedRx(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="font-bold text-slate-900 text-sm">{selectedRx.patientName}</p>
                  <p className="text-slate-500 text-[11px]">MRN: {selectedRx.mrn}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900">{selectedRx.doctor}</p>
                  <p className="text-slate-500 text-[11px]">{selectedRx.department}</p>
                </div>
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400 mb-2">Medications List</h4>
                <div className="space-y-2">
                  {selectedRx.medications.map((med, i) => (
                    <div key={i} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-slate-900 text-xs">{med.name}</strong>
                        <span className="font-mono text-slate-500 text-[11px]">{med.dosage}</span>
                      </div>
                      <p className="text-slate-600 text-[11px]">Instructions: {med.instruction}</p>
                      <p className="text-slate-500 text-[10px]">Duration: {med.duration}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Total Bill: <strong className="text-slate-900 font-mono text-sm">{selectedRx.totalAmount}</strong></span>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Rx Sheet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </HospitalLayout>
  );
}
