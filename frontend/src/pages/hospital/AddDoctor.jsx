import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import { createHospitalDoctor } from '../../api/hospital';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  phone: '',
  specialty: '',
  experienceYears: '',
  bio: '',
  clinicName: '',
  clinicAddress: '',
  consultationFee: '',
};

const DAYS = [
  { value: 'mon', label: 'Mon' },
  { value: 'tue', label: 'Tue' },
  { value: 'wed', label: 'Wed' },
  { value: 'thu', label: 'Thu' },
  { value: 'fri', label: 'Fri' },
  { value: 'sat', label: 'Sat' },
  { value: 'sun', label: 'Sun' },
];

const STEPS = [
  { id: 1, label: 'Basic Info', icon: 'person' },
  { id: 2, label: 'Practice Details', icon: 'work' },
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
  return (
    <label className="text-caption-label uppercase tracking-wider text-on-surface-variant">{children}</label>
  );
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

function CopyField({ label, value, masked = false }) {
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(!masked);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard access denied — nothing to do, the value is still selectable on screen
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

function SuccessScreen({ doctor, password, onAddAnother, onGoToDirectory }) {
  const name = doctor.user?.name || 'The doctor';
  const email = doctor.user?.email || '';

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

        <h1 className="mb-4 text-h1 tracking-tight text-on-surface">Physician Profile Created</h1>
        <p className="mb-10 max-w-lg text-body-lg text-on-surface-variant">
          {name} has been successfully onboarded. Share these credentials so they can log in to their doctor
          dashboard.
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
            retrieve it later. Share it with {name} through a secure channel; they can change it after logging in.
          </p>
        </div>

        <div className="flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
          <button
            onClick={onAddAnother}
            className="flex items-center justify-center gap-2 rounded-xl border border-outline px-8 py-3 text-body-lg font-medium text-on-surface transition-all duration-200 hover:border-primary hover:text-primary"
          >
            <span className="material-symbols-outlined">person_add</span>
            Add Another Doctor
          </button>
          <button
            onClick={onGoToDirectory}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3 text-body-lg font-medium text-on-primary shadow-sm transition-all duration-200 hover:bg-primary-hover hover:shadow-md"
          >
            Go to Directory
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AddDoctor() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [workingHours, setWorkingHours] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('idle');
  const [createdDoctor, setCreatedDoctor] = useState(null);

  const completion = useMemo(() => {
    const required = ['name', 'email', 'password', 'specialty'];
    const done = required.filter((f) => form[f]?.trim()).length;
    return Math.round((done / required.length) * 100);
  }, [form]);

  const addWorkingHourRow = () => {
    setWorkingHours([...workingHours, { day: 'mon', start: '09:00', end: '17:00' }]);
  };
  const updateWorkingHourRow = (idx, patch) => {
    setWorkingHours(workingHours.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };
  const removeWorkingHourRow = (idx) => {
    setWorkingHours(workingHours.filter((_, i) => i !== idx));
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    setDocuments([...documents, ...files.map((f) => ({ name: f.name, size: f.size }))]);
    e.target.value = '';
  };
  const removeDocument = (idx) => {
    setDocuments(documents.filter((_, i) => i !== idx));
  };

  const canContinueFromStep1 = form.name && form.email && form.password && form.specialty;
  const canContinueFromStep2 = form.consultationFee && form.clinicName && form.clinicAddress;

  const handleSubmit = async () => {
    setStatus('loading');
    setError(null);
    try {
      const doctor = await createHospitalDoctor({
        ...form,
        experienceYears: Number(form.experienceYears) || 0,
        consultationFee: Number(form.consultationFee) || 0,
        workingHours,
      });
      setCreatedDoctor(doctor);
      setStatus('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create doctor');
      setStatus('idle');
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setWorkingHours([]);
    setDocuments([]);
    setCreatedDoctor(null);
    setStatus('idle');
    setStep(1);
  };

  if (status === 'success' && createdDoctor) {
    return (
      <HospitalLayout>
        <SuccessScreen
          doctor={createdDoctor}
          password={form.password}
          onAddAnother={resetForm}
          onGoToDirectory={() => navigate('/hospital/doctors')}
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
              onClick={() => navigate('/hospital/doctors')}
              className="mb-2 flex items-center gap-1 text-body-sm text-on-surface-variant transition-colors hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              Back to Doctors
            </button>
            <h1 className="text-h1 tracking-tight text-on-surface">Add Doctor Profile</h1>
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
              <>
                <SectionCard icon="person" title="Personal Details" subtitle="Basic identification and contact information">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <TextInput field="name" label="Full name" form={form} setForm={setForm} placeholder="e.g. Dr. Jane Smith" />
                    </div>
                    <TextInput field="phone" label="Phone" type="tel" form={form} setForm={setForm} required={false} placeholder="+1 (555) 000-0000" />
                    <TextInput field="email" label="Email" type="email" form={form} setForm={setForm} placeholder="doctor@example.com" />
                    <TextInput field="password" label="Temporary password" type="password" form={form} setForm={setForm} />
                  </div>
                </SectionCard>

                <SectionCard
                  icon="medical_information"
                  title="Professional Identity"
                  subtitle="Specialization and experience"
                >
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <TextInput field="specialty" label="Specialty" form={form} setForm={setForm} placeholder="e.g. Cardiology" />
                    <TextInput
                      field="experienceYears"
                      label="Experience (years)"
                      type="number"
                      form={form}
                      setForm={setForm}
                      required={false}
                      placeholder="0"
                    />
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <FieldLabel>Bio (optional)</FieldLabel>
                      <textarea
                        rows={3}
                        value={form.bio}
                        onChange={(e) => setForm({ ...form, bio: e.target.value })}
                        placeholder="Short professional summary shown on the doctor's public profile"
                        className="rounded-xl border border-border bg-surface-bright px-4 py-3 text-body-default text-on-surface outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </div>
                </SectionCard>
              </>
            )}

            {step === 2 && (
              <>
                <SectionCard icon="storefront" title="Clinic & Consultation" subtitle="Where and how this doctor sees patients">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <TextInput field="clinicName" label="Clinic / department name" form={form} setForm={setForm} />
                    <TextInput field="consultationFee" label="Consultation fee" type="number" form={form} setForm={setForm} placeholder="0" />
                    <div className="md:col-span-2">
                      <TextInput field="clinicAddress" label="Clinic address" form={form} setForm={setForm} />
                    </div>
                  </div>
                </SectionCard>

                <SectionCard icon="schedule" title="Working Hours" subtitle="Optional — add the days and hours this doctor is available">
                  <div className="flex flex-col gap-3">
                    {workingHours.map((row, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-container p-3">
                        <select
                          value={row.day}
                          onChange={(e) => updateWorkingHourRow(idx, { day: e.target.value })}
                          className="rounded-lg border border-border bg-surface-bright px-3 py-2 text-body-sm text-on-surface outline-none focus:border-primary"
                        >
                          {DAYS.map((d) => (
                            <option key={d.value} value={d.value}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="time"
                          value={row.start}
                          onChange={(e) => updateWorkingHourRow(idx, { start: e.target.value })}
                          className="rounded-lg border border-border bg-surface-bright px-3 py-2 text-body-sm text-on-surface outline-none focus:border-primary"
                        />
                        <span className="text-on-surface-variant">to</span>
                        <input
                          type="time"
                          value={row.end}
                          onChange={(e) => updateWorkingHourRow(idx, { end: e.target.value })}
                          className="rounded-lg border border-border bg-surface-bright px-3 py-2 text-body-sm text-on-surface outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => removeWorkingHourRow(idx)}
                          className="ml-auto rounded-full p-2 text-destructive transition-colors hover:bg-destructive/10"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addWorkingHourRow}
                      className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant py-3 text-body-sm font-medium text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]">add</span>
                      Add a time slot
                    </button>
                  </div>
                </SectionCard>

                <SectionCard icon="upload_file" title="Credential Documents" subtitle="Optional — attach for your own records; verification workflow is coming soon">
                  <div
                    onClick={() => document.getElementById('doctor-doc-input').click()}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-outline-variant/60 bg-surface-container p-8 text-center transition-colors hover:border-primary/50 hover:bg-surface-container-high"
                  >
                    <span className="material-symbols-outlined mb-3 text-4xl text-on-surface-variant">cloud_upload</span>
                    <p className="mb-1 text-body-default font-medium text-on-surface">Click to browse files</p>
                    <p className="text-body-sm text-on-surface-variant">PDF, JPG or PNG</p>
                    <input id="doctor-doc-input" type="file" multiple className="hidden" onChange={handleFileSelect} />
                  </div>
                  {documents.length > 0 && (
                    <div className="mt-4 flex flex-col gap-2">
                      {documents.map((doc, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg bg-surface-container p-3">
                          <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined text-primary">description</span>
                            <span className="text-body-sm text-on-surface">{doc.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeDocument(idx)}
                            className="rounded-full p-1.5 text-destructive transition-colors hover:bg-destructive/10"
                          >
                            <span className="material-symbols-outlined text-[16px]">close</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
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

                <SectionCard icon="work" title="Professional Profile">
                  <div className="grid grid-cols-1 gap-y-6 gap-x-8 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Specialty</span>
                      <span className="text-body-default font-medium text-on-surface">{form.specialty || '—'}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Experience</span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-h2 text-primary">{form.experienceYears || 0}</span>
                        <span className="text-body-default text-on-surface-variant">years</span>
                      </div>
                    </div>
                    {form.bio && (
                      <div className="flex flex-col gap-1 sm:col-span-2">
                        <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Bio</span>
                        <span className="text-body-default text-on-surface">{form.bio}</span>
                      </div>
                    )}
                  </div>
                </SectionCard>

                <SectionCard icon="storefront" title="Practice Details">
                  <div className="grid grid-cols-1 gap-y-6 gap-x-8 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Clinic / Department</span>
                      <span className="text-body-default font-medium text-on-surface">{form.clinicName || '—'}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Consultation Fee</span>
                      <span className="text-body-default font-medium text-on-surface">
                        {form.consultationFee ? `$${form.consultationFee}` : '—'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Address</span>
                      <span className="text-body-default text-on-surface">{form.clinicAddress || '—'}</span>
                    </div>
                    {workingHours.length > 0 && (
                      <div className="flex flex-col gap-2 sm:col-span-2">
                        <span className="text-caption-label uppercase tracking-wider text-on-surface-variant">Working Hours</span>
                        <div className="flex flex-wrap gap-2">
                          {workingHours.map((row, idx) => (
                            <span key={idx} className="rounded-full bg-surface-container px-3 py-1 text-body-sm text-on-surface-variant">
                              {DAYS.find((d) => d.value === row.day)?.label} {row.start}–{row.end}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </SectionCard>

                {documents.length > 0 && (
                  <SectionCard icon="folder" title="Attached Documents">
                    <div className="flex flex-col gap-2">
                      {documents.map((doc, idx) => (
                        <div key={idx} className="flex items-center gap-3 rounded-lg bg-surface-container p-3">
                          <span className="material-symbols-outlined text-primary">description</span>
                          <span className="text-body-sm text-on-surface">{doc.name}</span>
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                )}

                {error && (
                  <div className="rounded-xl bg-destructive/10 p-4 text-body-sm text-destructive">{error}</div>
                )}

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
                    {status === 'loading' ? 'Creating…' : 'Submit & Create Profile'}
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
                    { label: 'Specialty', done: !!form.specialty },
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
                    else if (step === 2 && canContinueFromStep2) setStep(3);
                  }}
                  disabled={step === 1 ? !canContinueFromStep1 : !canContinueFromStep2}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 text-body-lg font-medium text-on-primary shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {step === 1 ? 'Continue to Practice Details' : 'Proceed to Review'}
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
