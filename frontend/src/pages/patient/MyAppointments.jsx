import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import {
  myAppointments,
  updateAppointmentStatus,
  rescheduleAppointment as rescheduleAppointmentApi,
  getAppointmentConsultation,
  getAppointmentInvoice,
} from '../../api/appointments';
import { getDoctor, getDoctorAvailability } from '../../api/doctors';
import { createReview, listMyReviews } from '../../api/reviews';
import {
  Calendar,
  Clock,
  Stethoscope,
  ChevronRight,
  ChevronDown,
  X,
  Menu,
  CheckCircle2,
  Video,
  Building2,
  Phone,
  HelpCircle,
  FileText,
  Search,
  Plus,
  User,
  ArrowRight,
  Download,
  Star
} from 'lucide-react';

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'DR';
}

const TYPE_LABEL = { clinic: 'In-person consultation', video: 'Video Consultation', home_visit: 'Home Visit' };
const STATUS_LABEL = {
  pending: 'Pending Confirmation', assigned: 'Pending Confirmation', confirmed: 'Confirmed',
  completed: 'Completed', no_show: 'No-show', cancelled: 'Cancelled', rejected: 'Declined', blocked: 'Blocked',
};
const CANCELLABLE_STATUSES = ['pending', 'assigned', 'confirmed'];
const RESCHEDULABLE_STATUSES = ['pending', 'assigned', 'confirmed'];

function dateOptions() {
  const fmt = (d) => d.toISOString().slice(0, 10);
  const labelFmt = (d) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return [0, 1, 2].map((offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return { value: fmt(d), label: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : labelFmt(d), sub: labelFmt(d) };
  });
}

export default function MyAppointments() {
  const [activeTab, setActiveTab] = useState('upcoming'); // upcoming | past | cancelled
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [rescheduleAppointment, setRescheduleAppointment] = useState(null);
  const [cancelAppointment, setCancelAppointment] = useState(null);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  // Reschedule modal — real open slots for the same doctor, on a picked date.
  const [rescheduleDate, setRescheduleDate] = useState(() => dateOptions()[0].value);
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = useState(false);
  const [rescheduleSlotsError, setRescheduleSlotsError] = useState(null);
  const [selectedRescheduleSlot, setSelectedRescheduleSlot] = useState(null);

  useEffect(() => {
    if (!rescheduleAppointment) return;
    let cancelled = false;
    setRescheduleSlotsLoading(true);
    setRescheduleSlotsError(null);
    setSelectedRescheduleSlot(null);
    getDoctorAvailability(rescheduleAppointment.doctor?.id, rescheduleDate, rescheduleAppointment.organizationId)
      .then((data) => {
        if (!cancelled) setRescheduleSlots(data || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setRescheduleSlotsError(err.response?.data?.message || 'Unable to load availability.');
        setRescheduleSlots([]);
      })
      .finally(() => {
        if (!cancelled) setRescheduleSlotsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [rescheduleAppointment, rescheduleDate]);

  // Details modal — consultation/invoice are fetched lazily since most
  // appointments won't have either recorded yet.
  const [detailConsultation, setDetailConsultation] = useState(null);
  const [detailInvoice, setDetailInvoice] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!selectedAppointment) return;
    let cancelled = false;
    setDetailLoading(true);
    setDetailConsultation(null);
    setDetailInvoice(null);
    Promise.all([
      getAppointmentConsultation(selectedAppointment.id).catch(() => null),
      getAppointmentInvoice(selectedAppointment.id).catch(() => null),
    ]).then(([consultation, invoice]) => {
      if (cancelled) return;
      setDetailConsultation(consultation);
      setDetailInvoice(invoice);
    }).finally(() => {
      if (!cancelled) setDetailLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedAppointment]);

  // Real appointments — fetched from the patient's own Postgres records.
  // A genuinely empty result (no appointments booked yet) is an honest
  // outcome, never a reason to substitute fabricated visits.
  const [appointments, setAppointments] = useState([]);
  const [doctorInfo, setDoctorInfo] = useState({}); // doctorId -> {specialty, clinicName}
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [myReviews, setMyReviews] = useState([]);
  const [reviewAppointment, setReviewAppointment] = useState(null);

  useEffect(() => {
    listMyReviews().then(setMyReviews).catch(() => setMyReviews([]));
  }, []);
  const reviewedAppointmentIds = useMemo(() => new Set(myReviews.map((r) => r.appointmentId)), [myReviews]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await myAppointments();
      setAppointments(data || []);
      // Enrich with specialty/clinic name from the public doctor directory —
      // the appointment record itself only carries the doctor's id/name/
      // contact fields, not their profile.
      const uniqueDoctorIds = [...new Set(data.map((a) => a.doctor?.id).filter(Boolean))];
      const missing = uniqueDoctorIds.filter((id) => !doctorInfo[id]);
      if (missing.length) {
        const results = await Promise.all(
          missing.map((id) => getDoctor(id).catch(() => null)),
        );
        setDoctorInfo((prev) => {
          const next = { ...prev };
          results.forEach((doc, i) => {
            if (!doc) return;
            const primaryOrg = doc.organizations?.find((o) => o.isPrimary) || doc.organizations?.[0];
            next[missing[i]] = {
              specialty: doc.profile?.specialty,
              clinicName: primaryOrg?.clinicName,
              clinicAddress: primaryOrg?.clinicAddress,
            };
          });
          return next;
        });
      }
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setAppointments([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const upcomingList = useMemo(() => appointments.filter((a) => ['pending', 'assigned', 'confirmed'].includes(a.status)), [appointments]);
  const pastList = useMemo(() => appointments.filter((a) => ['completed', 'no_show'].includes(a.status)), [appointments]);
  const cancelledList = useMemo(() => appointments.filter((a) => ['cancelled', 'rejected', 'blocked'].includes(a.status)), [appointments]);

  const handleConfirmCancel = async (id) => {
    setActionError(null);
    try {
      await updateAppointmentStatus(id, 'cancelled');
      await load();
      showToast('✓ Appointment cancelled.');
      setCancelAppointment(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not cancel this appointment.');
    }
  };

  const handleConfirmReschedule = async (id, slotId) => {
    setActionError(null);
    try {
      await rescheduleAppointmentApi(id, slotId);
      await load();
      showToast('✓ Appointment rescheduled — awaiting re-confirmation.');
      setRescheduleAppointment(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not reschedule this appointment. The slot may no longer be available.');
    }
  };

  // Filter based on active tab & search query
  const getDisplayedList = () => {
    let list = [];
    if (activeTab === 'upcoming') list = upcomingList;
    else if (activeTab === 'past') list = pastList;
    else if (activeTab === 'cancelled') list = cancelledList;

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((a) => {
      const info = doctorInfo[a.doctor?.id] || {};
      return (
        (a.doctor?.name || '').toLowerCase().includes(q) ||
        (info.specialty || '').toLowerCase().includes(q) ||
        (info.clinicName || '').toLowerCase().includes(q)
      );
    });
  };

  const displayedList = getDisplayedList();

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-800 font-sans flex flex-col antialiased selection:bg-emerald-100 selection:text-[#0B2A55]">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Unified Zoheaca Brand)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="my-appointments" theme="green" />

      {/* ─────────────────────────────────────────────────────────────
          2. MAIN CONTENT AREA
      ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        
        {/* Page Top Heading & Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight">
              My Appointments
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Manage your upcoming visits, past appointments and consultations.
            </p>
          </div>

          <Link
            to="/find-doctors"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-xs transition active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Book New Appointment</span>
          </Link>
        </div>

        {/* Tab Navigation & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-6 mb-8">
          
          {/* Tabs */}
          <div className="flex items-center gap-2 bg-slate-200/60 p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('upcoming')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'upcoming'
                  ? 'bg-white text-[#0B2A55] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Upcoming</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'upcoming' ? 'bg-emerald-100 text-[#0FA87A]' : 'bg-slate-300/60 text-slate-700'
              }`}>
                {upcomingList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('past')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'past'
                  ? 'bg-white text-[#0B2A55] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Past</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'past' ? 'bg-emerald-100 text-[#0FA87A]' : 'bg-slate-300/60 text-slate-700'
              }`}>
                {pastList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('cancelled')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'cancelled'
                  ? 'bg-white text-[#0B2A55] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Cancelled</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'cancelled' ? 'bg-emerald-100 text-[#0FA87A]' : 'bg-slate-300/60 text-slate-700'
              }`}>
                {cancelledList.length}
              </span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctor or hospital..."
              className="w-full h-10 pl-9 pr-4 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

        </div>

        {/* ── APPOINTMENTS LIST OR EMPTY STATE ── */}
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">Loading your appointments…</div>
        ) : loadError ? (
          <div className="bg-white rounded-2xl p-8 border border-rose-200 text-center max-w-lg mx-auto my-8">
            <p className="text-sm text-rose-600 font-medium">{loadError}</p>
          </div>
        ) : displayedList.length > 0 ? (
          <div className="space-y-4">
            {actionError && (
              <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
                <span>{actionError}</span>
                <button onClick={() => setActionError(null)} className="text-rose-500 hover:text-rose-700"><X className="w-3.5 h-3.5" /></button>
              </div>
            )}
            {displayedList.map((appt) => {
              const info = doctorInfo[appt.doctor?.id] || {};
              const statusLabel = STATUS_LABEL[appt.status] || appt.status;
              const typeLabel = TYPE_LABEL[appt.type] || appt.type;
              const canCancel = CANCELLABLE_STATUSES.includes(appt.status);
              const canReschedule = RESCHEDULABLE_STATUSES.includes(appt.status);
              return (
              <div
                key={appt.id}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 hover:border-emerald-300/80 shadow-2xs hover:shadow-sm transition-all flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
              >
                {/* ── LEFT: Doctor Profile & Specialty ── */}
                <div className="flex items-start gap-4 shrink-0 min-w-[280px]">
                  <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-[#F4F7FB] ring-1 ring-slate-200 shrink-0 shadow-2xs flex items-center justify-center text-lg font-bold text-[#0FA87A]/75">
                    {initials(appt.doctor?.name)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-[#0B2A55] leading-tight">
                        {appt.doctor?.name || 'Doctor'}
                      </h3>
                    </div>
                    <div className="text-xs font-bold text-[#0FA87A] mt-0.5">
                      {info.specialty || '—'}
                    </div>
                    {info.clinicName && (
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{info.clinicName}</span>
                      </div>
                    )}
                    <div className="inline-flex items-center gap-1 mt-2 text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                      <User className="w-3 h-3 text-slate-500" />
                      <span>For: Self</span>
                    </div>
                  </div>
                </div>

                {/* ── CENTER: Date, Time & Consultation Type ── */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-6 sm:gap-8 py-3 lg:py-0 border-y lg:border-y-0 border-slate-100 w-full lg:w-auto">
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Appointment Date
                    </div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B2A55]">
                      <Calendar className="w-4 h-4 text-[#0FA87A]" />
                      <span>{appt.date}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Time Slot
                    </div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B2A55]">
                      <Clock className="w-4 h-4 text-[#0FA87A]" />
                      <span>{appt.timeSlot}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Visit Mode
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80">
                      {appt.type === 'video' ? (
                        <Video className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <Stethoscope className="w-3.5 h-3.5 text-[#0FA87A]" />
                      )}
                      <span>{typeLabel}</span>
                    </div>
                  </div>
                </div>

                {/* ── RIGHT: Status Badge & Actions ── */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 w-full lg:w-auto shrink-0">
                  {/* Status Badge */}
                  <div>
                    {appt.status === 'confirmed' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        {statusLabel}
                      </span>
                    )}
                    {['pending', 'assigned'].includes(appt.status) && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        {statusLabel}
                      </span>
                    )}
                    {['completed', 'no_show'].includes(appt.status) && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-600" />
                        {statusLabel}
                      </span>
                    )}
                    {['cancelled', 'rejected', 'blocked'].includes(appt.status) && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                        <X className="w-3.5 h-3.5 text-rose-600" />
                        {statusLabel}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAppointment(appt)}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer"
                    >
                      View Details
                    </button>

                    {canReschedule && (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setRescheduleDate(dateOptions()[0].value);
                          setRescheduleAppointment(appt);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0FA87A] font-bold text-xs transition cursor-pointer"
                      >
                        Reschedule
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => { setActionError(null); setCancelAppointment(appt); }}
                        className="px-3.5 py-1.5 rounded-xl hover:bg-rose-50 text-slate-500 hover:text-rose-600 font-bold text-xs transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}

                    {appt.status === 'completed' && (
                      <Link
                        to="/health-records"
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0FA87A] font-bold text-xs transition flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Records</span>
                      </Link>
                    )}
                    {appt.status === 'completed' && (
                      reviewedAppointmentIds.has(appt._id) ? (
                        <span className="px-3.5 py-1.5 rounded-xl bg-slate-50 text-slate-400 font-bold text-xs flex items-center gap-1">
                          <Star className="w-3.5 h-3.5" />
                          <span>Reviewed</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReviewAppointment(appt)}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold text-xs transition flex items-center gap-1"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>Rate &amp; Review</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

              </div>
              );
            })}
          </div>
        ) : (
          /* ── EMPTY STATE DESIGN ── */
          <div className="bg-white rounded-2xl p-12 border border-slate-200/90 text-center max-w-lg mx-auto my-8 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#0FA87A] border border-emerald-100 flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#0B2A55] mb-1">
              No {activeTab} appointments
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] max-w-xs mx-auto mb-6">
              Book a consultation with a trusted doctor across top hospitals and clinics in India.
            </p>
            <Link
              to="/find-doctors"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-xs transition active:scale-95"
            >
              <span>Find a Doctor</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* ── NEED HELP BANNER ── */}
        <div className="mt-12 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-100 flex items-center justify-center shrink-0">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-[#0B2A55]">
                Need help with your appointment?
              </h4>
              <p className="text-xs text-[#64748B] mt-0.5">
                Our support team is here to assist with hospital directions, preparation, and refunds.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2A55] font-bold text-xs sm:text-sm transition cursor-pointer shrink-0"
          >
            Contact Support
          </button>
        </div>

      </main>

      {/* ─────────────────────────────────────────────────────────────
          3. APPOINTMENT DETAILS MODAL
      ───────────────────────────────────────────────────────────── */}
      {selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-100">
            {/* Header */}
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Appointment Ticket • {selectedAppointment.id}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Consultation Details
                </h3>
              </div>
              <button
                onClick={() => setSelectedAppointment(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 text-left max-h-[70vh] overflow-y-auto">

              {/* Doctor Card */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="w-14 h-14 rounded-xl bg-white ring-1 ring-slate-200 shrink-0 flex items-center justify-center font-bold text-[#0FA87A]/75">
                  {initials(selectedAppointment.doctor?.name)}
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#0B2A55]">{selectedAppointment.doctor?.name}</h4>
                  <div className="text-xs font-semibold text-[#0FA87A]">{(doctorInfo[selectedAppointment.doctor?.id] || {}).specialty || '—'}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{(doctorInfo[selectedAppointment.doctor?.id] || {}).clinicName}</div>
                </div>
              </div>

              {/* Grid Info */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Date & Time</div>
                  <div className="font-bold text-[#0B2A55] mt-1">{selectedAppointment.date}</div>
                  <div className="text-slate-600 font-medium">{selectedAppointment.timeSlot}</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Status</div>
                  <div className="font-bold text-[#0B2A55] mt-1 text-sm">{STATUS_LABEL[selectedAppointment.status] || selectedAppointment.status}</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Visit Mode</div>
                  <div className="font-bold text-[#0B2A55] mt-1">{TYPE_LABEL[selectedAppointment.type] || selectedAppointment.type}</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                  <div className="text-slate-400 font-bold uppercase text-[10px]">Consultation Fee</div>
                  {detailLoading ? (
                    <div className="text-slate-400 mt-1">Loading…</div>
                  ) : detailInvoice ? (
                    <>
                      <div className="font-bold text-[#0B2A55] mt-1">₹{Number(detailInvoice.totalAmount).toLocaleString('en-IN')}</div>
                      <div className={`font-semibold text-[11px] ${detailInvoice.status === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {detailInvoice.status === 'paid' ? 'Paid' : detailInvoice.status}
                      </div>
                    </>
                  ) : (
                    <div className="text-slate-400 mt-1">Not yet invoiced</div>
                  )}
                </div>
              </div>

              {/* Consultation notes, if the doctor has recorded one */}
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400 mb-2">Consultation Notes</div>
                {detailLoading ? (
                  <p className="text-xs text-slate-400">Loading…</p>
                ) : detailConsultation ? (
                  <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-100 text-xs space-y-2">
                    {detailConsultation.diagnosis && <div><strong>Diagnosis:</strong> {detailConsultation.diagnosis}</div>}
                    {detailConsultation.summary && <div><strong>Summary:</strong> {detailConsultation.summary}</div>}
                    {detailConsultation.precautions && <div><strong>Precautions:</strong> {detailConsultation.precautions}</div>}
                    {detailConsultation.medicines?.length > 0 && (
                      <div>
                        <strong>Prescribed:</strong>
                        <ul className="list-disc list-inside mt-1">
                          {detailConsultation.medicines.map((m) => (
                            <li key={m._id}>{m.name} — {m.dosage}, {m.frequency}, {m.duration}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No consultation has been recorded for this appointment yet.</p>
                )}
              </div>

            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled
                title="Pass export isn't connected yet"
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Pass</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedAppointment(null)}
                className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. RESCHEDULE MODAL
      ───────────────────────────────────────────────────────────── */}
      {rescheduleAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 text-left">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Reschedule Appointment</h3>
                <p className="text-xs text-emerald-300 mt-0.5">{rescheduleAppointment.doctor?.name}</p>
              </div>
              <button onClick={() => setRescheduleAppointment(null)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#0B2A55] mb-1.5">Select New Date</label>
                <div className="grid grid-cols-3 gap-2">
                  {dateOptions().map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setRescheduleDate(d.value)}
                      className={`py-2 px-2 rounded-xl text-center border transition cursor-pointer ${
                        rescheduleDate === d.value
                          ? 'border-[#0FA87A] bg-emerald-50/60 text-[#0FA87A] font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="text-xs block">{d.label}</span>
                      <span className="text-[10px] text-slate-400">{d.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0B2A55] mb-1.5">Select Time Slot</label>
                {rescheduleSlotsLoading ? (
                  <p className="text-xs text-slate-400 py-2">Loading availability…</p>
                ) : rescheduleSlotsError ? (
                  <p className="text-xs text-rose-600 py-2">{rescheduleSlotsError}</p>
                ) : rescheduleSlots.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No open slots for this date. Try another day.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 font-medium">
                    {rescheduleSlots.map((slot) => {
                      const label = new Date(slot.slotStart).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedRescheduleSlot(slot)}
                          className={`p-2 rounded-lg border text-center transition cursor-pointer ${
                            selectedRescheduleSlot?.id === slot.id
                              ? 'border-[#0FA87A] bg-emerald-50/60 text-[#0FA87A] font-bold'
                              : 'border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {actionError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{actionError}</p>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleAppointment(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedRescheduleSlot}
                onClick={() => handleConfirmReschedule(rescheduleAppointment.id, selectedRescheduleSlot.id)}
                className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          5. CANCEL APPOINTMENT CONFIRMATION MODAL
      ───────────────────────────────────────────────────────────── */}
      {cancelAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 text-left">
            <div className="p-5 bg-rose-700 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Cancel Appointment</h3>
                <p className="text-xs text-rose-100 mt-0.5">{cancelAppointment.doctor?.name}</p>
              </div>
              <button onClick={() => setCancelAppointment(null)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Are you sure you want to cancel your appointment with <strong>{cancelAppointment.doctor?.name}</strong> on <strong>{cancelAppointment.date}</strong> at {cancelAppointment.timeSlot}?
              </p>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600">
                If you already paid for this appointment, contact the clinic/hospital directly about a refund — cancelling here does not automatically issue one.
              </div>

              {actionError && (
                <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{actionError}</p>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelAppointment(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition"
              >
                Keep Appointment
              </button>
              <button
                type="button"
                onClick={() => handleConfirmCancel(cancelAppointment.id)}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {reviewAppointment && (
        <ReviewModal
          appointment={reviewAppointment}
          onClose={() => setReviewAppointment(null)}
          onSubmitted={(review) => {
            setMyReviews((prev) => [...prev, review]);
            setReviewAppointment(null);
          }}
        />
      )}

      {/* ─────────────────────────────────────────────────────────────
          6. SUPPORT MODAL
      ───────────────────────────────────────────────────────────── */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 text-left">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Zoheaca Appointment Help</h3>
                <p className="text-xs text-emerald-300 mt-0.5">24/7 Patient Care Helpline</p>
              </div>
              <button onClick={() => setShowSupportModal(false)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
                <Phone className="w-5 h-5 text-[#0FA87A] shrink-0" />
                <div>
                  <div className="font-bold text-[#0B2A55]">Call Toll-Free Helpline</div>
                  <div className="text-slate-600">1800-419-7600 (Available 24x7)</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
                <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Email Patient Support</div>
                  <div className="text-slate-600">appointments@zoheaca.com</div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          7. DEEP MIDNIGHT NAVY FOOTER (Exact Match to Zoheaca Style)
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white pt-14 pb-8 border-t border-slate-800 text-left mt-auto">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-slate-800">
            {/* Column 1: Brand */}
            <div className="lg:col-span-2 space-y-4">
              <ZoheacaLogo to="/" size="sm" textColor="text-white" />
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Your trusted partner in healthcare. Find care, manage records and access better health support anytime.
              </p>
              <div className="flex items-center gap-3 text-slate-400 text-xs">
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">f</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">ig</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">x</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">yt</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">in</span>
              </div>
            </div>

            {/* Column 2: Discover */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Discover</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/find-doctors" className="hover:text-white transition">Find Doctors</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Hospitals</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Clinics</Link></li>
                <li><Link to="/lab-tests" className="hover:text-white transition">Lab Tests</Link></li>
                <li><Link to="/health-packages" className="hover:text-white transition">Health Packages</Link></li>
              </ul>
            </div>

            {/* Column 3: Policies */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Policies</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/patient/appointments" className="hover:text-white transition font-semibold text-[#0FA87A]">My Appointments</Link></li>
                <li><Link to="/health-records" className="hover:text-white transition">Health Records</Link></li>
                <li><Link to="/family-healthcare" className="hover:text-white transition">Family</Link></li>
                <li><Link to="/patient/billing" className="hover:text-white transition">Payments</Link></li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Support</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/help-center" className="hover:text-white transition">Help Center</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
                <li><Link to="/emergency" className="hover:text-white transition">Support</Link></li>
                <li><Link to="/about" className="hover:text-white transition">Terms of Service</Link></li>
                <li><Link to="/about" className="hover:text-white transition">Privacy Policy</Link></li>
              </ul>
            </div>

            {/* Column 5: Company & Newsletter */}
            <div className="lg:col-span-2 space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Stay updated</h5>
              <p className="text-xs text-slate-400 leading-relaxed">
                Subscribe to get health tips and updates.
              </p>
              <form onSubmit={(e) => e.preventDefault()} className="flex items-center gap-1.5">
                <input
                  type="email"
                  required
                  disabled
                  placeholder="Coming soon"
                  title="Newsletter signup isn't connected yet"
                  className="h-10 px-3.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0FA87A] w-full disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled
                  title="Newsletter signup isn't connected yet"
                  className="h-10 px-3.5 rounded-lg bg-[#0FA87A]/50 text-white flex items-center justify-center shrink-0 cursor-not-allowed"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>© 2026 Zoheaca Healthcare. All rights reserved.</div>
            <div className="text-xs text-slate-400 flex items-center gap-1">
              <span>Made with</span>
              <span className="text-rose-500">❤️</span>
              <span>for better healthcare</span>
            </div>
          </div>

        </div>
      </footer>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl border border-emerald-500/30 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

    </div>
  );
}

// Real review submission for a completed appointment — the backend proves
// eligibility itself (own appointment, status completed, not already
// reviewed), so this modal just collects rating + text and surfaces
// whatever the server actually decides, never a fake success.
function ReviewModal({ appointment, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!rating) {
      setError('Please select a star rating.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const review = await createReview({ appointmentId: appointment._id, rating, body });
      onSubmitted(review);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit your review. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 text-left">
        <div className="p-5 bg-amber-600 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Rate &amp; Review</h3>
            <p className="text-xs text-amber-100 mt-0.5">{appointment.doctor?.name}</p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="flex items-center justify-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                onMouseEnter={() => setHoverRating(n)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-1"
              >
                <Star
                  className={`w-7 h-7 transition-colors ${
                    n <= (hoverRating || rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
          </div>

          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Share how your appointment went (optional)"
            className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-amber-500"
          />

          <p className="text-[11px] text-slate-400">
            Your review is held for moderation before it appears publicly.
          </p>

          {error && (
            <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition disabled:opacity-60"
          >
            {saving ? 'Submitting…' : 'Submit Review'}
          </button>
        </div>
      </div>
    </div>
  );
}
