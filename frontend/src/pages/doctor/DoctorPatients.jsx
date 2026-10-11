import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listMyPatients } from '../../api/patients';
import DoctorLayout from './DoctorLayout';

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
  if (!dateStr) return 'No visits yet';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function DoctorPatients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  useEffect(() => {
    setLoading(true);
    setLoadError(null);
    listMyPatients()
      .then((data) => {
        setPatients(data || []);
      })
      .catch((err) => {
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setPatients([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const stats = useMemo(() => {
    const total = patients.length;
    const withUpcoming = patients.filter((p) => p.pending > 0 || p.confirmed > 0).length;
    const totalVisits = patients.reduce((sum, p) => sum + (p.totalAppointments || 0), 0);
    const completedVisits = patients.reduce((sum, p) => sum + (p.completed || 0), 0);
    return { total, withUpcoming, totalVisits, completedVisits };
  }, [patients]);

  const filtered = useMemo(() => {
    let list = patients;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || (p.email || '').toLowerCase().includes(q) || (p.condition || '').toLowerCase().includes(q)
      );
    }
    if (genderFilter !== 'all') {
      list = list.filter((p) => p.gender === genderFilter);
    }
    const sorted = [...list];
    if (sortBy === 'recent') {
      sorted.sort((a, b) => (b.lastVisit || '').localeCompare(a.lastVisit || ''));
    } else if (sortBy === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'visits') {
      sorted.sort((a, b) => (b.totalAppointments || 0) - (a.totalAppointments || 0));
    }
    return sorted;
  }, [patients, search, genderFilter, sortBy]);

  return (
    <DoctorLayout>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 p-8">
        <div>
          <h1 className="text-h1-mobile text-on-background">Patients</h1>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            Everyone who has booked an appointment with you.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MiniStat label="Total Patients" value={stats.total} icon="group" tone="emerald" trend="Active database" />
          <MiniStat label="Upcoming Visits" value={stats.withUpcoming} icon="event_upcoming" tone="amber" trend="Scheduled" />
          <MiniStat label="Total Visits" value={stats.totalVisits} icon="calendar_month" tone="indigo" trend="All time" />
          <MiniStat label="Completed" value={stats.completedVisits} icon="task_alt" tone="teal" trend="High satisfaction" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-1 min-w-[260px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-700 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500 transition-all">
            <span className="material-symbols-outlined text-[18px] text-slate-400">search</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name, email, condition..."
              className="w-full bg-transparent outline-none placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none hover:border-emerald-300 shadow-2xs"
            >
              <option value="all">All genders</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none hover:border-emerald-300 shadow-2xs"
            >
              <option value="recent">Sort: Most recent visit</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="visits">Sort: Most visits</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-xs font-medium text-slate-500">Loading patients database…</p>
        ) : loadError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-12 text-center shadow-xs">
            <p className="text-xs font-medium text-rose-700">{loadError}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              {patients.length === 0 ? 'No patients found.' : 'No patients match your search filters.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                onClick={() => navigate(`/doctor/patients/${p.id}`)}
                className="group relative flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-all hover:border-emerald-300 hover:shadow-md cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-emerald-700 font-bold ring-2 ring-emerald-100">
                      {p.avatar ? (
                        <img src={p.avatar} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-sm font-bold text-emerald-700">{initials(p.name)}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 leading-tight group-hover:text-emerald-600 transition-colors">
                        {p.name}
                      </h3>
                      <p className="truncate text-xs text-slate-500 mt-0.5">{p.email}</p>
                      {p.mrn && (
                        <span className="inline-block text-[10px] font-mono font-semibold text-slate-400 mt-0.5">
                          {p.mrn} • {p.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  {p.gender && (
                    <span className="flex-shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold capitalize text-slate-600">
                      {p.gender}
                    </span>
                  )}
                </div>

                {p.condition && (
                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Primary Condition:</span> {p.condition}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Visits</p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">{p.totalAppointments}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Last Visit</p>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5">{formatDate(p.lastVisit)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Blood Group</p>
                    <p className="text-xs font-bold text-emerald-600 mt-0.5">{p.bloodGroup || 'O+'}</p>
                  </div>
                </div>

                {p.lastStatus && (
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_BADGE[p.lastStatus] || STATUS_BADGE.pending}`}>
                      {p.lastStatus}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                      View Record →
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}

function MiniStat({ label, value, icon, tone = 'emerald', trend }) {
  const toneMap = {
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100' },
    teal: { bg: 'bg-teal-50', text: 'text-teal-600', border: 'border-teal-100' },
    indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600', border: 'border-indigo-100' },
  };
  const t = toneMap[tone] || toneMap.emerald;

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-slate-300 transition-all">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${t.bg} ${t.text} border ${t.border}`}>
          <span className="material-symbols-outlined text-[18px]">{icon}</span>
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between">
        <span className="text-2xl font-extrabold text-slate-900 leading-none">{value}</span>
        {trend && (
          <span className="rounded bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200">
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
