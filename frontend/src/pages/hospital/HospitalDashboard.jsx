import HospitalLayout from './HospitalLayout';

const KPIS = [
  { label: 'Total Doctors', value: '148', icon: 'stethoscope', hint: '+12% from last month', hintClass: 'text-primary' },
  { label: 'Active Staff', value: '324', icon: 'badge', hint: 'Currently online', dot: true },
  { label: 'Pending Triage', value: '42', icon: 'hourglass_empty', hint: 'Requires attention', valueClass: 'text-warning' },
];

const ADMISSIONS = [
  { label: 'Mon', pct: 40 },
  { label: 'Tue', pct: 65 },
  { label: 'Wed', pct: 55 },
  { label: 'Thu', pct: 85, active: true },
  { label: 'Fri', pct: 45 },
  { label: 'Sat', pct: 70 },
  { label: 'Sun', pct: 60 },
];

const DEPARTMENTS = [
  { label: 'ICU', pct: 92, color: 'bg-destructive' },
  { label: 'Cardiology', pct: 78, color: 'bg-primary' },
  { label: 'Emergency', pct: 85, color: 'bg-warning' },
  { label: 'Pediatrics', pct: 64, color: 'bg-primary' },
];

const SHIFTS = [
  { name: 'Dr. Sarah Chen', role: 'Senior Physician • ICU' },
  { name: 'Marcus Thorne', role: 'Head Nurse • Emergency' },
  { name: 'Dr. Elena Rodriguez', role: 'Cardiologist • Ward A' },
  { name: 'James Wilson', role: 'Technician • Radiology' },
];

const PERSONNEL_ROLES = [
  { label: 'Administrators', value: 12, icon: 'admin_panel_settings', bg: 'bg-surface-container-high', fg: 'text-on-surface-variant' },
  { label: 'Physicians', value: 148, icon: 'stethoscope', bg: 'bg-primary/15', fg: 'text-primary' },
  { label: 'Reception Staff', value: 86, icon: 'qr_code_2', bg: 'bg-secondary-container/20', fg: 'text-secondary-container' },
];

export default function HospitalDashboard() {
  const occupied = 128;
  const capacity = 148;
  const occupancyPct = Math.round((occupied / capacity) * 100);
  const circumference = 2 * Math.PI * 16;
  const offset = circumference * (1 - occupancyPct / 100);

  return (
    <HospitalLayout>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-h1-mobile text-on-background">Facility Status</h1>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Real-time metrics and system health for central administration.
            </p>
          </div>
          <button className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-4 py-2 text-body-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface">
            <span className="material-symbols-outlined text-[18px]">download</span>
            Export Report
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {KPIS.map((kpi) => (
            <div key={kpi.label} className="rounded-2xl border border-border bg-surface-container p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-caption-label uppercase text-on-surface-variant">{kpi.label}</p>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">{kpi.icon}</span>
              </div>
              <div className={`text-stat-number ${kpi.valueClass || 'text-on-surface'}`}>{kpi.value}</div>
              <p className="mt-1 flex items-center gap-1.5 text-caption-label text-on-surface-variant">
                {kpi.dot && <span className="h-2 w-2 rounded-full bg-primary" />}
                {kpi.hintClass && <span className={`font-medium ${kpi.hintClass}`}>{kpi.hint.split(' ')[0]}</span>}
                {kpi.hintClass ? kpi.hint.split(' ').slice(1).join(' ') : kpi.hint}
              </p>
            </div>
          ))}

          <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 to-transparent p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-caption-label uppercase text-on-surface-variant">Bed Occupancy</p>
              <span className="material-symbols-outlined text-[18px] text-primary">bed</span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-stat-number text-on-surface">
                  {occupied} <span className="text-body-sm font-normal text-on-surface-variant">/ {capacity}</span>
                </div>
                <p className="mt-1 text-caption-label text-on-surface-variant">{occupancyPct}% Occupied</p>
              </div>
              <div className="relative flex h-12 w-12 items-center justify-center">
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                  <circle cx="18" cy="18" r="16" fill="none" stroke="var(--color-surface-container-high)" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="var(--color-primary)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm lg:col-span-2">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-h3 text-on-surface">Patient Admission Trends</h3>
                <p className="text-body-sm text-on-surface-variant">Weekly intake volume</p>
              </div>
              <span className="flex items-center gap-1.5 text-caption-label text-on-surface-variant">
                <span className="h-2 w-2 rounded-full bg-primary" /> Admissions
              </span>
            </div>
            <div className="flex h-48 items-end gap-2 px-2">
              {ADMISSIONS.map((bar) => (
                <div
                  key={bar.label}
                  className={`flex-1 rounded-t-md transition-all hover:bg-primary ${
                    bar.active ? 'bg-primary' : 'bg-surface-container-high'
                  }`}
                  style={{ height: `${bar.pct}%` }}
                />
              ))}
            </div>
            <div className="mt-4 flex justify-between px-1 text-caption-label text-on-surface-variant">
              {ADMISSIONS.map((bar) => (
                <span key={bar.label}>{bar.label}</span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
            <h3 className="mb-4 text-h3 text-on-surface">Departmental Occupancy</h3>
            <div className="space-y-4">
              {DEPARTMENTS.map((dept) => (
                <div key={dept.label} className="space-y-2">
                  <div className="flex justify-between text-body-sm">
                    <span className="font-medium text-on-surface">{dept.label}</span>
                    <span className="text-on-surface-variant">{dept.pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
                    <div className={`h-full ${dept.color}`} style={{ width: `${dept.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-6 lg:col-span-2">
            <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-container shadow-sm sm:flex-row">
              <div className="flex w-full items-center justify-center bg-gradient-to-br from-primary/20 to-surface-container-high sm:w-2/5">
                <span className="material-symbols-outlined text-[64px] text-primary/50">local_hospital</span>
              </div>
              <div className="w-full p-6 sm:w-3/5">
                <span className="mb-3 inline-flex w-fit items-center rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-on-primary">
                  Facility Update
                </span>
                <h3 className="mb-2 text-h3 text-on-surface">New MRI Wing Operational</h3>
                <p className="mb-6 text-body-sm text-on-surface-variant">
                  The state-of-the-art imaging center is now fully integrated with central systems, increasing scan capacity by 40%.
                </p>
                <button className="inline-flex items-center gap-1 text-body-sm font-medium text-primary hover:text-primary-hover">
                  View Details
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-h3 text-on-surface">Upcoming Shifts</h3>
                <span className="rounded-full bg-primary/15 px-2 py-1 text-caption-label font-medium text-primary">
                  Next Block: 14:00 - 22:00
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {SHIFTS.map((shift) => (
                  <div
                    key={shift.name}
                    className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-surface-container-high/50"
                  >
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface-container-high">
                      <span className="material-symbols-outlined text-on-surface-variant">person</span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-body-sm font-semibold text-on-surface">{shift.name}</p>
                      <p className="truncate text-caption-label text-on-surface-variant">{shift.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col rounded-2xl border border-border bg-surface-container p-6 shadow-sm">
            <h3 className="text-h3 text-on-surface">Active Personnel Roles</h3>
            <p className="mb-4 text-body-sm text-on-surface-variant">Current shift distribution</p>
            <ul className="mb-6 flex-1 space-y-4">
              {PERSONNEL_ROLES.map((role) => (
                <li key={role.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${role.bg}`}>
                      <span className={`material-symbols-outlined text-[16px] ${role.fg}`}>{role.icon}</span>
                    </div>
                    <span className="text-body-sm font-medium text-on-surface">{role.label}</span>
                  </div>
                  <span className="text-body-sm font-semibold text-on-surface">{role.value}</span>
                </li>
              ))}
            </ul>
            <button className="mt-auto w-full rounded-md border border-border py-2 text-body-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface">
              Manage Roles
            </button>
          </div>
        </div>
      </div>
    </HospitalLayout>
  );
}
