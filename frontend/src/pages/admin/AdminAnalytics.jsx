import React, { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import AdminEmptyState from './components/AdminEmptyState';
import {
  BarChart3, Activity, Calendar, Users, Stethoscope, MessageSquare, CreditCard, Layers,
  DownloadCloud, Building2, TrendingUp, Star,
} from 'lucide-react';
import { getAdminAnalytics, downloadAppointmentsCsv } from '../../api/adminPg';

// Every number on this page comes from GET /admin/analytics — a real
// aggregation over Postgres (see getAnalytics in adminController.js). The
// old version of this page (data/analyticsData.js, now deleted) fabricated
// booking-source channel mix, ABHA linking rate, patient acquisition
// channels, age demographics, payment-method/city breakdowns, an
// appointment-density heatmap, and a "Saved Reports" scheduling system —
// none of that has any real backing in this schema, so none of it is
// reproduced here. There's also no historical snapshot to compare against,
// so "vs previous period" deltas (which the old page invented) are gone —
// every figure is the real current total.
const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'appointments', label: 'Appointments', icon: Calendar },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'providers', label: 'Providers', icon: Stethoscope },
  { id: 'messaging', label: 'Messaging', icon: MessageSquare },
  { id: 'finance', label: 'Finance', icon: CreditCard },
  { id: 'saved', label: 'Saved Reports', icon: Layers },
];

function fmtMoney(n) {
  const v = Number(n) || 0;
  return `₹${v.toLocaleString('en-IN')}`;
}
function fmtMonth(key) {
  const [y, m] = key.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

function Kpi({ label, value, sub }) {
  return (
    <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
      <div className="mt-2">
        <span className="text-xl font-black text-slate-900">{value}</span>
        {sub && <p className="text-[10px] font-semibold text-slate-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function TrendBars({ data, field, label }) {
  const max = Math.max(1, ...data.map((d) => d[field]));
  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-4">
      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-4">{label} — last 6 months</h3>
      <div className="flex items-end gap-3 h-32">
        {data.map((d) => (
          <div key={d.month} className="flex-1 flex flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-600">{typeof d[field] === 'string' ? fmtMoney(d[field]) : d[field]}</span>
            <div className="w-full bg-slate-100 rounded-t-lg flex items-end" style={{ height: '80px' }}>
              <div
                className="w-full bg-amber-500 rounded-t-lg transition-all"
                style={{ height: `${Math.max(4, (Number(d[field]) / max) * 80)}px` }}
              />
            </div>
            <span className="text-[10px] text-slate-400">{fmtMonth(d.month)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminAnalytics() {
  const [mainTab, setMainTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    getAdminAnalytics()
      .then(setData)
      .catch((err) => setError(err.response?.data?.message || 'Could not load analytics.'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleExportAppointments = async () => {
    setExporting(true);
    try {
      const blob = await downloadAppointmentsCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `appointments-export-${Date.now()}.csv`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminLayout activeTitle="Reports & Analytics">
      <div className="space-y-3 pb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-2xs">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">Reports &amp; Analytics</h1>
              <p className="text-[11px] text-slate-500">Real platform aggregates — every figure below is a live PostgreSQL query.</p>
            </div>
          </div>
          <button
            onClick={handleExportAppointments}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs disabled:opacity-60"
          >
            <DownloadCloud className="h-3.5 w-3.5 text-slate-500" />
            <span>{exporting ? 'Exporting…' : 'Export Appointments CSV'}</span>
          </button>
        </div>

        <div className="p-1 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-1 overflow-x-auto text-xs font-bold">
          {TABS.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setMainTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap ${
                  isActive ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <AdminLoadingState message="Loading real analytics..." />
        ) : error ? (
          <AdminErrorState message={error} onRetry={load} />
        ) : (
          <>
            {mainTab === 'overview' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <Kpi label="Total Patients" value={data.overview.totalPatients} />
                  <Kpi label="Total Doctors" value={data.overview.totalDoctors} sub={`${data.overview.verifiedDoctors} verified`} />
                  <Kpi label="Facilities" value={data.overview.totalOrganizations} sub={`${data.overview.verifiedOrganizations} verified`} />
                  <Kpi label="Appointments" value={data.overview.totalAppointments} />
                  <Kpi label="Completion Rate" value={`${data.overview.completionRatePct}%`} />
                  <Kpi label="Paid Volume" value={fmtMoney(data.overview.grossPaidVolume)} />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <TrendBars data={data.overview.monthlyTrend} field="appointments" label="Appointments" />
                  <TrendBars data={data.overview.monthlyTrend} field="newPatients" label="New Patient Registrations" />
                </div>
              </div>
            )}

            {mainTab === 'appointments' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <Kpi label="Confirmation Rate" value={`${data.appointments.confirmationRatePct}%`} />
                  <Kpi label="Completion Rate" value={`${data.appointments.completionRatePct}%`} />
                  <Kpi label="Cancellation Rate" value={`${data.appointments.cancellationRatePct}%`} />
                  <Kpi label="Rejection Rate" value={`${data.appointments.rejectionRatePct}%`} />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-4">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">By Status</h3>
                    <div className="space-y-2">
                      {Object.entries(data.appointments.byStatus).map(([status, count]) => (
                        <div key={status} className="flex items-center justify-between text-xs">
                          <span className="capitalize text-slate-600">{status}</span>
                          <span className="font-bold text-slate-900">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-4">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">By Type</h3>
                    <div className="space-y-2">
                      {Object.entries(data.appointments.byType).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between text-xs">
                          <span className="capitalize text-slate-600">{type.replace('_', ' ')}</span>
                          <span className="font-bold text-slate-900">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
                  <div className="p-3.5 border-b border-slate-100">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">Top Doctors by Real Volume</h3>
                  </div>
                  {data.appointments.topDoctorsByVolume.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">No appointment data yet.</div>
                  ) : (
                    <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                          <th className="py-2.5 px-3">Doctor</th><th className="py-2.5 px-3">Specialty</th>
                          <th className="py-2.5 px-3">Volume</th><th className="py-2.5 px-3">Completion</th><th className="py-2.5 px-3">Rating</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.appointments.topDoctorsByVolume.map((d) => (
                          <tr key={d.id}>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{d.name}</td>
                            <td className="py-2.5 px-3 text-slate-600">{d.specialty || '—'}</td>
                            <td className="py-2.5 px-3 text-slate-600">{d.volume}</td>
                            <td className="py-2.5 px-3 text-slate-600">{d.completionRatePct}%</td>
                            <td className="py-2.5 px-3 text-slate-600">{d.ratingCount > 0 ? `${d.avgRating.toFixed(1)} (${d.ratingCount})` : 'No ratings yet'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  )}
                </div>
                <AdminEmptyState icon={Calendar} title="Booking-source and schedule-density breakdowns aren't tracked" description="There's no booking-channel field (web / WhatsApp / OPD desk) or slot-utilization heatmap in this schema — that would need new tracking, not something to invent here." />
              </div>
            )}

            {mainTab === 'patients' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <Kpi label="Total Patients" value={data.patients.total} />
                  <Kpi label="Single-Visit" value={data.patients.retention.singleVisit} sub="1 appointment on file" />
                  <Kpi label="Repeat / Frequent" value={data.patients.retention.repeatVisit + data.patients.retention.frequentVisit} sub="2+ appointments on file" />
                </div>
                <TrendBars data={data.patients.registrationTrend} field="newPatients" label="New Patient Registrations" />
                <AdminEmptyState icon={Users} title="Acquisition channel and age demographics aren't tracked" description="Signup source and age/demographic breakdowns aren't captured anywhere in this schema today." />
              </div>
            )}

            {mainTab === 'providers' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <Kpi label="Total Doctors" value={data.providers.totalDoctors} />
                  <Kpi label="Verified" value={data.providers.verifiedDoctors} sub={`${data.providers.unverifiedDoctors} pending`} />
                  <Kpi label="Facilities" value={data.providers.totalOrganizations} />
                  <Kpi label="Verified Facilities" value={data.providers.verifiedOrganizations} />
                </div>
                <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2"><Stethoscope className="h-3.5 w-3.5" /> Doctors by Specialty</h3>
                  {data.providers.bySpecialty.length === 0 ? (
                    <p className="text-xs text-slate-400">No doctors on the platform yet.</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {data.providers.bySpecialty.map((s) => (
                        <div key={s.specialty} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                          <span className="text-slate-600">{s.specialty}</span>
                          <span className="font-bold text-slate-900">{s.doctorCount}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
                  <div className="p-3.5 border-b border-slate-100">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-2"><Building2 className="h-3.5 w-3.5" /> Top Facilities by Real Volume</h3>
                  </div>
                  {data.providers.topFacilitiesByVolume.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">No appointment data yet.</div>
                  ) : (
                    <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                          <th className="py-2.5 px-3">Facility</th><th className="py-2.5 px-3">City</th><th className="py-2.5 px-3">Volume</th><th className="py-2.5 px-3">Completion</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.providers.topFacilitiesByVolume.map((o) => (
                          <tr key={o.id}>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{o.name}</td>
                            <td className="py-2.5 px-3 text-slate-600">{o.city || '—'}</td>
                            <td className="py-2.5 px-3 text-slate-600">{o.volume}</td>
                            <td className="py-2.5 px-3 text-slate-600">{o.completionRatePct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  )}
                </div>
                <AdminEmptyState icon={TrendingUp} title="Average wait time isn't tracked" description="No check-in/seen timestamp exists on an appointment today, so a real wait-time figure can't be computed." />
              </div>
            )}

            {mainTab === 'messaging' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <Kpi label="Total Deliveries" value={data.messaging.totalDeliveries} />
                  <Kpi label="Delivery Rate" value={`${data.messaging.deliveryRatePct}%`} />
                  <Kpi label="Read Rate" value={`${data.messaging.readRatePct}%`} />
                  <Kpi label="Failure Rate" value={`${data.messaging.failureRatePct}%`} />
                </div>
                <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">By Channel</h3>
                  {data.messaging.byChannel.length === 0 ? (
                    <p className="text-xs text-slate-400">No notifications sent yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {data.messaging.byChannel.map((c) => (
                        <div key={c.channel} className="flex items-center justify-between text-xs">
                          <span className="capitalize text-slate-600">{c.channel.replace('_', ' ')}</span>
                          <span className="font-bold text-slate-900">{c.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {mainTab === 'finance' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">Payments by Status</h3>
                  {data.finance.byStatus.length === 0 ? (
                    <p className="text-xs text-slate-400">No payments recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          <th className="py-2 px-2">Status</th><th className="py-2 px-2">Count</th><th className="py-2 px-2">Total Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.finance.byStatus.map((s) => (
                          <tr key={s.status}>
                            <td className="py-2 px-2 capitalize text-slate-700 font-semibold">{s.status}</td>
                            <td className="py-2 px-2 text-slate-600">{s.count}</td>
                            <td className="py-2 px-2 text-slate-900 font-bold">{fmtMoney(s.totalAmount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  )}
                </div>
                <TrendBars data={data.finance.monthlyPaidVolume} field="paidVolume" label="Paid Volume" />
                <AdminEmptyState icon={CreditCard} title="Payment-method and revenue-by-city breakdowns aren't tracked" description="Payments here don't record a UPI / card / netbanking split — that would need new tracking on the Payment model, not something to invent here." />
              </div>
            )}

            {mainTab === 'saved' && (
              <AdminEmptyState
                icon={Star}
                title="Saved & scheduled reports aren't available yet"
                description="Saving a report configuration and re-running it on a schedule needs a real report-definition model, which doesn't exist in PostgreSQL — that's a Phase 2+ decision, not something to fabricate as a fake report history."
              />
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
