import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { listDoctors } from '../../api/doctors';
import { bookAppointment, myAppointments } from '../../api/appointments';
import PatientLayout from './PatientLayout';

const STATUS_BADGE = {
  pending: 'bg-warning/15 text-warning',
  confirmed: 'bg-secondary/15 text-secondary',
  completed: 'bg-primary/15 text-primary',
  rejected: 'bg-destructive/10 text-destructive',
  cancelled: 'bg-destructive/10 text-destructive',
};

function parseApptDate(appt) {
  const parts = (appt.date || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

const CATEGORIES = [
  { label: 'Cardiology', icon: 'cardiology', query: 'cardio' },
  { label: 'Orthopedics', icon: 'orthopedics', query: 'orthop' },
  { label: 'Lab Tests', icon: 'biotech', path: '/patient/lab-tests' },
  { label: 'General Surgery', icon: 'medical_services', query: 'general surgery' },
];

export default function FindDoctors() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [booking, setBooking] = useState(null);
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    listDoctors()
      .then(setDoctors)
      .finally(() => setLoading(false));
    myAppointments()
      .then(setAppointments)
      .catch(() => setAppointments([]));
  }, []);

  const doctorLookup = useMemo(() => {
    const map = new Map();
    doctors.forEach((doc) => map.set(doc.user._id, doc));
    return map;
  }, [doctors]);

  const nextAppointment = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return appointments
      .filter((a) => (a.status === 'pending' || a.status === 'confirmed') && parseApptDate(a) && parseApptDate(a) >= today)
      .sort((a, b) => `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`))[0];
  }, [appointments]);

  const recentlyBooked = useMemo(() => appointments.slice(0, 5), [appointments]);

  const filteredDoctors = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return doctors;
    return doctors.filter((doc) =>
      [doc.user.name, doc.specialty, doc.clinicName].some((field) => field?.toLowerCase().includes(term))
    );
  }, [doctors, query]);

  const handleSearch = (e) => {
    e.preventDefault();
  };

  const handleCategory = (cat) => {
    if (cat.path) {
      navigate(cat.path);
      return;
    }
    setQuery(cat.query);
  };

  return (
    <PatientLayout>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 bg-background p-8">
        <header className="flex flex-col gap-8">
          <div className="z-10 flex flex-col gap-2 text-center">
            <h1 className="text-h1 tracking-tight text-on-background">
              Find your doctor and book an appointment
            </h1>
            <p className="mx-auto max-w-2xl text-body-lg text-on-surface-variant">
              Welcome back, {user?.name?.split(' ')[0]}. Discover top specialists near you.
            </p>
          </div>
          <form onSubmit={handleSearch} className="relative z-10 mx-auto w-full max-w-3xl">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
              search
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-container py-4 pl-12 pr-32 text-body-default text-on-surface shadow-sm outline-none placeholder:text-on-surface-variant focus:ring-2 focus:ring-primary/50"
              placeholder="Search by disease, surgery, problem, or doctor name..."
              type="text"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-primary px-6 py-2 font-medium text-on-primary transition-colors hover:bg-primary/90"
            >
              Search
            </button>
          </form>
        </header>

        <section className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              onClick={() => handleCategory(cat)}
              className="group flex aspect-square flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface-container p-6 text-center transition-colors hover:border-primary/50"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform group-hover:scale-110">
                <span className="material-symbols-outlined text-[32px]">{cat.icon}</span>
              </div>
              <span className="text-body-default font-medium text-on-surface">{cat.label}</span>
            </button>
          ))}
        </section>

        {query ? (
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-body-lg font-semibold text-on-surface">Results for "{query}"</h2>
              <button
                onClick={() => setQuery('')}
                className="text-body-sm text-on-surface-variant hover:text-on-surface"
              >
                Clear search
              </button>
            </div>

            {loading ? (
              <p className="text-body-sm text-on-surface-variant">Loading doctors…</p>
            ) : filteredDoctors.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant">No verified doctors match this search yet.</p>
            ) : (
              <div className="grid gap-4">
                {filteredDoctors.map((doc) => (
                  <div
                    key={doc._id}
                    className="rounded-xl border border-border bg-surface-container p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-medium text-on-surface">{doc.user.name}</h3>
                        <p className="text-body-sm text-on-surface-variant">
                          {doc.specialty} · {doc.experienceYears} yrs experience
                        </p>
                        <p className="mt-1 text-body-sm text-on-surface-variant">
                          {doc.clinicName} — {doc.clinicAddress}
                        </p>
                        <p className="mt-1 text-body-sm font-medium text-primary">₹{doc.consultationFee}</p>
                      </div>
                      <button
                        onClick={() => setBooking(doc)}
                        className="flex-shrink-0 rounded-md bg-primary px-4 py-2 text-body-sm font-medium text-on-primary hover:bg-primary/90"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="flex flex-col gap-8">
            <section>
              {nextAppointment ? (
                <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-surface-container p-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <span className="material-symbols-outlined">event_available</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-caption-label font-semibold uppercase tracking-wide text-on-surface-variant">
                          Next appointment
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                            STATUS_BADGE[nextAppointment.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {nextAppointment.status}
                        </span>
                      </div>
                      <h3 className="font-medium text-on-surface">
                        {nextAppointment.doctor?.name || 'Doctor to be assigned'}
                      </h3>
                      <p className="text-body-sm text-on-surface-variant">
                        {(nextAppointment.doctor && doctorLookup.get(nextAppointment.doctor._id)?.specialty) ||
                          'Consultation'}{' '}
                        · {nextAppointment.date}, {nextAppointment.timeSlot}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/patient/appointments')}
                    className="flex-shrink-0 rounded-md bg-primary px-4 py-2 text-body-sm font-medium text-on-primary hover:bg-primary/90"
                  >
                    View details
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-surface-container p-5 text-body-sm text-on-surface-variant">
                  No upcoming appointments. Search above to book one.
                </div>
              )}
            </section>

            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-body-lg font-semibold text-on-surface">
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">history</span>
                  Recently Booked
                </h2>
                <button
                  onClick={() => navigate('/patient/appointments')}
                  className="flex items-center gap-1 text-body-sm text-on-surface-variant hover:text-on-surface"
                >
                  View All
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </div>

              {loading ? (
                <p className="text-body-sm text-on-surface-variant">Loading…</p>
              ) : recentlyBooked.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">No appointments booked yet.</p>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border bg-surface-container">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border text-caption-label uppercase text-on-surface-variant">
                        <th className="px-5 py-3 font-medium">Service</th>
                        <th className="px-5 py-3 font-medium">Date</th>
                        <th className="px-5 py-3 font-medium">Provider</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentlyBooked.map((appt) => (
                        <tr key={appt._id} className="border-b border-border last:border-b-0">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                                <span className="material-symbols-outlined text-[18px]">stethoscope</span>
                              </div>
                              <span className="font-medium text-on-surface">
                                {(appt.doctor && doctorLookup.get(appt.doctor._id)?.specialty) || 'Consultation'}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-body-sm text-on-surface-variant">{appt.date}</td>
                          <td className="px-5 py-3 text-body-sm text-on-surface-variant">
                            {appt.doctor?.name || 'To be assigned'}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                                STATUS_BADGE[appt.status] || STATUS_BADGE.pending
                              }`}
                            >
                              {appt.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {booking && <BookingModal doctor={booking} onClose={() => setBooking(null)} />}
      </div>
    </PatientLayout>
  );
}

function BookingModal({ doctor, onClose }) {
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    setError(null);
    try {
      await bookAppointment({ doctorId: doctor.user._id, date, timeSlot, notes });
      setStatus('done');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book appointment');
      setStatus('idle');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface-container p-6 shadow-lg">
        {status === 'done' ? (
          <>
            <h2 className="text-h3 text-on-surface">Request sent</h2>
            <p className="mt-2 text-body-sm text-on-surface-variant">
              Your appointment request with {doctor.user.name} is pending confirmation.
            </p>
            <button
              onClick={onClose}
              className="mt-6 w-full rounded-md bg-primary px-4 py-2 text-body-sm font-medium text-on-primary hover:bg-primary/90"
            >
              Close
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <h2 className="text-h3 text-on-surface">Book with {doctor.user.name}</h2>
            <div>
              <label className="mb-1 block text-body-sm font-medium text-on-surface-variant">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="mb-1 block text-body-sm font-medium text-on-surface-variant">
                Time slot
              </label>
              <input
                type="time"
                required
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="mb-1 block text-body-sm font-medium text-on-surface-variant">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/50"
                rows={2}
              />
            </div>

            {error && <p className="text-body-sm text-destructive">{error}</p>}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-md border border-border px-4 py-2 text-body-sm font-medium text-on-surface-variant hover:bg-surface-container-high"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={status === 'loading'}
                className="flex-1 rounded-md bg-primary px-4 py-2 text-body-sm font-medium text-on-primary hover:bg-primary/90 disabled:opacity-60"
              >
                {status === 'loading' ? 'Booking…' : 'Confirm request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
