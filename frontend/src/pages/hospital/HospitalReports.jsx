import React, { useEffect, useState, useMemo } from 'react';
import HospitalLayout from './HospitalLayout';
import {
  getHospitalDashboardSummary,
  getHospitalBedAvailability,
  listHospitalDoctors,
} from '../../api/hospital';
import {
  BarChart3,
  Users,
  Bed,
  Stethoscope,
  ClipboardCheck,
  IndianRupee,
  ClipboardList,
} from 'lucide-react';
import EmptyState from './components/ui/EmptyState';
import { CardSkeletonRow, Skeleton } from './components/ui/Skeleton';

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

export default function HospitalReports() {
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [bedAvailability, setBedAvailability] = useState(null);
  const [bedsLoading, setBedsLoading] = useState(true);
  const [bedsError, setBedsError] = useState(null);

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState(null);

  const loadSummary = () => {
    setSummaryLoading(true);
    setSummaryError(null);
    getHospitalDashboardSummary()
      .then(setSummary)
      .catch((err) => setSummaryError(err.response?.data?.message || 'Unable to load hospital metrics.'))
      .finally(() => setSummaryLoading(false));
  };

  const loadBeds = () => {
    setBedsLoading(true);
    setBedsError(null);
    getHospitalBedAvailability()
      .then(setBedAvailability)
      .catch((err) => setBedsError(err.response?.data?.message || 'Unable to load bed availability.'))
      .finally(() => setBedsLoading(false));
  };

  const loadDoctors = () => {
    setDoctorsLoading(true);
    setDoctorsError(null);
    listHospitalDoctors()
      .then(setDoctors)
      .catch((err) => setDoctorsError(err.response?.data?.message || 'Unable to load doctor roster.'))
      .finally(() => setDoctorsLoading(false));
  };

  useEffect(() => {
    loadSummary();
    loadBeds();
    loadDoctors();
  }, []);

  const totalAppointments = useMemo(
    () => Object.values(summary?.appointmentsByStatus || {}).reduce((a, b) => a + b, 0),
    [summary]
  );

  const specialtyBreakdown = useMemo(() => {
    const counts = {};
    doctors.forEach((d) => {
      const key = d.specialty || 'Unspecified';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [doctors]);

  const occupancyPct = bedAvailability?.totals?.totalBeds
    ? Math.round((bedAvailability.totals.occupied / bedAvailability.totals.totalBeds) * 100)
    : 0;

  return (
    <HospitalLayout activeTitle="Operations Reports">
      <div className="space-y-6 pb-12">

        {/* Header */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-xs">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Hospital Operations Reports
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Live metrics computed from your organization's real appointments, admissions, beds, and billing records.
          </p>
        </div>

        {/* KPI Cards */}
        {summaryLoading ? (
          <CardSkeletonRow count={6} />
        ) : summaryError ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
            <EmptyState
              icon={BarChart3}
              tone="error"
              title="Unable to load hospital metrics"
              description={summaryError}
              action={<button onClick={loadSummary} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <KpiCard icon={Users} label="Total Patients" value={summary.totalPatients} accent="emerald" />
            <KpiCard icon={Stethoscope} label="Active Doctors" value={summary.totalDoctors} accent="emerald" />
            <KpiCard icon={ClipboardCheck} label="Total Appointments" value={totalAppointments} accent="amber" />
            <KpiCard icon={Bed} label="Active Admissions" value={summary.activeAdmissions} accent="rose" />
            <KpiCard
              icon={Bed}
              label="Bed Occupancy"
              value={summary.bedOccupancy?.totalBeds ? `${Math.round((summary.bedOccupancy.occupied / summary.bedOccupancy.totalBeds) * 100)}%` : 'No beds'}
              accent="purple"
            />
            <KpiCard
              icon={IndianRupee}
              label="Paid Revenue"
              value={`₹${(summary.billing?.paidTotal || 0).toLocaleString('en-IN')}`}
              accent="emerald"
            />
          </div>
        )}

        {/* Appointment status breakdown */}
        {summary && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Appointment Status Breakdown (All-Time)</h3>
              <p className="text-xs text-slate-500">Real counts from your organization's appointments.</p>
            </div>
            {totalAppointments === 0 ? (
              <EmptyState icon={ClipboardList} title="No appointments scheduled" description="Appointments for your hospital will appear here." />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                {Object.entries(summary.appointmentsByStatus || {}).map(([status, count]) => (
                  <div key={status} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">{STATUS_LABELS[status] || status}</p>
                    <p className="text-xl font-black text-slate-900 font-mono">{count}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Ward / Bed Census */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Ward &amp; Bed Census</h3>
            <p className="text-xs text-slate-500">Live occupancy across your organization's registered wards.</p>
          </div>

          {bedsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
            </div>
          ) : bedsError ? (
            <EmptyState
              icon={Bed}
              tone="error"
              title="Unable to load ward data"
              description={bedsError}
              action={<button onClick={loadBeds} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
            />
          ) : !bedAvailability?.wards?.length ? (
            <EmptyState icon={Bed} title="No beds configured yet" description="Configure your hospital beds and wards to start tracking availability." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              {bedAvailability.wards.map((w) => {
                const pct = w.totalBeds ? Math.round((w.occupied / w.totalBeds) * 100) : 0;
                return (
                  <div key={w.id || w._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                    <div className="flex justify-between items-start">
                      <p className="font-bold text-slate-900 leading-tight">{w.name}</p>
                      <span className="font-mono font-bold text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-600 transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-600 font-medium pt-1">
                      <span>Occupied: <strong className="text-slate-900">{w.occupied}</strong> / {w.totalBeds}</span>
                      <span className="text-emerald-700 font-bold">{w.totalBeds - w.occupied} Free</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Doctor roster by specialty */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">Doctor Roster by Specialty</h3>
            <p className="text-xs text-slate-500">Real headcount of doctors affiliated with your organization.</p>
          </div>

          {doctorsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-9 w-full rounded-lg" />)}
            </div>
          ) : doctorsError ? (
            <EmptyState
              icon={Stethoscope}
              tone="error"
              title="Unable to load doctors"
              description={doctorsError}
              action={<button onClick={loadDoctors} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
            />
          ) : specialtyBreakdown.length === 0 ? (
            <EmptyState icon={Stethoscope} title="No doctors affiliated yet" description="Doctors associated with this hospital will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Specialty</th>
                    <th className="py-2.5 px-3 text-right">Doctors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {specialtyBreakdown.map(([specialty, count]) => (
                    <tr key={specialty} className="hover:bg-slate-50/70 transition">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{specialty}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold">{count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </HospitalLayout>
  );
}

function KpiCard({ icon: Icon, label, value, accent }) {
  const accentMap = {
    emerald: 'text-emerald-600',
    amber: 'text-amber-600',
    rose: 'text-rose-600',
    purple: 'text-purple-600',
  };
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
      <div className="flex items-center justify-between text-slate-400 mb-1.5">
        <span className="text-[10.5px] font-bold uppercase tracking-wider">{label}</span>
        <Icon className={`h-3.5 w-3.5 ${accentMap[accent] || 'text-slate-500'}`} />
      </div>
      <div className="text-xl font-black text-slate-900 font-mono tracking-tight">{value ?? 0}</div>
    </div>
  );
}
