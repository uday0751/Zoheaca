import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import { listHospitalStaff } from '../../api/hospital';
import { STAFF_ROLES, ROLE_META, PERMISSIONS } from '../../constants/staffRoles';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export default function HospitalStaff() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState('receptionist');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    const list = await listHospitalStaff();
    setStaff(list);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const roleStats = useMemo(() => {
    return STAFF_ROLES.map((role) => {
      const members = staff.filter((s) => s.staffRole === role);
      const privileges = new Set(members.flatMap((m) => m.permissions || []));
      return { role, count: members.length, privileges: privileges.size };
    });
  }, [staff]);

  const roster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff
      .filter((s) => s.staffRole === selectedRole)
      .filter((s) => {
        if (!q) return true;
        return s.user?.name?.toLowerCase().includes(q) || s.user?.email?.toLowerCase().includes(q);
      });
  }, [staff, selectedRole, search]);

  const activeMeta = ROLE_META[selectedRole];

  return (
    <HospitalLayout>
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-8 overflow-hidden p-8">
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-primary/5 blur-[120px]" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-secondary/5 blur-[100px]" />

        {/* Header */}
        <header className="z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">shield_person</span>
              <span className="text-caption-label uppercase tracking-widest text-primary">Security &amp; Access</span>
            </div>
            <h1 className="text-h1 text-on-surface">Staff Management</h1>
            <p className="mt-2 max-w-2xl text-body-default text-on-surface-variant">
              Manage front-desk and coordination staff, grouped by role. Doctors are managed separately under
              Doctors.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              disabled
              title="Audit logs are coming soon"
              className="flex cursor-not-allowed items-center gap-2 rounded-xl bg-surface-container-high px-5 py-3 text-body-sm font-semibold text-on-surface-variant opacity-60"
            >
              <span className="material-symbols-outlined text-[20px]">history</span>
              Audit Logs
            </button>
            <button
              onClick={() => navigate(`/hospital/staff/add?role=${selectedRole}`)}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-body-sm font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-hover hover:shadow-md"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Add Staff
            </button>
          </div>
        </header>

        {/* Main grid */}
        <div className="z-10 grid w-full flex-1 grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: role list */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <div className="relative w-full">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/50">
                search
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff by name or email..."
                type="text"
                className="w-full rounded-xl bg-surface-container py-3 pl-12 pr-4 text-body-default text-on-surface outline-none transition-colors placeholder:text-on-surface-variant/50 hover:bg-surface-container-high focus:bg-surface-container-highest focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex flex-col gap-3">
              {roleStats.map(({ role, count, privileges }) => {
                const meta = ROLE_META[role];
                const active = role === selectedRole;
                return (
                  <button
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    className={`group relative flex w-full items-start gap-4 overflow-hidden rounded-2xl p-5 text-left transition-transform hover:scale-[1.01] ${
                      active
                        ? 'bg-primary/10 shadow-sm'
                        : 'bg-surface-container hover:bg-surface-container-high'
                    }`}
                  >
                    {active && <div className="absolute bottom-0 left-0 top-0 w-1 rounded-l-2xl bg-primary" />}
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                        active ? 'bg-primary/20' : 'bg-surface-container-high group-hover:bg-surface-variant/30'
                      }`}
                    >
                      <span className={`material-symbols-outlined ${active ? 'text-primary' : 'text-on-surface-variant'}`}>
                        {meta.icon}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-body-lg font-semibold text-on-surface">{meta.label}</h3>
                      <p className="mt-1 line-clamp-1 text-body-sm text-on-surface-variant">{meta.description}</p>
                      <div className="mt-3 flex items-center gap-4">
                        <div className="flex items-center gap-1.5 text-[12px] font-medium text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px]">group</span> {count}{' '}
                          {count === 1 ? 'User' : 'Users'}
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px] font-medium text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px]">key</span> {privileges} Privileges
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: roster for selected role */}
          <div className="relative flex flex-col overflow-hidden rounded-3xl bg-surface-container-lowest shadow-lg lg:col-span-8">
            <div className="sticky top-0 z-20 flex flex-col justify-between gap-4 border-b border-surface-container-high bg-surface-container-lowest/90 p-6 backdrop-blur-md sm:flex-row sm:items-center md:p-8">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                  <span className="material-symbols-outlined text-[28px] text-primary">{activeMeta.icon}</span>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="m-0 text-h2-mobile leading-none text-on-surface md:text-h2">{activeMeta.label}</h2>
                    <span className="rounded-md bg-surface-variant/20 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">
                      {roleStats.find((r) => r.role === selectedRole)?.count || 0} on team
                    </span>
                  </div>
                  <p className="mt-1 text-body-sm text-on-surface-variant">{activeMeta.description}</p>
                </div>
              </div>
              <button
                onClick={() => navigate(`/hospital/staff/add?role=${selectedRole}`)}
                className="shrink-0 rounded-xl bg-primary px-5 py-2.5 text-body-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover"
              >
                Add {activeMeta.label}
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-6 md:p-8">
              {loading ? (
                <p className="text-body-sm text-on-surface-variant">Loading staff…</p>
              ) : roster.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-outline-variant py-16 text-center">
                  <span className="material-symbols-outlined text-4xl text-on-surface-variant">
                    {activeMeta.icon}
                  </span>
                  <p className="text-body-default text-on-surface-variant">
                    {search
                      ? 'No staff match this search.'
                      : `No staff have been assigned the ${activeMeta.label} role yet.`}
                  </p>
                  {!search && (
                    <button
                      onClick={() => navigate(`/hospital/staff/add?role=${selectedRole}`)}
                      className="mt-1 rounded-xl bg-primary px-5 py-2.5 text-body-sm font-semibold text-on-primary hover:bg-primary-hover"
                    >
                      Add {activeMeta.label}
                    </button>
                  )}
                </div>
              ) : (
                roster.map((s) => (
                  <div
                    key={s._id}
                    onClick={() => navigate(`/hospital/staff/${s._id}`)}
                    className="flex cursor-pointer flex-col gap-4 rounded-2xl bg-surface p-5 transition-colors hover:bg-surface-container-low sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-body-sm font-semibold text-primary">
                        {initials(s.user?.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-body-default font-semibold text-on-surface">{s.user?.name}</p>
                        <p className="truncate text-body-sm text-on-surface-variant">{s.user?.email}</p>
                        {s.user?.phone && (
                          <p className="text-caption-label text-on-surface-variant">{s.user.phone}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end sm:pl-4">
                      {s.permissions?.length ? (
                        s.permissions.map((p) => (
                          <span
                            key={p}
                            className="rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-medium text-on-surface-variant"
                          >
                            {PERMISSIONS.find((perm) => perm.value === p)?.label || p}
                          </span>
                        ))
                      ) : (
                        <span className="text-caption-label text-on-surface-variant">No permissions granted</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </HospitalLayout>
  );
}
