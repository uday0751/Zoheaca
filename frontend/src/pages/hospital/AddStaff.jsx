import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import { createHospitalStaff } from '../../api/hospital';
import { STAFF_ROLES, ROLE_META, PERMISSIONS } from '../../constants/staffRoles';

const EMPTY_FORM = { name: '', email: '', password: '', phone: '', staffRole: 'receptionist', permissions: [] };

const STEPS = [
  { id: 1, label: 'Basic Info', icon: 'person' },
  { id: 2, label: 'Role & Access', icon: 'admin_panel_settings' },
  { id: 3, label: 'Review', icon: 'fact_check' },
];

function StepIndicator({ current }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-surface-container-low p-4">
      {STEPS.map((step, idx) => {
        const isDone = step.id < current;
        const isActive = step.id === current;
        return (
          <div key={step.id} className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-body-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary text-on-primary ring-4 ring-primary/20'
                    : isDone
                    ? 'bg-primary/20 text-primary'
                    : 'bg-surface-container-highest text-on-surface-variant'
                }`}
              >
                {isDone ? <span className="material-symbols-outlined text-[18px]">check</span> : step.id}
              </div>
              <span
                className={`hidden text-body-sm sm:block ${
                  isActive ? 'font-medium text-on-surface' : 'text-on-surface-variant'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`h-[2px] w-8 ${step.id < current ? 'bg-primary' : 'bg-surface-container-highest'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function FieldLabel({ children }) {
  return <label className="text-caption-label uppercase tracking-wider text-on-surface-variant">{children}</label>;
}

function TextInput({ field, label, type = 'text', form, setForm, required = true, placeholder }) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel>{label}</FieldLabel>
      <input
        required={required}
        type={type}
        placeholder={placeholder}
        value={form[field]}
        onChange={(e) => setForm({ ...form, [field]: e.target.value })}
        className="rounded-xl border border-border bg-surface-bright px-4 py-3 text-body-default text-on-surface outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
    </div>
  );
}

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <div className="rounded-2xl bg-surface-container-low p-6 shadow-sm md:p-8">
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        <div>
          <h2 className="text-h3 text-on-surface">{title}</h2>
          {subtitle && <p className="mt-1 text-body-sm text-on-surface-variant">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <div className="h-6 w-11 rounded-full bg-surface-container-highest transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full" />
    </label>
  );
}

function CopyField({ label, value, masked = false }) {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(!masked);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard access denied — value is still selectable on screen
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label className="text-caption-label uppercase tracking-widest text-on-surface-variant">{label}</label>
      )}
      <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low p-3 transition-colors hover:bg-surface-container">
        <div className="flex flex-1 items-center gap-3 overflow-hidden">
          <span className="truncate font-mono text-body-lg font-medium tracking-wider text-on-surface">
            {revealed ? value : '•'.repeat(Math.max(value.length, 8))}
          </span>
          {masked && (
            <button
              type="button"
              onClick={() => setRevealed(!revealed)}
              className="shrink-0 rounded-md p-2 text-on-surface-variant transition-colors hover:text-on-surface"
              title="Toggle visibility"
            >
              <span className="material-symbols-outlined text-[20px]">
                {revealed ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          )}
        </div>
        <div className="h-6 w-px shrink-0 bg-outline-variant/30" />
        <button
          type="button"
          onClick={handleCopy}
          className="flex shrink-0 items-center gap-2 rounded-md p-2 font-medium text-primary transition-colors hover:bg-primary/10 hover:text-primary-hover"
        >
          <span className="material-symbols-outlined text-[20px]">{copied ? 'check' : 'content_copy'}</span>
          <span className="hidden text-body-sm sm:inline">{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>
    </div>
  );
}

function SuccessScreen({ staff, password, onAddAnother, onGoToDirectory }) {
  const name = staff.user?.name || 'The staff member';
  const email = staff.user?.email || '';
  const roleLabel = ROLE_META[staff.staffRole]?.label || staff.staffRole;

  return (
    <div className="relative flex min-h-[calc(100vh-64px)] w-full items-center justify-center overflow-hidden p-6 md:p-12">
      <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
      <div className="pointer-events-none absolute left-1/4 top-1/4 z-0 h-96 w-96 rounded-full bg-primary/10 blur-[100px]" />

      <div className="z-10 flex w-full max-w-2xl flex-col items-center rounded-3xl bg-surface-container-low p-8 text-center shadow-xl md:p-12">
        <div className="relative mb-8 h-24 w-24">
          <div className="absolute inset-0 animate-ping rounded-full bg-primary/20 opacity-75" />
          <div className="relative flex h-full w-full items-center justify-center rounded-full bg-primary/15 text-primary shadow-lg">
            <span className="material-symbols-outlined text-5xl">check_circle</span>
          </div>
        </div>

        <h1 className="mb-4 text-h1 tracking-tight text-on-surface">Staff Account Created</h1>
        <p className="mb-10 max-w-lg text-body-lg text-on-surface-variant">
          {name} has been added as {roleLabel}. Share these credentials so they can log in.
        </p>

        <div className="mb-10 w-full rounded-2xl bg-surface-container p-1">
          <div className="rounded-xl bg-surface-container-low p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-outline-variant/30 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <span className="material-symbols-outlined">lock</span>
              </div>
              <h2 className="m-0 text-h3 text-on-surface">Login Credentials</h2>
            </div>
            <div className="flex flex-col gap-6 text-left">
              <CopyField label="Login Email" value={email} />
              <div>
                <div className="mb-2 flex items-end justify-between">
                  <label className="text-caption-label uppercase tracking-widest text-on-surface-variant">
                    Temporary Password
                  </label>
                  <span className="flex items-center gap-1 rounded bg-warning/10 px-2 py-1 text-caption-label text-warning">
                    <span className="material-symbols-outlined text-[14px]">info</span>
                    Shown once
                  </span>
                </div>
                <CopyField label="" value={password} masked />
              </div>
            </div>
          </div>
        </div>

        <div className="mb-10 flex w-full items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-left text-body-sm text-on-surface-variant shadow-sm">
          <span className="material-symbols-outlined mt-0.5 shrink-0 text-primary">info</span>
          <p className="m-0 leading-relaxed">
            For security reasons, this temporary password is only shown here — it isn't stored anywhere you can
            retrieve it later. Share it with {name} through a secure channel.
          </p>
        </div>

        <div className="flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
          <button
            onClick={onAddAnother}
            className="flex items-center justify-center gap-2 rounded-xl border border-outline px-8 py-3 text-body-lg font-medium text-on-surface transition-all duration-200 hover:border-primary hover:text-primary"
          >
            <span className="material-symbols-outlined">person_add</span>
            Add Another Staff
          </button>
          <button
            onClick={onGoToDirectory}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3 text-body-lg font-medium text-on-primary shadow-sm transition-all duration-200 hover:bg-primary-hover hover:shadow-md"
          >
            Go to Staff Management
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AddStaff() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = STAFF_ROLES.includes(searchParams.get('role')) ? searchParams.get('role') : 'receptionist';

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ ...EMPTY_FORM, staffRole: initialRole });
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('idle');
  const [createdStaff, setCreatedStaff] = useState(null);

  const completion = useMemo(() => {
    const required = ['name', 'email', 'password'];
    const done = required.filter((f) => form[f]?.trim()).length;
    return Math.round((done / required.length) * 100);
  }, [form]);

  const togglePermission = (value) => {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(value)
        ? f.permissions.filter((p) => p !== value)
        : [...f.permissions, value],
    }));
  };

  const canContinueFromStep1 = form.name && form.email && form.password;

  const handleSubmit = async () => {
    setStatus('loading');
    setError(null);
    try {
      const staff = await createHospitalStaff(form);
      setCreatedStaff(staff);
      setStatus('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create staff member');
      setStatus('idle');
    }
  };

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, staffRole: initialRole });
    setCreatedStaff(null);
    setStatus('idle');
    setStep(1);
  };

  if (status === 'success' && createdStaff) {
    return (
      <HospitalLayout>
        <SuccessScreen
          staff={createdStaff}
          password={form.password}
          onAddAnother={resetForm}
          onGoToDirectory={() => navigate('/hospital/staff')}
        />
      </HospitalLayout>
    );
  }

  return (
    <HospitalLayout>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 px-8 py-10">
        {/* Header & Stepper */}
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <button
              onClick={() => navigate('/hospital/staff')}
              className="mb-2 flex items-center gap-1 text-body-sm text-on-surface-variant transition-colors hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              Back to Staff Management
            </button>
            <h1 className="text-h1 tracking-tight text-on-surface">Add Staff Member</h1>
            <p className="mt-1 text-body-lg text-on-surface-variant">
              Step {step}: {STEPS[step - 1].label}
            </p>
          </div>
          <StepIndicator current={step} />
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left column: form content */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            {step === 1 && (
              <SectionCard icon="person" title="Personal Details" subtitle="Basic identification and login contact">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <TextInput field="name" label="Full name" form={form} setForm={setForm} placeholder="e.g. Rita Owens" />
                  </div>
                  <TextInput field="phone" label="Phone" type="tel" form={form} setForm={setForm} required={false} placeholder="+1 (555) 000-0000" />
                  <TextInput field="email" label="Email" type="email" form={form} setForm={setForm} placeholder="staff@example.com" />
                  <TextInput field="password" label="Temporary password" type="password" form={form} setForm={setForm} />
                </div>
              </SectionCard>
            )}

            {step === 2 && (
              <>
                <SectionCard icon="badge" title="Role" subtitle="What this staff member primarily does day-to-day">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {STAFF_ROLES.map((role) => {
                      const meta = ROLE_META[role];
                      const active = form.staffRole === role;
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setForm({ ...form, staffRole: role })}
                          className={`flex items-start gap-3 rounded-xl p-4 text-left transition-colors ${
                            active
                              ? 'bg-primary/10 ring-2 ring-primary'
                              : 'bg-surface-container hover:bg-surface-container-high'
                          }`}
                        >
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                              active ? 'bg-primary/20 text-primary' : 'bg-surface-container-high text-on-surface-variant'
                            }`}
                          >
                            <span className="material-symbols-outlined">{meta.icon}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-on-surface">{meta.label}</p>
                            <p className="mt-0.5 text-caption-label text-on-surface-variant">{meta.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </SectionCard>

                <SectionCard icon="key" title="Permissions" subtitle="Grant only what this role needs">
                  <div className="flex flex-col divide-y divide-border rounded-xl border border-border">
                    {PERMISSIONS.map((p) => (
                      <div key={p.value} className="flex items-start justify-between gap-4 p-3.5">
                        <div>
                          <p className="text-body-sm font-medium text-on-surface">{p.label}</p>
                          <p className="mt-0.5 text-caption-label text-on-surface-variant">{p.description}</p>
                        </div>
                        <Toggle checked={form.permissions.includes(p.value)} onChange={() => togglePermission(p.value)} />
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </>
            )}

            {step === 3 && (
              <>
                <SectionCard icon="person" title="Personal Summary">
                  <div className="grid grid-cols-1 gap-y-6 gap-x-8 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Full Name</span>
                      <span className="text-body-default font-medium text-on-surface">{form.name || '—'}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Contact</span>
                      <span className="text-body-default font-medium text-on-surface">
                        {form.phone || '—'}
                        <br />
                        <span className="text-body-sm font-normal text-on-surface-variant">{form.email}</span>
                      </span>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard icon="badge" title="Role & Permissions">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                        <span className="material-symbols-outlined">{ROLE_META[form.staffRole].icon}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-on-surface">{ROLE_META[form.staffRole].label}</p>
                        <p className="text-caption-label text-on-surface-variant">{ROLE_META[form.staffRole].description}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {form.permissions.length === 0 ? (
                        <span className="text-body-sm text-on-surface-variant">No permissions granted.</span>
                      ) : (
                        form.permissions.map((p) => (
                          <span
                            key={p}
                            className="rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-medium text-on-surface-variant"
                          >
                            {PERMISSIONS.find((perm) => perm.value === p)?.label || p}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </SectionCard>

                {error && <div className="rounded-xl bg-destructive/10 p-4 text-body-sm text-destructive">{error}</div>}

                <div className="flex items-center justify-between pb-4 pt-2">
                  <button
                    onClick={() => setStep(2)}
                    className="flex items-center gap-2 rounded-xl px-6 py-4 text-body-lg font-medium text-on-surface transition-colors hover:bg-surface-container-highest"
                  >
                    <span className="material-symbols-outlined">arrow_back</span>
                    Back
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={status === 'loading'}
                    className="flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-body-lg font-bold text-on-primary shadow-sm transition-all hover:bg-primary-hover hover:shadow-md disabled:opacity-60"
                  >
                    {status === 'loading' ? 'Creating…' : 'Submit & Create Account'}
                    <span className="material-symbols-outlined">
                      {status === 'loading' ? 'progress_activity' : 'rocket_launch'}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right column: checklist + actions (steps 1–2 only) */}
          {step < 3 && (
            <div className="sticky top-24 flex flex-col gap-6 lg:col-span-4">
              <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-low p-6 shadow-sm">
                <h3 className="mb-6 flex items-center gap-2 text-h3 text-on-surface">
                  <span className="material-symbols-outlined text-primary">checklist</span>
                  Requirement Checklist
                </h3>
                <div className="space-y-4">
                  {[
                    { label: 'Full name', done: !!form.name },
                    { label: 'Email', done: !!form.email },
                    { label: 'Password', done: !!form.password },
                  ].map((item) => (
                    <div key={item.label} className="flex items-start gap-3">
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${
                          item.done ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant text-transparent'
                        }`}
                      >
                        <span className="material-symbols-outlined text-sm font-bold">check</span>
                      </div>
                      <p
                        className={`text-body-default font-medium ${
                          item.done ? 'text-on-surface-variant line-through' : 'text-on-surface'
                        }`}
                      >
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-8 border-t border-outline-variant/30 pt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-caption-label uppercase text-on-surface-variant">Completion</span>
                    <span className="text-caption-label font-bold text-primary">{completion}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
                      style={{ width: `${completion}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => {
                    if (step === 1 && canContinueFromStep1) setStep(2);
                    else if (step === 2) setStep(3);
                  }}
                  disabled={step === 1 && !canContinueFromStep1}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 text-body-lg font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {step === 1 ? 'Continue to Role & Access' : 'Proceed to Review'}
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>
                {step === 2 && (
                  <button
                    onClick={() => setStep(1)}
                    className="w-full py-2 text-body-sm text-on-surface-variant transition-colors hover:text-on-surface"
                  >
                    Back to Basic Info
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </HospitalLayout>
  );
}
