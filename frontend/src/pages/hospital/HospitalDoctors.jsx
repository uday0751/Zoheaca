import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import { listHospitalDoctors } from '../../api/hospital';

const STATUS_STYLES = {
  active: 'bg-primary/10 text-primary',
  away: 'bg-warning/10 text-warning',
  inactive: 'bg-surface-container-highest text-on-surface-variant',
};

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export default function HospitalDoctors() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeSpecialty, setActiveSpecialty] = useState('all');

  const load = async () => {
    setLoading(true);
    const docs = await listHospitalDoctors();
    setDoctors(docs);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const specialties = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialty).filter(Boolean))).sort(),
    [doctors]
  );

  const stats = useMemo(() => {
    const active = doctors.filter((d) => d.status === 'active').length;
    const unverified = doctors.filter((d) => !d.verified).length;
    return {
      total: doctors.length,
      active,
      unverified,
      specialties: specialties.length,
    };
  }, [doctors, specialties]);

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      const matchesSpecialty = activeSpecialty === 'all' || d.specialty === activeSpecialty;
      if (!matchesSpecialty) return false;
      if (!q) return true;
      return (
        d.user?.name?.toLowerCase().includes(q) ||
        d.specialty?.toLowerCase().includes(q) ||
        d.clinicName?.toLowerCase().includes(q)
      );
    });
  }, [doctors, search, activeSpecialty]);

  return (
    <HospitalLayout>
      <div className="flex w-full flex-col">
        {/* Top action bar */}
        <div className="sticky top-16 z-10 flex flex-col gap-4 border-b border-border bg-background/80 p-8 backdrop-blur-md md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-h2 text-on-surface">Doctor Management</h1>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Manage doctors affiliated with your facility — access, credentials, and scheduling.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">
                search
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, specialty or clinic"
                className="w-72 rounded-full border border-border bg-surface-container-low py-2 pl-10 pr-4 text-body-sm text-on-surface outline-none transition-all focus:ring-2 focus:ring-primary/30"
                type="text"
              />
            </div>
            <button
              onClick={() => navigate('/hospital/doctors/add')}
              className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-body-sm font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-hover hover:shadow-md"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Add Doctor
            </button>
          </div>
        </div>

        {/* Stat cards */}
        <div className="px-8 pt-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative overflow-hidden rounded-2xl bg-surface-container-highest p-6 transition-transform duration-300 hover:scale-[1.02]">
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-primary/10 blur-2xl" />
              <div className="relative z-10 mb-4 flex items-start justify-between">
                <p className="text-caption-label uppercase tracking-wider text-on-surface-variant">
                  Total Doctors
                </p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-primary">
                  <span className="material-symbols-outlined">groups</span>
                </div>
              </div>
              <div className="relative z-10">
                <h2 className="text-stat-number text-on-surface">{stats.total}</h2>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-secondary-container/20 p-6 transition-transform duration-300 hover:scale-[1.02]">
              <div className="absolute -bottom-6 -right-6 h-32 w-32 rounded-full bg-secondary/10 blur-3xl" />
              <div className="relative z-10 mb-4 flex items-start justify-between">
                <p className="text-caption-label uppercase tracking-wider text-on-surface-variant">
                  Active Physicians
                </p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-secondary">
                  <span className="material-symbols-outlined">stethoscope</span>
                </div>
              </div>
              <div className="relative z-10">
                <h2 className="text-stat-number text-on-surface">{stats.active}</h2>
                <div className="mt-2 text-body-sm text-on-surface-variant">
                  {stats.total ? Math.round((stats.active / stats.total) * 100) : 0}% of roster
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-destructive/10 p-6 transition-transform duration-300 hover:scale-[1.02]">
              <div className="relative z-10 mb-4 flex items-start justify-between">
                <p className="text-caption-label uppercase tracking-wider text-on-surface-variant">
                  Pending Verification
                </p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-lowest/50 text-destructive">
                  <span className="material-symbols-outlined">pending_actions</span>
                </div>
              </div>
              <div className="relative z-10">
                <h2 className="text-stat-number text-on-surface">{stats.unverified}</h2>
                <div className="mt-2 text-body-sm font-semibold text-destructive">
                  {stats.unverified ? 'Review required' : 'All clear'}
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-surface-container-highest p-6 transition-transform duration-300 hover:scale-[1.02]">
              <div className="relative z-10 mb-4 flex items-start justify-between">
                <p className="text-caption-label uppercase tracking-wider text-on-surface-variant">
                  Specialties Coverage
                </p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-outline">
                  <span className="material-symbols-outlined">category</span>
                </div>
              </div>
              <div className="relative z-10">
                <h2 className="text-stat-number text-on-surface">{stats.specialties}</h2>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 px-8 py-8">
          <div className="overflow-hidden rounded-3xl border border-border bg-surface-container-low shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-surface-bright/40 p-6">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveSpecialty('all')}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-body-sm font-semibold transition-colors ${
                    activeSpecialty === 'all'
                      ? 'bg-surface-container-highest text-on-surface'
                      : 'text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  All
                  <span className="rounded-full bg-surface-container px-2 py-0.5 text-[12px] text-on-surface-variant">
                    {doctors.length}
                  </span>
                </button>
                {specialties.map((spec) => (
                  <button
                    key={spec}
                    onClick={() => setActiveSpecialty(spec)}
                    className={`rounded-lg px-4 py-2 text-body-sm font-medium transition-colors ${
                      activeSpecialty === spec
                        ? 'bg-surface-container-highest text-on-surface font-semibold'
                        : 'text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {spec}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-bright/30 text-caption-label text-on-surface-variant">
                    <th className="p-4 pl-6 font-medium">Doctor</th>
                    <th className="p-4 font-medium">Specialty</th>
                    <th className="p-4 font-medium">Clinic</th>
                    <th className="p-4 pr-6 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-body-sm text-on-surface">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-on-surface-variant">
                        Loading doctors…
                      </td>
                    </tr>
                  ) : filteredDoctors.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-on-surface-variant">
                        No doctors match this view.
                      </td>
                    </tr>
                  ) : (
                    filteredDoctors.map((doc) => (
                      <tr
                        key={doc._id}
                        onClick={() => navigate(`/hospital/doctors/${doc._id}`)}
                        className="group cursor-pointer transition-colors hover:bg-surface-container/40"
                      >
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-body-sm font-semibold text-primary">
                              {initials(doc.user?.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-on-surface transition-colors group-hover:text-primary">
                                {doc.user?.name}
                              </div>
                              <div className="truncate text-[13px] text-on-surface-variant">
                                {doc.experienceYears} yrs experience
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">{doc.specialty}</td>
                        <td className="p-4 text-on-surface-variant">{doc.clinicName}</td>
                        <td className="p-4 pr-6">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[12px] font-semibold capitalize ${
                              STATUS_STYLES[doc.status] || STATUS_STYLES.inactive
                            }`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {doc.status}
                          </span>
                          {!doc.verified && (
                            <span className="ml-2 inline-flex items-center gap-2 rounded-full bg-destructive/10 px-2.5 py-1 text-[12px] font-semibold text-destructive">
                              Pending Verification
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-border bg-surface-container-low p-4">
              <span className="text-[13px] text-on-surface-variant">
                Showing {filteredDoctors.length} of {doctors.length} doctors
              </span>
            </div>
          </div>
        </div>
      </div>

    </HospitalLayout>
  );
}
