import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import { listHospitalDoctors, listHospitalAppointments } from '../../api/hospital';

const STATUS_BADGE = {
  pending: 'bg-warning/15 text-warning',
  assigned: 'bg-secondary/15 text-secondary',
  confirmed: 'bg-primary/15 text-primary',
  rejected: 'bg-destructive/10 text-destructive',
  blocked: 'bg-destructive/10 text-destructive',
  completed: 'bg-surface-container-high text-on-surface-variant',
  cancelled: 'bg-surface-container-high text-on-surface-variant',
};

const STATUS_STYLES = {
  active: 'bg-primary/10 text-primary',
  away: 'bg-warning/10 text-warning',
  inactive: 'bg-surface-container-highest text-on-surface-variant',
};

const DAY_LABELS = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function MetricCard({ icon, tone, value, label }) {
  return (
    <div className="flex flex-col rounded-2xl bg-surface-container-low p-5 shadow-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-md">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full ${tone}`}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <p className="mb-1 text-stat-number text-on-surface">{value}</p>
      <p className="text-body-sm text-on-surface-variant">{label}</p>
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="rounded-2xl bg-surface-container-low p-6 shadow-sm">
      <h3 className="mb-4 text-caption-label font-bold uppercase tracking-wider text-on-surface-variant">
        {title}
      </h3>
      {children}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-body-sm text-on-surface-variant">{label}</span>
      <span className="text-body-sm font-bold text-on-surface">{value}</span>
    </div>
  );
}

export default function DoctorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      setNotFound(false);
      try {
        const [doctors, appts] = await Promise.all([listHospitalDoctors(), listHospitalAppointments()]);
        if (cancelled) return;
        const found = (doctors || []).find((d) => d._id === id);
        if (!found) {
          setNotFound(true);
        } else {
          setDoctor(found);
          setAppointments(appts || []);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const doctorAppointments = useMemo(() => {
    if (!doctor) return [];
    const doctorUserId = doctor.user?._id;
    return appointments
      .filter((a) => a.doctor?._id === doctorUserId || a.requestedDoctor?._id === doctorUserId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [appointments, doctor]);

  const metrics = useMemo(() => {
    const uniquePatients = new Set(doctorAppointments.map((a) => a.patient?._id)).size;
    const pending = doctorAppointments.filter((a) => ['pending', 'assigned'].includes(a.status)).length;
    const upcoming = doctorAppointments.filter((a) => a.status === 'confirmed').length;
    const completed = doctorAppointments.filter((a) => a.status === 'completed').length;
    return { uniquePatients, pending, upcoming, completed };
  }, [doctorAppointments]);

  const sortedWorkingHours = useMemo(() => {
    if (!doctor?.workingHours) return [];
    return [...doctor.workingHours].sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day));
  }, [doctor]);

  if (loading) {
    return (
      <HospitalLayout>
        <div className="p-8 text-body-sm text-on-surface-variant">Loading doctor profile…</div>
      </HospitalLayout>
    );
  }

  if (loadError) {
    return (
      <HospitalLayout>
        <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
          <span className="material-symbols-outlined text-4xl text-destructive">error</span>
          <p className="text-body-default text-on-surface-variant">{loadError}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-primary px-5 py-2.5 text-body-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Retry
          </button>
        </div>
      </HospitalLayout>
    );
  }

  if (notFound) {
    return (
      <HospitalLayout>
        <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant">person_off</span>
          <p className="text-body-default text-on-surface-variant">This doctor could not be found.</p>
          <button
            onClick={() => navigate('/hospital/doctors')}
            className="rounded-xl bg-primary px-5 py-2.5 text-body-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Back to Doctors
          </button>
        </div>
      </HospitalLayout>
    );
  }

  return (
    <HospitalLayout>
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 px-8 py-10">
        <button
          onClick={() => navigate('/hospital/doctors')}
          className="flex w-fit items-center gap-1 text-body-sm text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Doctors
        </button>

        {/* Header */}
        <section className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <h1 className="text-h1-mobile md:text-h1 tracking-tight text-on-surface">{doctor.user?.name}</h1>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-caption-label font-bold uppercase tracking-wider ${
                  STATUS_STYLES[doctor.status] || STATUS_STYLES.inactive
                }`}
              >
                {doctor.status}
              </span>
              {!doctor.verified && (
                <span className="inline-flex items-center rounded-full bg-destructive/10 px-3 py-1 text-caption-label font-bold uppercase tracking-wider text-destructive">
                  Pending Verification
                </span>
              )}
            </div>
            <p className="text-body-lg text-on-surface-variant">
              {doctor.specialty} • {doctor.clinicName}
            </p>
          </div>
          <button
            disabled
            title="Editing doctor profiles is coming soon"
            className="flex cursor-not-allowed items-center gap-2 rounded-xl bg-surface-container-highest px-5 py-2.5 text-body-default text-on-surface-variant opacity-60 shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">edit</span>
            Edit Profile
          </button>
        </section>

        {/* Bento grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <div className="flex flex-col items-center rounded-2xl bg-surface-container-low p-6 text-center shadow-sm">
              <div className="mb-4 flex h-28 w-28 items-center justify-center rounded-full bg-primary/15 text-h1 text-primary">
                {initials(doctor.user?.name)}
              </div>
              <h2 className="mb-1 text-h3 text-on-surface">{doctor.user?.name}</h2>
              <p className="mb-6 text-body-sm text-on-surface-variant">{doctor.specialty} Department</p>
              <div className="flex w-full flex-col gap-3">
                <div className="flex items-center gap-4 rounded-xl bg-surface-container/50 p-3 text-left transition-colors hover:bg-surface-container">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                    <span className="material-symbols-outlined">mail</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-caption-label text-on-surface-variant">EMAIL</p>
                    <p className="truncate text-body-sm font-medium text-on-surface">{doctor.user?.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 rounded-xl bg-surface-container/50 p-3 text-left transition-colors hover:bg-surface-container">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <span className="material-symbols-outlined">call</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-caption-label text-on-surface-variant">PHONE</p>
                    <p className="truncate text-body-sm font-medium text-on-surface">
                      {doctor.user?.phone || 'Not provided'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <InfoCard title="Practice Details">
              <div className="flex flex-col gap-4">
                <InfoRow label="Clinic / Department" value={doctor.clinicName} />
                <InfoRow label="Consultation Fee" value={`$${doctor.consultationFee}`} />
                <div className="h-px w-full bg-outline-variant/30" />
                <div className="flex flex-col gap-1">
                  <span className="text-body-sm text-on-surface-variant">Address</span>
                  <span className="text-body-sm font-medium text-on-surface">{doctor.clinicAddress}</span>
                </div>
              </div>
            </InfoCard>

            <InfoCard title="Working Hours">
              {sortedWorkingHours.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">No working hours set yet.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {sortedWorkingHours.map((row, idx) => (
                    <div key={idx} className="flex items-center justify-between rounded-lg bg-surface-container/50 px-3 py-2">
                      <span className="text-body-sm font-bold text-on-surface">{DAY_LABELS[row.day]}</span>
                      <span className="text-body-sm text-on-surface-variant">
                        {row.start} – {row.end}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </InfoCard>

            <InfoCard title="Account">
              <div className="flex flex-col gap-4">
                <InfoRow label="Verification" value={doctor.verified ? 'Verified' : 'Pending'} />
                <InfoRow label="Member Since" value={formatDate(doctor.createdAt)} />
                <div className="flex flex-col gap-1">
                  <span className="text-body-sm text-on-surface-variant">Login Email</span>
                  <span className="truncate text-body-sm font-bold text-on-surface">{doctor.user?.email}</span>
                </div>
              </div>
            </InfoCard>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard icon="groups" tone="bg-primary/10 text-primary" value={metrics.uniquePatients} label="Total Patients" />
              <MetricCard icon="pending_actions" tone="bg-warning/10 text-warning" value={metrics.pending} label="Pending Requests" />
              <MetricCard icon="event_available" tone="bg-secondary/10 text-secondary" value={metrics.upcoming} label="Upcoming Confirmed" />
              <MetricCard icon="task_alt" tone="bg-primary/10 text-primary" value={metrics.completed} label="Completed" />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <InfoCard title="Professional Identity">
                <div className="flex flex-col gap-4">
                  <InfoRow label="Specialization" value={doctor.specialty} />
                  <InfoRow label="Experience" value={`${doctor.experienceYears || 0} Years`} />
                  <InfoRow label="Consultation Fee" value={`$${doctor.consultationFee}`} />
                </div>
              </InfoCard>
              <InfoCard title="Bio">
                <p className="text-body-sm text-on-surface-variant">
                  {doctor.bio || 'No bio has been added for this doctor yet.'}
                </p>
              </InfoCard>
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl bg-surface-container-low shadow-sm">
              <div className="flex items-center justify-between p-6 pb-4">
                <h3 className="text-h3 text-on-surface">Recent Appointments</h3>
                <button
                  onClick={() => navigate('/hospital/appointments')}
                  className="flex items-center gap-1 text-body-sm font-medium text-primary hover:text-primary-hover"
                >
                  View All
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </button>
              </div>
              {doctorAppointments.length === 0 ? (
                <p className="px-6 pb-6 text-body-sm text-on-surface-variant">No appointments for this doctor yet.</p>
              ) : (
                <div className="flex flex-col">
                  {doctorAppointments.slice(0, 5).map((appt) => (
                    <div
                      key={appt._id}
                      className="flex items-center justify-between border-t border-border px-6 py-4 transition-colors hover:bg-surface-container/40"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-highest text-body-sm font-bold text-on-surface">
                          {initials(appt.patient?.name)}
                        </div>
                        <div>
                          <p className="text-body-default font-medium text-on-surface">{appt.patient?.name}</p>
                          <p className="text-caption-label text-on-surface-variant">
                            {appt.notes || 'General consultation'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-body-sm font-medium text-on-surface">{appt.timeSlot}</p>
                          <p className="text-caption-label text-on-surface-variant">{appt.date}</p>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                            STATUS_BADGE[appt.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {appt.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </HospitalLayout>
  );
}
