import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listMyPatients } from '../../api/patients';
import DoctorLayout from './DoctorLayout';

const STATUS_BADGE = {
  pending: 'bg-warning/15 text-warning',
  confirmed: 'bg-secondary/15 text-secondary',
  completed: 'bg-primary/15 text-primary',
  rejected: 'bg-destructive/10 text-destructive',
  cancelled: 'bg-destructive/10 text-destructive',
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
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  useEffect(() => {
    setLoading(true);
    listMyPatients().then((data) => {
      setPatients(data);
      setLoading(false);
    });
  }, []);

  const stats = useMemo(() => {
    const total = patients.length;
    const withUpcoming = patients.filter((p) => p.pending > 0 || p.confirmed > 0).length;
    const totalVisits = patients.reduce((sum, p) => sum + p.totalAppointments, 0);
    const completedVisits = patients.reduce((sum, p) => sum + (p.completed || 0), 0);
    return { total, withUpcoming, totalVisits, completedVisits };
  }, [patients]);

  const filtered = useMemo(() => {
    let list = patients;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || (p.email || '').toLowerCase().includes(q)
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
      sorted.sort((a, b) => b.totalAppointments - a.totalAppointments);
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

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <MiniStat label="Total Patients" value={stats.total} icon="group" />
          <MiniStat label="Upcoming Visits" value={stats.withUpcoming} icon="event_upcoming" tone="warning" />
          <MiniStat label="Total Visits" value={stats.totalVisits} icon="calendar_month" tone="secondary" />
          <MiniStat label="Completed" value={stats.completedVisits} icon="task_alt" />
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface-container p-4 shadow-sm">
          <div className="flex flex-1 min-w-[220px] items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5">
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">search</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email…"
              className="w-full bg-transparent text-body-sm text-on-surface outline-none placeholder:text-on-surface-variant"
            />
          </div>
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-body-sm text-on-surface outline-none"
          >
            <option value="all">All genders</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-body-sm text-on-surface outline-none"
          >
            <option value="recent">Sort: Most recent visit</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="visits">Sort: Most visits</option>
          </select>
        </div>

        {loading ? (
          <p className="text-body-sm text-on-surface-variant">Loading patients…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface-container p-10 text-center">
            <p className="text-body-sm text-on-surface-variant">
              {patients.length === 0 ? 'No patients yet.' : 'No patients match your filters.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => navigate(`/doctor/patients/${p.id}`)}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-container p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-body-default font-semibold text-primary">
                    {initials(p.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-on-surface">{p.name}</p>
                    <p className="truncate text-caption-label text-on-surface-variant">{p.email}</p>
                  </div>
                  {p.gender && (
                    <span className="flex-shrink-0 rounded-full bg-surface-container-high px-2 py-1 text-[10px] font-medium capitalize text-on-surface-variant">
                      {p.gender}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <div>
                    <p className="text-caption-label uppercase text-on-surface-variant">Visits</p>
                    <p className="text-body-lg font-bold text-on-surface">{p.totalAppointments}</p>
                  </div>
                  <div>
                    <p className="text-caption-label uppercase text-on-surface-variant">Last visit</p>
                    <p className="text-body-sm font-medium text-on-surface">{formatDate(p.lastVisit)}</p>
                  </div>
                </div>

                {p.lastStatus && (
                  <span
                    className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${
                      STATUS_BADGE[p.lastStatus] || STATUS_BADGE.pending
                    }`}
                  >
                    Last status: {p.lastStatus}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}

function MiniStat({ label, value, icon, tone = 'primary' }) {
  const toneClasses = {
    primary: 'bg-primary/10 text-primary',
    warning: 'bg-warning/15 text-warning',
    secondary: 'bg-secondary/15 text-secondary',
  };
  return (
    <div className="rounded-2xl border border-border bg-surface-container p-5 shadow-sm">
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
