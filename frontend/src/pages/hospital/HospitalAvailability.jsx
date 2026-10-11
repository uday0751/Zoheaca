import React, { useState, useMemo, useEffect } from 'react';
import HospitalLayout from './HospitalLayout';
import { listHospitalAvailability } from '../../api/hospital';
import EmptyState from './components/ui/EmptyState';
import { CardSkeletonRow, Skeleton } from './components/ui/Skeleton';
import {
  Stethoscope,
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Building2,
  Users,
  MapPin,
  ShieldCheck,
  Search,
  Filter,
  Plus,
  RefreshCw,
  Activity,
  Bed,
  Phone,
  Eye,
  Edit,
  Radio,
  Share2,
} from 'lucide-react';

const DAY_LABELS = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

// Real weekly DoctorAvailability rows for every doctor affiliated with
// this org. There is no live clinical duty-status ("In Surgery", "On
// Emergency Call") or operating-theatre model anywhere in the schema —
// those are honestly represented as "not tracked" rather than a
// fabricated live broadcast.
function toClinicianRow(d) {
  const hasHours = (d.availability || []).length > 0;
  return {
    id: d.doctorId,
    name: d.name || 'Unknown doctor',
    specialty: 'General',
    clinicName: d.clinicName,
    status: d.status === 'active' ? (hasHours ? 'Schedule on file' : 'No schedule set') : 'Inactive affiliation',
    availability: d.availability || [],
  };
}

export default function HospitalAvailability() {
  const [clinicians, setClinicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('LiveMatrix');
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('All');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listHospitalAvailability()
      .then((rows) => { if (!cancelled) setClinicians(rows.map(toClinicianRow)); })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setClinicians([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // Real weekly schedule grouped by day, derived from the same real
  // DoctorAvailability rows the roster matrix above uses.
  const weeklySchedule = useMemo(() => {
    const byDay = new Map(DAY_ORDER.map((d) => [d, []]));
    for (const c of clinicians) {
      for (const slot of c.availability) {
        if (byDay.has(slot.dayOfWeek)) byDay.get(slot.dayOfWeek).push(`${c.name} (${slot.startTime}–${slot.endTime})`);
      }
    }
    return DAY_ORDER.map((day) => ({ day: DAY_LABELS[day], entries: byDay.get(day) }));
  }, [clinicians]);

  // Filtered clinicians
  const filteredClinicians = useMemo(() => {
    return clinicians.filter((doc) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = doc.name.toLowerCase().includes(q);
        const matchClinic = doc.clinicName?.toLowerCase().includes(q);
        if (!matchName && !matchClinic) return false;
      }
      return true;
    });
  }, [clinicians, searchQuery]);

  return (
    <HospitalLayout activeTitle="Doctor Availability & Duty Roster">
      <div className="space-y-6 pb-12">

        {/* ── 1. Top Header ── */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-200 shadow-xs">
                <Stethoscope className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Doctor Availability &amp; Duty Roster
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              Real weekly consultation hours for every doctor affiliated with this facility.
            </p>
          </div>
        </div>

        {/* ── 2. Real Roster KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          
          {/* KPI 1: Total affiliated doctors */}
          <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between text-slate-400 mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Affiliated Doctors</span>
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">{clinicians.length}</div>
            <p className="text-[11px] text-emerald-700 font-bold mt-1">Active affiliation with this org</p>
          </div>

          {/* KPI 2: With a real schedule on file */}
          <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between text-slate-400 mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Schedule On File</span>
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {clinicians.filter((d) => d.availability.length > 0).length}
            </div>
            <p className="text-[11px] text-emerald-700 font-bold mt-1">Weekly hours configured</p>
          </div>

          {/* KPI 3: Missing a schedule */}
          <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-300 transition-all">
            <div className="flex items-center justify-between text-slate-400 mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">No Schedule Set</span>
              <div className="w-2 h-2 rounded-full bg-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {clinicians.filter((d) => d.availability.length === 0).length}
            </div>
            <p className="text-[11px] text-amber-700 font-bold mt-1">Needs weekly hours added</p>
          </div>

          {/* KPI 4: Total weekly slots */}
          <div className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-xs hover:border-purple-300 transition-all">
            <div className="flex items-center justify-between text-slate-400 mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Weekly Availability Blocks</span>
              <div className="w-2 h-2 rounded-full bg-purple-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {clinicians.reduce((sum, d) => sum + d.availability.length, 0)}
            </div>
            <p className="text-[11px] text-purple-700 font-bold mt-1">Across all affiliated doctors</p>
          </div>

        </div>

        {/* ── 3. Multi-View Navigation Tabs ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'LiveMatrix', label: '🩺 Live Clinician Roster Matrix' },
              { id: 'WeeklyRoster', label: '📅 7-Day Weekly Duty Schedule' },
              { id: 'OperatingTheatre', label: '🔪 Modular OT Theatre Schedule' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-[#0FA87A] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab 1: Live Clinician Roster Matrix ── */}
        {activeTab === 'LiveMatrix' && (
          <div className="space-y-4">
            
            {/* Filter & Search Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              
              {/* Search */}
              <div className="relative w-full sm:w-96">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by doctor name or clinic…"
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:border-[#0FA87A] focus:bg-white focus:outline-none transition"
                />
              </div>

            </div>

            {/* Clinician Cards Grid */}
            {loading ? (
              <CardSkeletonRow count={3} />
            ) : loadError ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
                <EmptyState icon={Stethoscope} tone="error" title="Unable to load the roster" description={loadError} />
              </div>
            ) : filteredClinicians.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
                <EmptyState
                  icon={Stethoscope}
                  title={clinicians.length === 0 ? 'No doctors affiliated yet' : 'No doctors match this search'}
                  description={clinicians.length === 0 ? 'Doctors associated with this hospital will appear here.' : 'Try a different search term.'}
                />
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredClinicians.map((doc) => {
                const hasSchedule = doc.availability.length > 0;
                return (
                  <div
                    key={doc.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-[#0FA87A] transition-all flex flex-col justify-between space-y-4"
                  >
                    <div>
                      {/* Top Row: Name & Status Badge */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 font-bold text-sm border border-emerald-100 shrink-0">
                            {doc.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')}
                          </div>
                          <div>
                            <h3 className="font-extrabold text-slate-900 text-sm">{doc.name}</h3>
                            <p className="text-xs font-semibold text-slate-600">{doc.clinicName || 'Not on file'}</p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 text-[10.5px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                            hasSchedule
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${hasSchedule ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                          {doc.status}
                        </span>
                      </div>

                      {/* Real weekly hours */}
                      <div className="mt-3.5 space-y-1.5 text-xs">
                        {hasSchedule ? (
                          doc.availability.map((slot) => (
                            <div key={slot.id} className="flex items-center gap-2 text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100">
                              <Clock className="h-3.5 w-3.5 text-[#0FA87A] shrink-0" />
                              <span className="font-semibold text-slate-900">{DAY_LABELS[slot.dayOfWeek] || slot.dayOfWeek}</span>
                              <span className="text-slate-500">{slot.startTime}–{slot.endTime}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-slate-400 text-[11px]">No weekly hours configured yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        )}

        {/* ── Tab 2: Weekly Availability Schedule ── */}
        {activeTab === 'WeeklyRoster' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">7-Day Weekly Availability</h3>
              <p className="text-xs text-slate-500">Real weekly consultation hours, grouped by day, for every doctor affiliated with this facility.</p>
            </div>

            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-xl" />)}
              </div>
            ) : loadError ? (
              <EmptyState icon={Calendar} tone="error" title="Unable to load the schedule" description={loadError} />
            ) : (
              <div className="space-y-3">
                {weeklySchedule.map((row) => (
                  <div key={row.day} className="rounded-xl border border-slate-100 p-3.5">
                    <p className="font-bold text-slate-900 text-xs mb-1.5">{row.day}</p>
                    {row.entries.length === 0 ? (
                      <p className="text-[11px] text-slate-400">No doctors scheduled.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {row.entries.map((entry, i) => (
                          <span key={i} className="text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                            {entry}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab 3: Operating Theatre Schedule ── */}
        {activeTab === 'OperatingTheatre' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Not available yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Operating-theatre scheduling isn&apos;t tracked in PostgreSQL yet — there&apos;s no theatre, surgical-team, or procedure model. This is planned as a later platform capability, not something this page can show honestly today.
            </p>
          </div>
        )}

      </div>

    </HospitalLayout>
  );
}
