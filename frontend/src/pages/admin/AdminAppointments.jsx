import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import {
  listAllAppointments as fetchAppointments,
  getAppointmentMetrics,
  updateAppointmentStatusAsAdmin,
  listDoctorSpecialties,
  listUsers,
  listHospitals,
} from '../../api/adminPg';
import {
  Calendar as CalendarIcon,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Video,
  Building2,
  ArrowRight,
  UserCheck,
  AlertTriangle,
  RotateCcw,
  Plus,
  DownloadCloud,
  ChevronDown,
  X,
  User,
  Stethoscope,
  MapPin,
  FileText,
  CreditCard,
  MessageSquare,
  Bell,
  XCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Shield,
  Send,
  AlertCircle,
  Activity,
  SlidersHorizontal,
  Layers,
  ArrowUpRight,
  MoreVertical,
  Check,
  CalendarDays,
  List,
  Phone,
  Mail,
  RefreshCw,
  Eye,
  UserX,
  HelpCircle,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_TYPES,
  PAYMENT_STATUSES,
  BOOKING_CHANNELS,
} from './data/appointmentsData';

// --- Real <-> mock-vocabulary mapping ---------------------------------------
// The mock UI's status/type/payment vocabulary predates the real schema.
// Real AppointmentStatus enum: pending, assigned, confirmed, completed,
// cancelled, rejected, blocked, no_show. 'Checked In' and 'Rescheduled'
// have NO real backend equivalent (no check-in workflow, no distinct
// rescheduled-status — a reschedule just updates date/timeSlot in place)
// — they are never produced from real data. 'No Show' DOES have a real
// equivalent (no_show), with a real business rule: only settable after
// the slot's end time has passed (see updateAppointmentStatusForAdmin).
function mapStatusToDisplay(status) {
  switch (status) {
    case 'pending':
    case 'assigned':
      return 'Pending';
    case 'confirmed':
      return 'Confirmed';
    case 'completed':
      return 'Completed';
    case 'cancelled':
    case 'rejected':
    case 'blocked':
      return 'Cancelled';
    case 'no_show':
      return 'No Show';
    default:
      return status;
  }
}

// Real AppointmentType enum: clinic, video, home_visit. 'Follow-up' is a
// visit-purpose concept, not a location/mode — it has no real backend
// equivalent and is never produced from real data.
function mapTypeToDisplay(type) {
  if (type === 'video') return 'Video';
  if (type === 'clinic' || type === 'home_visit') return 'In-person';
  return type;
}

// A payment's real status (Payment.status: created/pending/paid/failed/
// refunded) mapped onto this page's narrower vocabulary. 'Insurance
// Claim' has no real backend equivalent (payments only ever go through
// Razorpay) and is never produced.
function mapPaymentStatusToDisplay(status) {
  if (status === 'paid') return 'Paid';
  if (status === 'refunded') return 'Refunded';
  return 'Pending'; // created | pending | failed | no payment/invoice at all
}

const INITIALS = (name) => (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// Maps a real appointment row (GET /admin/appointments) into the nested
// shape this page's existing render code expects (see
// data/appointmentsData.js for the original mock shape). Fields with no
// real backend representation (uhid/abhaId, teleconsult room, escalation,
// internal notes, a full audit/timeline history beyond the admin-audit-
// log trail) are supplied as empty/neutral defaults — never fabricated
// per-record values — so the existing JSX renders its own empty states
// instead of crashing on a missing nested field.
function mapAppointmentRow(a) {
  const payment = a.invoice?.payments?.[0] || null;
  return {
    id: a.id,
    patient: {
      id: a.patientId,
      name: a.patient?.name || 'Unknown patient',
      avatar: INITIALS(a.patient?.name),
      avatarColor: 'bg-amber-100 text-amber-700',
      email: a.patient?.email || '',
      phone: a.patient?.phone || a.patient?.email || '',
      // Age/gender live on PatientProfile, not this list row — not
      // fabricated here; rendered blank rather than guessed.
      age: '',
      gender: '',
    },
    doctor: {
      id: a.doctorId || a.requestedDoctorId,
      name: a.doctor?.name || 'Unassigned',
      avatar: INITIALS(a.doctor?.name),
      avatarColor: 'bg-amber-100 text-amber-700',
      specialty: a.doctor?.doctorProfile?.specialty || '—',
      email: a.doctor?.email || '',
      hospital: a.organization?.name || '—',
    },
    facility: {
      id: a.organizationId,
      name: a.organization?.name || '—',
      city: '', // not included in this list response — avoided rather than guessed
      address: '',
      phone: '',
    },
    date: a.date,
    displayDate: a.date,
    time: a.timeSlot,
    slotTime: a.timeSlot,
    appointmentType: mapTypeToDisplay(a.type),
    status: mapStatusToDisplay(a.status),
    rawStatus: a.status,
    requiresAttention: a.status === 'pending' || (a.status === 'assigned' && !a.doctorId),
    attentionReason: a.status === 'pending' ? 'Awaiting confirmation' : null,
    payment: {
      status: payment ? mapPaymentStatusToDisplay(payment.status) : 'Pending',
      amount: a.invoice ? `₹${a.invoice.totalAmount}` : '—',
      method: payment?.provider || '—',
      transactionId: payment?.providerPaymentId || '—',
      invoiceNumber: a.invoice?.id || '—',
      paidAt: payment?.status === 'paid' ? new Date(payment.updatedAt).toLocaleString() : null,
    },
    createdVia: '—', // no booking-channel field tracked in the schema
    createdAt: a.createdAt,
    reason: a.notes || '',
    chiefComplaint: a.notes || 'No clinical notes recorded.',
    teleconsultRoom: null, // no video-room provisioning tracked in the schema
    // Real per-record history: appointment status changes and admin
    // actions are tracked (AppointmentStatusHistory, AdminAuditLog) but
    // not fetched in the list — lazily loaded for the selected
    // appointment only, see the profile-drawer effect below.
    timeline: [],
    communication: { whatsappStatus: '—', smsStatus: '—', emailStatus: '—', remindersSent: 0, lastReminderAt: null },
    notes: [], // no internal-notes model exists in the schema
    escalation: { isEscalated: false, severity: 'None', category: 'None', owner: null, reason: null }, // no escalation model exists
    auditTrail: [],
  };
}

export default function AdminAppointments() {
  // Main state — sourced from GET /admin/appointments (PostgreSQL).
  // `appointments` holds only the current server-side page.
  const [appointments, setAppointments] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);
  const [serverTotal, setServerTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [specialtyOptions, setSpecialtyOptions] = useState([]);

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // View switch: 'list' | 'calendar'
  const [viewMode, setViewMode] = useState('list');
  // Calendar modes: 'month' | 'week' | 'day'
  const [calendarMode, setCalendarMode] = useState('month');
  const [calendarDate, setCalendarDate] = useState(new Date());

  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateRangeFilter, setDateRangeFilter] = useState('all'); // 'all' | 'today' | 'tomorrow' | 'week'
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [typeFilter, setTypeFilter] = useState('All Types');
  const [specialtyFilter, setSpecialtyFilter] = useState('All Specialties');
  const [doctorFilter, setDoctorFilter] = useState('All Doctors');
  const [facilityFilter, setFacilityFilter] = useState('All Facilities');
  const [paymentFilter, setPaymentFilter] = useState('All Payment Statuses');
  const [channelFilter, setChannelFilter] = useState('All Channels');
  const [requiresAttentionOnly, setRequiresAttentionOnly] = useState(false);

  // Sorting & Pagination
  const [sortBy, setSortBy] = useState('time-asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Multi-selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [activeActionApt, setActiveActionApt] = useState(null);

  // Real doctor/facility rosters for the Create/Reassign modal pickers —
  // loaded once, on demand, rather than a hardcoded fake list of named
  // hospitals and doctors. The create/reassign actions themselves remain
  // an honest "not supported yet" gap either way.
  const [rosterDoctors, setRosterDoctors] = useState([]);
  const [rosterFacilities, setRosterFacilities] = useState([]);
  const [rosterLoaded, setRosterLoaded] = useState(false);
  const loadRoster = () => {
    if (rosterLoaded) return;
    setRosterLoaded(true);
    Promise.all([
      listUsers({ role: 'doctor', limit: 200 }).catch(() => ({ users: [] })),
      listHospitals({ limit: 200 }).catch(() => ({ organizations: [] })),
    ]).then(([userRes, orgRes]) => {
      setRosterDoctors(userRes.users || []);
      setRosterFacilities(orgRes.organizations || []);
    });
  };

  // Modal Form States. Free-text fields (date/reason/notes) default to ''
  // rather than a fabricated example — the <select> fields default to
  // their first real picklist option, which is normal UI behavior, not
  // fabricated data.
  const [rescheduleData, setRescheduleData] = useState({ date: '', slot: '11:30 AM', reason: 'Patient requested time change', notes: '' });
  const [cancelData, setCancelData] = useState({ reason: 'Patient emergency / unavailable', notes: '', refundRequested: true });
  const [reassignData, setReassignData] = useState({ newDoctor: '', newHospital: '', reason: '' });
  const [escalateData, setEscalateData] = useState({ severity: 'High', category: 'Doctor Delayed', owner: 'Kiran Patel (Admin Ops)', notes: '' });
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteType, setNewNoteType] = useState('internal');

  // Create Appointment Form State. doctorName/facilityName default to ''
  // (blank) rather than a specific name — they're <select>s populated from
  // the real roster once loadRoster() resolves, and a fabricated default
  // wouldn't match any real option anyway.
  const [newAptForm, setNewAptForm] = useState({
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    patientAge: '',
    patientGender: 'Female',
    doctorName: '',
    facilityName: '',
    appointmentType: 'In-person',
    date: '',
    time: '09:00 AM',
    reason: '',
    fee: '',
  });

// Display-status -> real-enum-values (for filtering). 'Checked In' and
  // 'Rescheduled' map to no real value — selecting them always yields a
  // genuinely empty, honestly-explained result rather than a fabricated
  // match (see the empty-state text below).
  const STATUS_FILTER_TO_REAL = {
    Pending: 'pending,assigned',
    Confirmed: 'confirmed',
    Completed: 'completed',
    Cancelled: 'cancelled,rejected,blocked',
    'No Show': 'no_show',
  };
  const isUnsupportedStatusFilter = statusFilter === 'Checked In' || statusFilter === 'Rescheduled';
  const isUnsupportedTypeFilter = typeFilter === 'Follow-up';
  const isUnsupportedPaymentFilter = paymentFilter === 'Insurance Claim';

  const buildDateRange = () => {
    if (dateRangeFilter === 'all') return {};
    const today = new Date();
    const fmt = (d) => d.toISOString().slice(0, 10);
    if (dateRangeFilter === 'today') return { dateFrom: fmt(today), dateTo: fmt(today) };
    if (dateRangeFilter === 'tomorrow') {
      const t = new Date(today);
      t.setDate(t.getDate() + 1);
      return { dateFrom: fmt(t), dateTo: fmt(t) };
    }
    if (dateRangeFilter === 'week') {
      const end = new Date(today);
      end.setDate(end.getDate() + 6);
      return { dateFrom: fmt(today), dateTo: fmt(end) };
    }
    return {};
  };

  const fetchAppointmentList = async () => {
    if (isUnsupportedStatusFilter || isUnsupportedTypeFilter || isUnsupportedPaymentFilter) {
      setAppointments([]);
      setServerTotal(0);
      setTotalPages(1);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorState(null);
    try {
      const params = {
        page: currentPage,
        limit: itemsPerPage,
        sortBy: sortBy === 'time-asc' ? 'time_asc' : sortBy === 'time-desc' ? 'time_desc' : undefined,
        ...buildDateRange(),
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'All Statuses') params.status = STATUS_FILTER_TO_REAL[statusFilter];
      if (typeFilter !== 'All Types') params.type = typeFilter === 'In-person' ? 'clinic,home_visit' : 'video';
      if (specialtyFilter !== 'All Specialties') params.specialty = specialtyFilter;

      const data = await fetchAppointments(params);
      let rows = data.appointments.map(mapAppointmentRow);
      if (requiresAttentionOnly) rows = rows.filter((r) => r.requiresAttention);
      if (sortBy === 'patient-asc') rows = [...rows].sort((a, b) => a.patient.name.localeCompare(b.patient.name));
      if (sortBy === 'status') rows = [...rows].sort((a, b) => a.status.localeCompare(b.status));
      setAppointments(rows);
      setServerTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointmentList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    debouncedSearch, dateRangeFilter, statusFilter, typeFilter, specialtyFilter,
    paymentFilter, requiresAttentionOnly, sortBy, currentPage,
  ]);

  useEffect(() => {
    getAppointmentMetrics().then(setMetrics).catch(() => setMetrics(null)).finally(() => setIsMetricsLoading(false));
    listDoctorSpecialties().then(setSpecialtyOptions).catch(() => setSpecialtyOptions([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, dateRangeFilter, statusFilter, typeFilter, specialtyFilter, paymentFilter, requiresAttentionOnly]);

  // `appointments` already holds exactly one server-fetched page (with
  // client-side payment-status filtering applied below, since that field
  // isn't part of the server query yet).
  const filteredAppointments =
    paymentFilter === 'All Payment Statuses' ? appointments : appointments.filter((a) => a.payment.status === paymentFilter);
  const paginatedAppointments = filteredAppointments;

  // Multi-select handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedAppointments.map((a) => a.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Real status-transition helper — every real action below funnels
  // through this, calling PATCH /admin/appointments/:id/status and
  // refetching on success. Failures (including the real no_show timing
  // business rule) surface as honest error toasts, never a fabricated
  // local mutation.
  const applyStatusTransition = async (apt, status, reason, successMsg) => {
    try {
      await updateAppointmentStatusAsAdmin(apt.id, status, reason);
      if (selectedAppointment?.id === apt.id) {
        setSelectedAppointment((prev) => ({ ...prev, status: mapStatusToDisplay(status), rawStatus: status }));
      }
      showToast(successMsg);
      fetchAppointmentList();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update appointment status.');
    }
  };

  const handleConfirmAppointment = (apt) => applyStatusTransition(apt, 'confirmed', 'Admin manual confirmation.', `Appointment ${apt.id} confirmed successfully.`);

  // Check-in has no real backend state (no check-in workflow tracked in
  // the schema) — honest gap, no fabricated mutation.
  const handleCheckIn = () => {
    showToast('Check-in tracking is not yet implemented in the PostgreSQL backend — no status was changed.');
  };

  // Real: no_show is a genuine enum value with a real business rule
  // (only settable after the slot's end time has passed) — if that rule
  // rejects the request, the failure is shown as-is, not overridden.
  const handleMarkNoShow = (apt) => applyStatusTransition(apt, 'no_show', 'Marked no-show by admin.', `Appointment ${apt.id} marked as No Show.`);

  // Reschedule requires the same transactional slot-claiming logic as
  // booking (Phase 5's double-booking prevention) — reimplementing that
  // safely here risks exactly the kind of bug that pattern exists to
  // prevent, so this stays an honest gap rather than a partial
  // reimplementation.
  const executeReschedule = () => {
    setRescheduleModalOpen(false);
    showToast('Admin-initiated rescheduling is not yet supported — it requires the same slot-locking safeguards as booking.');
  };

  const executeCancel = async () => {
    if (!activeActionApt) return;
    try {
      await updateAppointmentStatusAsAdmin(activeActionApt.id, 'cancelled', cancelData.reason);
      let refundNote = '';
      if (cancelData.refundRequested && activeActionApt.payment?.status === 'Paid') {
        // The list row doesn't carry a payment id — refunds are real but
        // must be issued from the Payments admin page against the actual
        // payment record, not guessed here.
        refundNote = ' Refund was NOT automatically issued — process it from the Payments page against this appointment’s payment.';
      }
      if (selectedAppointment?.id === activeActionApt.id) {
        setSelectedAppointment((prev) => ({ ...prev, status: 'Cancelled', rawStatus: 'cancelled' }));
      }
      setCancelModalOpen(false);
      showToast(`Appointment ${activeActionApt.id} cancelled.${refundNote}`);
      fetchAppointmentList();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to cancel appointment.');
    }
  };

  // No real doctor-reassignment endpoint exists — honest gap.
  const executeReassign = () => {
    setReassignModalOpen(false);
    showToast('Doctor reassignment is not yet supported by the PostgreSQL backend.');
  };

  // No escalation-tracking model exists in the schema — honest gap.
  const executeEscalation = () => {
    setEscalateModalOpen(false);
    showToast('Escalation tracking is not yet supported by the PostgreSQL backend — nothing was recorded.');
  };

  // No internal-notes model exists in the schema — honest gap.
  const handleAddNote = () => {
    showToast('Internal notes are not yet supported by the PostgreSQL backend — nothing was saved.');
  };

  // Admin-initiated booking needs the same transactional slot-claiming
  // logic as patient booking (Phase 5) — reimplementing it here risks
  // reproducing the exact double-booking bug that logic exists to
  // prevent, so this stays an honest gap rather than a partial,
  // potentially-unsafe reimplementation.
  const handleCreateAppointment = (e) => {
    e.preventDefault();
    setCreateModalOpen(false);
    showToast('Admin-initiated booking is not yet supported — book through the patient or facility portal.');
  };

  // Exports under the CURRENT filters at a higher limit, not just the
  // visible page.
  const handleExportCSV = async () => {
    try {
      const params = {
        limit: 1000,
        ...buildDateRange(),
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'All Statuses' && !isUnsupportedStatusFilter) params.status = STATUS_FILTER_TO_REAL[statusFilter];
      if (typeFilter !== 'All Types' && !isUnsupportedTypeFilter) params.type = typeFilter === 'In-person' ? 'clinic,home_visit' : 'video';
      if (specialtyFilter !== 'All Specialties') params.specialty = specialtyFilter;
      const data = (isUnsupportedStatusFilter || isUnsupportedTypeFilter) ? { appointments: [] } : await fetchAppointments(params);
      let rows = data.appointments.map(mapAppointmentRow);
      if (paymentFilter !== 'All Payment Statuses') rows = rows.filter((r) => r.payment.status === paymentFilter);
      if (requiresAttentionOnly) rows = rows.filter((r) => r.requiresAttention);

      if (rows.length === 0) {
        showToast('No appointment records found to export.');
        return;
      }

      const headers = ['Appointment ID', 'Patient Name', 'Phone', 'Doctor', 'Specialty', 'Facility', 'Date', 'Time', 'Type', 'Status', 'Payment Status', 'Amount'];
      const csvRows = rows.map((a) => [
        a.id,
        `"${a.patient.name}"`,
        `"${a.patient.phone}"`,
        `"${a.doctor.name}"`,
        `"${a.doctor.specialty}"`,
        `"${a.facility.name}"`,
        a.date,
        a.time,
        a.appointmentType,
        a.status,
        a.payment.status,
        a.payment.amount,
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...csvRows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `zoheaca_appointments_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Exported ${rows.length} appointment record(s) to CSV.`);
    } catch {
      showToast('Export failed — could not reach the API.');
    }
  };

  // No admin-triggered reminder/notification-dispatch hook exists for
  // this scope — honest gap.
  const handleBatchSendReminders = () => {
    showToast(`Reminder dispatch is not yet supported by the PostgreSQL backend — no messages were sent to the ${selectedIds.length} selected appointment(s).`);
    setSelectedIds([]);
  };

  // Status Styling Helper
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Confirmed':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          dot: 'bg-emerald-500',
          icon: CheckCircle2,
        };
      case 'Checked In':
        return {
          bg: 'bg-cyan-50 text-cyan-800 border-cyan-200',
          dot: 'bg-cyan-500',
          icon: UserCheck,
        };
      case 'Pending':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          dot: 'bg-amber-500',
          icon: Clock,
        };
      case 'Completed':
        return {
          bg: 'bg-blue-50 text-blue-800 border-blue-200',
          dot: 'bg-blue-500',
          icon: Check,
        };
      case 'Cancelled':
        return {
          bg: 'bg-rose-50 text-rose-800 border-rose-200',
          dot: 'bg-rose-500',
          icon: XCircle,
        };
      case 'No Show':
        return {
          bg: 'bg-purple-50 text-purple-800 border-purple-200',
          dot: 'bg-purple-500',
          icon: UserX,
        };
      case 'Rescheduled':
        return {
          bg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
          dot: 'bg-indigo-500',
          icon: RotateCcw,
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          dot: 'bg-slate-400',
          icon: CalendarIcon,
        };
    }
  };

  // Calendar Day Events Matrix
  const calendarDays = [
    { date: '2026-09-01', day: 1, label: 'Tue' },
    { date: '2026-09-02', day: 2, label: 'Wed' },
    { date: '2026-09-03', day: 3, label: 'Thu' },
    { date: '2026-09-04', day: 4, label: 'Fri' },
    { date: '2026-09-05', day: 5, label: 'Sat', isToday: true },
    { date: '2026-09-06', day: 6, label: 'Sun' },
    { date: '2026-09-07', day: 7, label: 'Mon' },
    { date: '2026-09-08', day: 8, label: 'Tue' },
    { date: '2026-09-09', day: 9, label: 'Wed' },
    { date: '2026-09-10', day: 10, label: 'Thu' },
    { date: '2026-09-11', day: 11, label: 'Fri' },
    { date: '2026-09-12', day: 12, label: 'Sat' },
    { date: '2026-09-13', day: 13, label: 'Sun' },
    { date: '2026-09-14', day: 14, label: 'Mon' },
  ];

  return (
    <AdminLayout activeTitle="Appointments">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200 border border-slate-700">
          <CheckCircle2 className="h-4 w-4 text-[#D97706]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-3 pb-8">
        {/* ========================================================================= */}
        {/* PAGE HEADER */}
        {/* ========================================================================= */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
              <CalendarIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Appointments
                </h1>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  {appointments.length} Total Bookings
                </span>
                {appointments.filter((a) => a.requiresAttention).length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200 animate-pulse">
                    <AlertTriangle className="h-3 w-3 text-amber-600" />
                    {appointments.filter((a) => a.requiresAttention).length} Needs Action
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Monitor and manage appointments across the Zoheaca platform.
              </p>
            </div>
          </div>

          {/* Header Actions & Date Range Selector */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Date Range Selector */}
            <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80 text-xs">
              <button
                onClick={() => setDateRangeFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  dateRangeFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Dates
              </button>
              <button
                onClick={() => setDateRangeFilter('today')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  dateRangeFilter === 'today' ? 'bg-white text-amber-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => setDateRangeFilter('tomorrow')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  dateRangeFilter === 'tomorrow' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tomorrow
              </button>
              <button
                onClick={() => setDateRangeFilter('week')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  dateRangeFilter === 'week' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                This Week
              </button>
            </div>

            {/* Export CSV */}
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition shadow-2xs"
            >
              <DownloadCloud className="h-3.5 w-3.5 text-slate-500" />
              <span>Export</span>
            </button>

            {/* Create Appointment */}
            <button
              onClick={() => { setCreateModalOpen(true); loadRoster(); }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B45309] transition shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Appointment</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SUMMARY KPI CARDS (5 Cards) */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Card 1: Today's Appointments */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Today's Appointments</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] border border-amber-100">
                <CalendarIcon className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.todayAppointments}</span>
              <p className="text-[10px] font-semibold text-amber-700 mt-0.5">{isMetricsLoading || !metrics ? '' : 'Scheduled for today'}</p>
            </div>
          </div>

          {/* Card 2: Pending Confirmation */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Confirmation</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
                <Clock className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-amber-900">{isMetricsLoading || !metrics ? '—' : metrics.pendingConfirmation}</span>
              <p className="text-[10px] font-semibold text-amber-700 mt-0.5">{isMetricsLoading || !metrics ? '' : `${metrics.stalePending} pending >2h`}</p>
            </div>
          </div>

          {/* Card 3: Completed Today */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completed Today</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.completedToday}</span>
              <p className="text-[10px] font-semibold text-blue-700 mt-0.5">{isMetricsLoading || !metrics ? '' : (metrics.todayAppointments > 0 ? `${Math.round((metrics.completedToday / metrics.todayAppointments) * 1000) / 10}% fulfilled so far` : 'No appointments today')}</p>
            </div>
          </div>

          {/* Card 4: Cancellations Today */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cancellations Today</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-50 text-rose-700 border border-rose-100">
                <XCircle className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.cancellationsToday}</span>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">{isMetricsLoading || !metrics ? '' : (metrics.todayAppointments > 0 ? `${Math.round((metrics.cancellationsToday / metrics.todayAppointments) * 1000) / 10}% of today's bookings` : '')}</p>
            </div>
          </div>

          {/* Card 5: Requiring Attention */}
          <div className="col-span-2 lg:col-span-1 p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/80 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Needs Action</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-amber-950">{isMetricsLoading || !metrics ? '—' : metrics.requiringAttention}</span>
              <p className="text-[10px] font-semibold text-amber-800 mt-0.5">{isMetricsLoading || !metrics ? '' : `${metrics.stalePending} unconfirmed >2h · ${metrics.unassigned} unassigned`}</p>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* VIEW SWITCHER & TOOLBAR */}
        {/* ========================================================================= */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Left: View Switcher (List vs Calendar) */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/80 w-fit">
              <button
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>List View</span>
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'calendar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Calendar View</span>
              </button>
            </div>

            {/* Right: Preset Filter Pill */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setRequiresAttentionOnly(!requiresAttentionOnly)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                  requiresAttentionOnly
                    ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <AlertTriangle className={`h-3.5 w-3.5 ${requiresAttentionOnly ? 'text-white' : 'text-amber-500'}`} />
                <span>Requires Attention ({appointments.filter((a) => a.requiresAttention).length})</span>
              </button>

              {/* Sort Order */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort appointments order"
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none"
                >
                  <option value="time-asc">Sort: Time (Earliest First)</option>
                  <option value="time-desc">Sort: Time (Latest First)</option>
                  <option value="patient-asc">Sort: Patient Name</option>
                  <option value="status">Sort: Status</option>
                </select>
              </div>
            </div>
          </div>

          {/* Search & Comprehensive Filters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 pt-1 border-t border-slate-100">
            {/* Search Input */}
            <div className="sm:col-span-2 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by ID, patient, doctor, hospital..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none transition"
              />
            </div>

            {/* Filter: Status */}
            <div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by appointment status"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none truncate"
              >
                {APPOINTMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter: Type */}
            <div>
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by consultation type"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none truncate"
              >
                {APPOINTMENT_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter: Specialty */}
            <div>
              <select
                value={specialtyFilter}
                onChange={(e) => {
                  setSpecialtyFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by medical specialty"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none truncate"
              >
                <option value="All Specialties">All Specialties</option>
                {specialtyOptions.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter: Payment */}
            <div>
              <select
                value={paymentFilter}
                onChange={(e) => {
                  setPaymentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by payment status"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none truncate"
              >
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter: Channel */}
            <div>
              <select
                value={channelFilter}
                onChange={(e) => {
                  setChannelFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by booking channel"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none truncate"
              >
                {BOOKING_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Filter summary & Reset */}
          {(searchQuery || statusFilter !== 'All Statuses' || typeFilter !== 'All Types' || specialtyFilter !== 'All Specialties' || paymentFilter !== 'All Payment Statuses' || channelFilter !== 'All Channels' || dateRangeFilter !== 'all' || requiresAttentionOnly) && (
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-500">
                Showing <strong className="text-slate-900 font-bold">{filteredAppointments.length}</strong> matching appointments
              </span>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('All Statuses');
                  setTypeFilter('All Types');
                  setSpecialtyFilter('All Specialties');
                  setDoctorFilter('All Doctors');
                  setFacilityFilter('All Facilities');
                  setPaymentFilter('All Payment Statuses');
                  setChannelFilter('All Channels');
                  setDateRangeFilter('all');
                  setRequiresAttentionOnly(false);
                  setCurrentPage(1);
                }}
                className="text-xs font-bold text-[#D97706] hover:underline"
              >
                Reset all filters
              </button>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* BATCH ACTIONS BAR (When items selected) */}
        {/* ========================================================================= */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-950 text-white shadow-md animate-in fade-in duration-200">
            <div className="flex items-center gap-2 text-xs font-bold pl-2">
              <Check className="h-4 w-4 text-[#D97706]" />
              <span>{selectedIds.length} appointments selected</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleBatchSendReminders}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Send Reminders</span>
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white transition"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* LIST VIEW (Table + Mobile Cards) */}
        {/* ========================================================================= */}
        {viewMode === 'list' && (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5 w-8">
                        <input
                          type="checkbox"
                          onChange={handleSelectAll}
                          checked={paginatedAppointments.length > 0 && selectedIds.length === paginatedAppointments.length}
                          aria-label="Select all appointments on this page"
                          className="rounded text-[#D97706] focus:ring-[#D97706]"
                        />
                      </th>
                      <th className="py-3 px-3">Appointment ID &amp; Source</th>
                      <th className="py-3 px-3">Patient</th>
                      <th className="py-3 px-3">Doctor &amp; Specialty</th>
                      <th className="py-3 px-3">Hospital / Clinic</th>
                      <th className="py-3 px-3">Date &amp; Slot</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Payment</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      <tr>
                        <td colSpan={10} className="py-10">
                          <AdminLoadingState message="Loading appointments..." />
                        </td>
                      </tr>
                    ) : errorState ? (
                      <tr>
                        <td colSpan={10} className="py-10">
                          <AdminErrorState message={errorState} onRetry={fetchAppointmentList} />
                        </td>
                      </tr>
                    ) : paginatedAppointments.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <CalendarIcon className="h-8 w-8 text-slate-300" />
                            <p className="font-bold text-slate-700 text-sm">
                              {isUnsupportedStatusFilter
                                ? `No "${statusFilter}" concept in PostgreSQL`
                                : isUnsupportedTypeFilter
                                ? 'No "Follow-up" concept in PostgreSQL'
                                : isUnsupportedPaymentFilter
                                ? 'No "Insurance Claim" concept in PostgreSQL'
                                : 'No appointments match your filters'}
                            </p>
                            <p className="text-xs text-slate-400 max-w-sm">
                              {isUnsupportedStatusFilter
                                ? 'Appointments are only ever pending, assigned, confirmed, completed, cancelled, rejected, blocked, or no-show — there is no check-in or reschedule status to show here.'
                                : isUnsupportedTypeFilter
                                ? 'Appointment type is only ever clinic, video, or home visit — there is no follow-up-visit concept to show here.'
                                : isUnsupportedPaymentFilter
                                ? 'Payments only ever go through Razorpay — there is no insurance-claim concept to show here.'
                                : 'Try resetting filters or searching with different keywords.'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginatedAppointments.map((apt) => {
                        const stBadge = getStatusBadge(apt.status);
                        const StatusIcon = stBadge.icon;
                        const isSelected = selectedIds.includes(apt.id);

                        return (
                          <tr
                            key={apt.id}
                            className={`hover:bg-slate-50/80 transition-colors ${
                              isSelected ? 'bg-amber-50/30' : ''
                            } ${apt.requiresAttention ? 'bg-amber-50/20' : ''}`}
                          >
                            {/* Checkbox */}
                            <td className="py-3.5 px-3.5">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleSelectOne(apt.id)}
                                aria-label={`Select appointment ${apt.id}`}
                                className="rounded text-[#D97706] focus:ring-[#D97706]"
                              />
                            </td>

                            {/* ID & Source */}
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-slate-900 text-xs">{apt.id}</span>
                                {apt.requiresAttention && (
                                  <span title={apt.attentionReason || 'Requires Attention'}>
                                    <AlertTriangle className="h-3 w-3 text-amber-500 inline shrink-0" />
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 mt-0.5">
                                {apt.createdVia}
                              </span>
                            </td>

                            {/* Patient */}
                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-2.5">
                                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${apt.patient.avatarColor}`}>
                                  {apt.patient.avatar}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900 text-xs hover:text-[#D97706] cursor-pointer" onClick={() => setSelectedAppointment(apt)}>
                                    {apt.patient.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {apt.patient.phone} • {apt.patient.age}y/{apt.patient.gender[0]}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Doctor & Specialty */}
                            <td className="py-3.5 px-3">
                              <p className="font-bold text-slate-800 text-xs">{apt.doctor.name}</p>
                              <p className="text-[10px] font-semibold text-amber-700">{apt.doctor.specialty}</p>
                            </td>

                            {/* Hospital / Clinic */}
                            <td className="py-3.5 px-3 max-w-[170px]">
                              <p className="font-medium text-slate-800 text-xs truncate" title={apt.facility.name}>
                                {apt.facility.name}
                              </p>
                              <p className="text-[10px] text-slate-400">{apt.facility.city}</p>
                            </td>

                            {/* Date & Slot */}
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <p className="font-bold text-slate-800 text-xs">{apt.date}</p>
                              <p className="text-[10px] text-slate-500">{apt.time}</p>
                            </td>

                            {/* Type */}
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  apt.appointmentType === 'Video'
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                    : apt.appointmentType === 'Follow-up'
                                    ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {apt.appointmentType === 'Video' && <Video className="h-2.5 w-2.5" />}
                                {apt.appointmentType}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${stBadge.bg}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${stBadge.dot}`} />
                                <span>{apt.status}</span>
                              </span>
                            </td>

                            {/* Payment */}
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <p className="font-black text-slate-900 text-xs">{apt.payment.amount}</p>
                              <span
                                className={`text-[9px] font-bold ${
                                  apt.payment.status === 'Paid'
                                    ? 'text-amber-700'
                                    : apt.payment.status === 'Refunded'
                                    ? 'text-rose-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {apt.payment.status}
                              </span>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setSelectedAppointment(apt);
                                    setActiveTab('overview');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-[#D97706] hover:text-white transition shadow-2xs"
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>View</span>
                                </button>

                                {apt.status === 'Pending' && (
                                  <button
                                    onClick={() => handleConfirmAppointment(apt)}
                                    title="Confirm Booking"
                                    className="p-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white transition border border-amber-200"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                )}

                                {apt.status === 'Confirmed' && (
                                  <button
                                    onClick={() => handleCheckIn(apt)}
                                    title="Check In Patient"
                                    className="p-1 rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-600 hover:text-white transition border border-cyan-200"
                                  >
                                    <UserCheck className="h-3.5 w-3.5" />
                                  </button>
                                )}

                                {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                                  <button
                                    onClick={() => {
                                      setActiveActionApt(apt);
                                      setRescheduleModalOpen(true);
                                    }}
                                    title="Reschedule Slot"
                                    className="p-1 rounded-lg bg-slate-50 text-slate-600 hover:bg-slate-200 transition border border-slate-200"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              {paginatedAppointments.length > 0 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">
                    Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                    {Math.min(currentPage * itemsPerPage, filteredAppointments.length)} of {filteredAppointments.length} appointments
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="rounded-lg border border-slate-200 p-1 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-2 font-bold text-slate-800">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="rounded-lg border border-slate-200 p-1 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Card View (md:hidden) */}
            <div className="md:hidden space-y-2.5">
              {isLoading ? (
                <div className="p-6"><AdminLoadingState message="Loading appointments..." /></div>
              ) : errorState ? (
                <div className="p-6"><AdminErrorState message={errorState} onRetry={fetchAppointmentList} /></div>
              ) : paginatedAppointments.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No appointments match your filters.</div>
              ) : (
                paginatedAppointments.map((apt) => {
                const stBadge = getStatusBadge(apt.status);
                return (
                  <div
                    key={apt.id}
                    onClick={() => {
                      setSelectedAppointment(apt);
                      setActiveTab('overview');
                    }}
                    className={`p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3 cursor-pointer ${
                      apt.requiresAttention ? 'border-amber-300 bg-amber-50/10' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-xs">{apt.id}</span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                          {apt.createdVia}
                        </span>
                      </div>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold border ${stBadge.bg}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${stBadge.dot}`} />
                        <span>{apt.status}</span>
                      </span>
                    </div>

                    {/* Patient & Doctor */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block uppercase">Patient</span>
                        <p className="font-bold text-slate-900">{apt.patient.name}</p>
                        <p className="text-[10px] text-slate-500">{apt.patient.phone}</p>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block uppercase">Doctor</span>
                        <p className="font-bold text-slate-900">{apt.doctor.name}</p>
                        <p className="text-[10px] font-semibold text-amber-700">{apt.doctor.specialty}</p>
                      </div>
                    </div>

                    {/* Facility & Date */}
                    <div className="text-xs pt-2 border-t border-slate-100 flex items-center justify-between text-slate-600">
                      <div>
                        <p className="font-medium text-slate-800 text-[11px] truncate max-w-[180px]">{apt.facility.name}</p>
                        <p className="text-[10px] text-slate-400">{apt.date} • {apt.time}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-slate-900 block text-xs">{apt.payment.amount}</span>
                        <span className="text-[9px] font-bold text-amber-700">{apt.payment.status}</span>
                      </div>
                    </div>
                  </div>
                );
                })
              )}
            </div>
          </>
        )}

        {/* ========================================================================= */}
        {/* CALENDAR VIEW (Day, Week, Month Modes) */}
        {/* ========================================================================= */}
        {viewMode === 'calendar' && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs p-4 space-y-4">
            {/* Calendar Header Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  September 2026
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCalendarDate(new Date('2026-09-01'))}
                    className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setCalendarDate(new Date('2026-09-05'))}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setCalendarDate(new Date('2026-09-10'))}
                    className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Calendar Mode Switcher */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                <button
                  onClick={() => setCalendarMode('month')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    calendarMode === 'month' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Month
                </button>
                <button
                  onClick={() => setCalendarMode('week')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    calendarMode === 'week' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setCalendarMode('day')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    calendarMode === 'day' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Day Schedule
                </button>
              </div>
            </div>

            {/* Calendar Month Grid */}
            {calendarMode === 'month' && (
              <div className="grid grid-cols-7 gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                  <div key={day} className="text-center text-[10px] font-extrabold uppercase tracking-wider text-slate-400 py-1">
                    {day}
                  </div>
                ))}

                {calendarDays.map((d) => {
                  const dayApts = appointments.filter((a) => a.date === d.date);

                  return (
                    <div
                      key={d.date}
                      className={`min-h-[120px] rounded-xl border p-2 flex flex-col justify-between transition-colors ${
                        d.isToday ? 'border-[#D97706] bg-amber-50/10' : 'border-slate-200/80 bg-slate-50/40 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ${
                            d.isToday ? 'bg-[#D97706] text-white' : 'text-slate-800'
                          }`}
                        >
                          {d.day}
                        </span>
                        {dayApts.length > 0 && (
                          <span className="text-[10px] font-bold text-slate-500 bg-white px-1.5 py-0.5 rounded-full border border-slate-200">
                            {dayApts.length} apts
                          </span>
                        )}
                      </div>

                      {/* Event Cards in Day Cell */}
                      <div className="space-y-1 mt-1 overflow-y-auto max-h-[85px]">
                        {dayApts.map((apt) => {
                          const stBadge = getStatusBadge(apt.status);
                          return (
                            <div
                              key={apt.id}
                              onClick={() => {
                                setSelectedAppointment(apt);
                                setActiveTab('overview');
                              }}
                              className="p-1 rounded-lg bg-white border border-slate-200/90 shadow-2xs hover:border-[#D97706] transition cursor-pointer text-left"
                            >
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-extrabold text-slate-900 truncate max-w-[85px]">{apt.time}</span>
                                <span className={`h-1.5 w-1.5 rounded-full ${stBadge.dot}`} />
                              </div>
                              <p className="text-[10px] font-bold text-slate-800 truncate">{apt.patient.name}</p>
                              <p className="text-[9px] text-amber-700 truncate">{apt.doctor.name}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Calendar Week / Day Mode */}
            {(calendarMode === 'week' || calendarMode === 'day') && (
              <div className="space-y-3">
                <div className="p-3 bg-amber-50/40 rounded-xl border border-amber-100 flex items-center justify-between text-xs text-amber-900">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#D97706]" />
                    <span className="font-bold">Consultation Timeline: Today, 05 September 2026</span>
                  </div>
                  <span className="font-semibold text-amber-700">{appointments.filter((a) => a.date === '2026-09-05').length} Bookings Scheduled</span>
                </div>

                <div className="divide-y divide-slate-100">
                  {appointments
                    .filter((a) => a.date === '2026-09-05')
                    .map((apt) => {
                      const stBadge = getStatusBadge(apt.status);
                      return (
                        <div
                          key={apt.id}
                          onClick={() => {
                            setSelectedAppointment(apt);
                            setActiveTab('overview');
                          }}
                          className="py-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 rounded-xl cursor-pointer transition"
                        >
                          <div className="flex items-center gap-3">
                            <div className="text-center min-w-[70px]">
                              <span className="text-xs font-black text-slate-900 block">{apt.time}</span>
                              <span className="text-[10px] text-slate-400">30 mins</span>
                            </div>
                            <div className="h-8 w-1 bg-[#D97706] rounded-full" />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900 text-xs">{apt.patient.name}</span>
                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.2 text-[9px] font-extrabold border ${stBadge.bg}`}>
                                  {apt.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600">
                                with <strong className="text-slate-800 font-bold">{apt.doctor.name}</strong> ({apt.doctor.specialty}) • {apt.facility.name}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <span className="text-xs font-black text-slate-900">{apt.payment.amount}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedAppointment(apt);
                                setActiveTab('overview');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-[#D97706] hover:text-white transition"
                            >
                              Details
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* APPOINTMENT DETAIL SLIDE-OVER DRAWER (5 In-Depth Tabs) */}
        {/* ========================================================================= */}
        {selectedAppointment && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
              
              {/* Drawer Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-black text-slate-900 text-base">{selectedAppointment.id}</span>
                    {(() => {
                      const stBadge = getStatusBadge(selectedAppointment.status);
                      return (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold border ${stBadge.bg}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${stBadge.dot}`} />
                          <span>{selectedAppointment.status}</span>
                        </span>
                      );
                    })()}
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {selectedAppointment.createdVia}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedAppointment(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Subheader info */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 font-bold text-slate-800">
                      <CalendarIcon className="h-3.5 w-3.5 text-[#D97706]" />
                      {selectedAppointment.displayDate} at {selectedAppointment.time}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="font-semibold text-amber-700">{selectedAppointment.appointmentType}</span>
                  </div>

                  {/* Contextual Quick Actions */}
                  <div className="flex items-center gap-1.5">
                    {selectedAppointment.status === 'Pending' && (
                      <button
                        onClick={() => handleConfirmAppointment(selectedAppointment)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D97706] text-white text-xs font-bold hover:bg-[#B45309] transition shadow-xs"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Confirm</span>
                      </button>
                    )}

                    {selectedAppointment.status === 'Confirmed' && (
                      <button
                        onClick={() => handleCheckIn(selectedAppointment)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-600 text-white text-xs font-bold hover:bg-cyan-700 transition shadow-xs"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Check In</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setActiveActionApt(selectedAppointment);
                        setRescheduleModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reschedule</span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveActionApt(selectedAppointment);
                        setReassignModalOpen(true);
                        loadRoster();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
                    >
                      <User className="h-3 w-3" />
                      <span>Reassign</span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveActionApt(selectedAppointment);
                        setCancelModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition"
                    >
                      <XCircle className="h-3 w-3" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>

                {/* Attention Alert Banner if required */}
                {selectedAppointment.requiresAttention && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold">Attention Required:</strong> {selectedAppointment.attentionReason}
                    </div>
                  </div>
                )}

                {/* 5 Drawer Tabs */}
                <div className="flex items-center gap-1 mt-4 border-b border-slate-100 text-xs font-bold overflow-x-auto">
                  {[
                    { id: 'overview', label: 'Overview', icon: Layers },
                    { id: 'timeline', label: 'Timeline & History', icon: Clock },
                    { id: 'communication', label: 'Communication', icon: MessageSquare },
                    { id: 'notes', label: 'Notes & Escalation', icon: FileText },
                    { id: 'audit', label: 'Audit Activity', icon: Shield },
                  ].map((tab) => {
                    const TabIcon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 transition-all whitespace-nowrap ${
                          activeTab === tab.id
                            ? 'border-[#D97706] text-[#D97706]'
                            : 'border-transparent text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        <TabIcon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Drawer Content Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                
                {/* ----------------- TAB 1: OVERVIEW ----------------- */}
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    {/* Patient Card */}
                    <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Patient Details</span>
                        <span className="text-[10px] font-bold text-slate-500">{selectedAppointment.patient.id}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${selectedAppointment.patient.avatarColor}`}>
                          {selectedAppointment.patient.avatar}
                        </div>
                        <div className="flex-1">
                          <p className="font-extrabold text-slate-900 text-sm">{selectedAppointment.patient.name}</p>
                          <p className="text-xs text-slate-500">
                            {selectedAppointment.patient.phone} • {selectedAppointment.patient.email}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-600">
                            <span>Age: <strong>{selectedAppointment.patient.age}y</strong></span>
                            <span>•</span>
                            <span>Gender: <strong>{selectedAppointment.patient.gender}</strong></span>
                            <span>•</span>
                            <span>UHID: <strong className="font-mono">{selectedAppointment.patient.uhid}</strong></span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Doctor & Facility Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Doctor Card */}
                      <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Assigned Doctor</span>
                        <p className="font-extrabold text-slate-900 text-sm">{selectedAppointment.doctor.name}</p>
                        <p className="text-xs font-bold text-amber-700">{selectedAppointment.doctor.specialty}</p>
                        <p className="text-[11px] text-slate-500">{selectedAppointment.doctor.qualification}</p>
                        <p className="text-[10px] text-slate-400">{selectedAppointment.doctor.phone}</p>
                      </div>

                      {/* Facility Card */}
                      <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Hospital / Facility</span>
                        <p className="font-extrabold text-slate-900 text-sm">{selectedAppointment.facility.name}</p>
                        <p className="text-xs text-slate-600">{selectedAppointment.facility.type}</p>
                        <p className="text-[11px] text-slate-500 truncate">{selectedAppointment.facility.address}</p>
                        <p className="text-[10px] text-slate-400">{selectedAppointment.facility.phone}</p>
                      </div>
                    </div>

                    {/* Chief Complaint & Reason */}
                    <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Clinical Visit Summary</span>
                      <div>
                        <strong className="text-xs font-bold text-slate-900 block">{selectedAppointment.reason}</strong>
                        <p className="text-xs text-slate-600 mt-1">{selectedAppointment.chiefComplaint}</p>
                      </div>
                    </div>

                    {/* Teleconsult Room (if video) */}
                    {selectedAppointment.teleconsultRoom && (
                      <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider flex items-center gap-1">
                            <Video className="h-3.5 w-3.5" />
                            <span>WebRTC Tele-Health Room Active</span>
                          </span>
                          <span className="text-[10px] font-bold text-blue-700">Encrypted E2E</span>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="font-mono text-slate-700 truncate max-w-xs">{selectedAppointment.teleconsultRoom.roomUrl}</span>
                          <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-blue-200">
                            PIN: {selectedAppointment.teleconsultRoom.pin}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Payment Summary */}
                    <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payment &amp; Invoicing</span>
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            selectedAppointment.payment.status === 'Paid'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {selectedAppointment.payment.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Consultation Fee</span>
                          <strong className="text-sm font-black text-slate-900">{selectedAppointment.payment.amount}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Payment Method</span>
                          <span className="font-semibold text-slate-700">{selectedAppointment.payment.method}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Invoice #</span>
                          <span className="font-mono text-slate-700">{selectedAppointment.payment.invoiceNumber}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Settled At</span>
                          <span className="text-slate-600">{selectedAppointment.payment.paidAt || 'Pending'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ----------------- TAB 2: TIMELINE & HISTORY ----------------- */}
                {activeTab === 'timeline' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 font-medium">
                      Chronological event sequence for appointment {selectedAppointment.id}.
                    </p>

                    <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                      {selectedAppointment.timeline.map((event, idx) => (
                        <div key={idx} className="relative group">
                          <div className="absolute -left-6 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white border-2 border-[#D97706] text-[#D97706] shadow-xs">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                          </div>
                          <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-extrabold text-slate-900">{event.title}</span>
                              <span className="text-[10px] font-semibold text-slate-400">{event.timestamp}</span>
                            </div>
                            <p className="text-xs text-slate-600">{event.detail}</p>
                            <p className="text-[10px] font-semibold text-amber-700 pt-0.5">Actor: {event.actor}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ----------------- TAB 3: COMMUNICATION ----------------- */}
                {activeTab === 'communication' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-500 font-medium">
                        Patient notifications, reminders, and delivery receipts.
                      </p>
                      <button
                        onClick={() => {
                          showToast(`Dispatched instant reminder to ${selectedAppointment.patient.name} via WhatsApp & SMS.`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#D97706] text-white text-xs font-bold hover:bg-[#B45309] transition shadow-xs"
                      >
                        <Send className="h-3 w-3" />
                        <span>Send Instant Reminder</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">WhatsApp Bot</span>
                          <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                        </div>
                        <p className="font-bold text-slate-900 text-xs">{selectedAppointment.communication.whatsappStatus}</p>
                        <span className="text-[10px] text-emerald-700 font-semibold">2-Way Active</span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">SMS Gateway</span>
                          <Phone className="h-3.5 w-3.5 text-blue-600" />
                        </div>
                        <p className="font-bold text-slate-900 text-xs">{selectedAppointment.communication.smsStatus}</p>
                        <span className="text-[10px] text-blue-700 font-semibold">DND Whitelisted</span>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Email Confirmation</span>
                          <Mail className="h-3.5 w-3.5 text-purple-600" />
                        </div>
                        <p className="font-bold text-slate-900 text-xs">{selectedAppointment.communication.emailStatus}</p>
                        <span className="text-[10px] text-purple-700 font-semibold">Calendar ICS Attached</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reminder History</span>
                      <div className="text-xs text-slate-600 space-y-1">
                        <p>Total Automated Reminders Sent: <strong>{selectedAppointment.communication.remindersSent}</strong></p>
                        <p>Last Reminder Dispatched: <strong>{selectedAppointment.communication.lastReminderAt}</strong></p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ----------------- TAB 4: NOTES & ESCALATION ----------------- */}
                {activeTab === 'notes' && (
                  <div className="space-y-4">
                    {/* Escalation Status */}
                    {selectedAppointment.escalation?.isEscalated ? (
                      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                            <AlertTriangle className="h-4 w-4 text-rose-600" />
                            <span>Escalation Active [{selectedAppointment.escalation.severity}]</span>
                          </span>
                          <span className="text-[10px] font-bold text-rose-700">{selectedAppointment.escalation.category}</span>
                        </div>
                        <p className="text-xs text-rose-800 font-medium">Assigned Owner: {selectedAppointment.escalation.owner}</p>
                        <p className="text-xs text-slate-700">{selectedAppointment.escalation.reason}</p>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                        <span className="text-xs text-slate-600 font-medium">No active support escalations on this appointment.</span>
                        <button
                          onClick={() => {
                            setActiveActionApt(selectedAppointment);
                            setEscalateModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition shadow-xs"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          <span>Escalate</span>
                        </button>
                      </div>
                    )}

                    {/* Add Note Form */}
                    <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Add Internal Operational Note</span>
                      <textarea
                        rows={2}
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        placeholder="Log clinical notes, wheelchair assistance, rescheduling reasons, or support follow-ups..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                      />
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <label className="text-[10px] font-bold text-slate-500">Type:</label>
                          <select
                            value={newNoteType}
                            onChange={(e) => setNewNoteType(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                          >
                            <option value="internal">Internal Operational</option>
                            <option value="clinical">Clinical Coordination</option>
                            <option value="escalation">Escalation Note</option>
                          </select>
                        </div>
                        <button
                          onClick={handleAddNote}
                          disabled={!newNoteText.trim()}
                          className="px-3 py-1 rounded-lg bg-[#D97706] text-white text-xs font-bold hover:bg-[#B45309] disabled:opacity-40 transition"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>

                    {/* Notes Feed */}
                    <div className="space-y-2.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Logged Notes ({selectedAppointment.notes?.length || 0})</span>
                      {selectedAppointment.notes?.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No notes logged yet.</p>
                      ) : (
                        selectedAppointment.notes?.map((n) => (
                          <div key={n.id} className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-extrabold text-slate-900">{n.author} ({n.role})</span>
                              <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                            </div>
                            <p className="text-xs text-slate-700">{n.text}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* ----------------- TAB 5: AUDIT ACTIVITY ----------------- */}
                {activeTab === 'audit' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 font-medium">
                      Immutable platform security audit log capturing all administrative overrides.
                    </p>

                    <div className="space-y-2.5">
                      {selectedAppointment.auditTrail?.map((aud) => (
                        <div key={aud.id} className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold text-slate-900 font-mono">{aud.action}</span>
                            <span className="text-[10px] text-slate-400">{aud.timestamp}</span>
                          </div>
                          <p className="text-xs text-slate-600">Reason: {aud.reason}</p>
                          <p className="text-[11px] font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            {aud.diff}
                          </p>
                          <p className="text-[10px] text-slate-400">Actor: {aud.actor}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: CREATE APPOINTMENT (Clean Guided Form) */}
        {/* ========================================================================= */}
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                    <Plus className="h-4 w-4" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Create New Appointment</h3>
                </div>
                <button
                  onClick={() => setCreateModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateAppointment} className="space-y-3.5 text-xs">
                {/* Patient Section */}
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patient Information</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Patient Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Ramesh Chandra"
                        value={newAptForm.patientName}
                        onChange={(e) => setNewAptForm({ ...newAptForm, patientName: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Phone Number *</label>
                      <input
                        type="text"
                        required
                        placeholder="+91 98XXX XXXXX"
                        value={newAptForm.patientPhone}
                        onChange={(e) => setNewAptForm({ ...newAptForm, patientPhone: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        placeholder="patient@gmail.com"
                        value={newAptForm.patientEmail}
                        onChange={(e) => setNewAptForm({ ...newAptForm, patientEmail: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Age</label>
                      <input
                        type="number"
                        value={newAptForm.patientAge}
                        onChange={(e) => setNewAptForm({ ...newAptForm, patientAge: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Gender</label>
                      <select
                        value={newAptForm.patientGender}
                        onChange={(e) => setNewAptForm({ ...newAptForm, patientGender: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      >
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Doctor & Facility Section */}
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Clinical Roster &amp; Slot</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Specialist Doctor</label>
                      <select
                        value={newAptForm.doctorName}
                        onChange={(e) => setNewAptForm({ ...newAptForm, doctorName: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      >
                        {rosterDoctors.map((doc) => (
                          <option key={doc.id} value={doc.name}>{doc.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Hospital / Clinic</label>
                      <select
                        value={newAptForm.facilityName}
                        onChange={(e) => setNewAptForm({ ...newAptForm, facilityName: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      >
                        {rosterFacilities.map((fac) => (
                          <option key={fac.id} value={fac.name}>{fac.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Type</label>
                      <select
                        value={newAptForm.appointmentType}
                        onChange={(e) => setNewAptForm({ ...newAptForm, appointmentType: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      >
                        <option value="In-person">In-person (OPD)</option>
                        <option value="Video">Video Tele-Health</option>
                        <option value="Follow-up">Follow-up</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Date</label>
                      <input
                        type="date"
                        value={newAptForm.date}
                        onChange={(e) => setNewAptForm({ ...newAptForm, date: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Slot Time</label>
                      <select
                        value={newAptForm.time}
                        onChange={(e) => setNewAptForm({ ...newAptForm, time: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      >
                        <option value="09:00 AM">09:00 AM</option>
                        <option value="10:00 AM">10:00 AM</option>
                        <option value="11:00 AM">11:00 AM</option>
                        <option value="02:00 PM">02:00 PM</option>
                        <option value="04:30 PM">04:30 PM</option>
                        <option value="06:00 PM">06:00 PM</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Reason & Billing */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Consultation Reason / Chief Complaint</label>
                    <input
                      type="text"
                      placeholder="e.g. Hypertension review, Fever & chills"
                      value={newAptForm.reason}
                      onChange={(e) => setNewAptForm({ ...newAptForm, reason: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Consultation Fee</label>
                    <input
                      type="text"
                      value={newAptForm.fee}
                      onChange={(e) => setNewAptForm({ ...newAptForm, fee: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] transition shadow-xs"
                  >
                    Confirm &amp; Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: RESCHEDULE APPOINTMENT */}
        {/* ========================================================================= */}
        {rescheduleModalOpen && activeActionApt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <RotateCcw className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Reschedule Appointment</h3>
                    <p className="text-[10px] text-slate-400">{activeActionApt.id} • {activeActionApt.patient.name}</p>
                  </div>
                </div>
                <button onClick={() => setRescheduleModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Select New Date</label>
                  <input
                    type="date"
                    value={rescheduleData.date}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Available Slot</label>
                  <select
                    value={rescheduleData.slot}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, slot: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  >
                    <option value="09:30 AM">09:30 AM (Available)</option>
                    <option value="11:30 AM">11:30 AM (Available)</option>
                    <option value="03:00 PM">03:00 PM (Available)</option>
                    <option value="05:30 PM">05:30 PM (Available)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Rescheduling Reason *</label>
                  <select
                    value={rescheduleData.reason}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, reason: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  >
                    <option value="Patient requested time change">Patient requested time change</option>
                    <option value="Doctor emergency OT schedule clash">Doctor emergency OT schedule clash</option>
                    <option value="Facility OPD capacity overrun">Facility OPD capacity overrun</option>
                    <option value="Administrative slot optimization">Administrative slot optimization</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Auditor Notes</label>
                  <input
                    type="text"
                    placeholder="Optional remarks for timeline log..."
                    value={rescheduleData.notes}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, notes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setRescheduleModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeReschedule}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs"
                >
                  Save &amp; Notify Patient
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: CANCEL APPOINTMENT */}
        {/* ========================================================================= */}
        {cancelModalOpen && activeActionApt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                    <XCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Cancel Appointment</h3>
                    <p className="text-[10px] text-slate-400">{activeActionApt.id} • {activeActionApt.patient.name}</p>
                  </div>
                </div>
                <button onClick={() => setCancelModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Cancellation Reason *</label>
                  <select
                    value={cancelData.reason}
                    onChange={(e) => setCancelData({ ...cancelData, reason: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  >
                    <option value="Patient emergency / unavailable">Patient emergency / unavailable</option>
                    <option value="Doctor unavailable / sudden leave">Doctor unavailable / sudden leave</option>
                    <option value="Duplicate booking detected">Duplicate booking detected</option>
                    <option value="Medical condition resolved">Medical condition resolved</option>
                    <option value="Other administrative grounds">Other administrative grounds</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Reason Details / Remarks</label>
                  <textarea
                    rows={2}
                    placeholder="Mandatory notes for audit trail..."
                    value={cancelData.notes}
                    onChange={(e) => setCancelData({ ...cancelData, notes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                {activeActionApt.payment.status === 'Paid' && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-emerald-900">Initiate Full Refund ({activeActionApt.payment.amount})</p>
                      <p className="text-[10px] text-emerald-700">Settled to original source via Payment Gateway</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={cancelData.refundRequested}
                      onChange={(e) => setCancelData({ ...cancelData, refundRequested: e.target.checked })}
                      className="rounded text-[#D97706] focus:ring-[#D97706]"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setCancelModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Keep Appointment
                </button>
                <button
                  onClick={executeCancel}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 shadow-xs"
                >
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: REASSIGN DOCTOR / FACILITY */}
        {/* ========================================================================= */}
        {reassignModalOpen && activeActionApt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Reassign Clinician / Facility</h3>
                    <p className="text-[10px] text-slate-400">{activeActionApt.id} • Current: {activeActionApt.doctor.name}</p>
                  </div>
                </div>
                <button onClick={() => setReassignModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">New Doctor *</label>
                  <select
                    value={reassignData.newDoctor}
                    onChange={(e) => setReassignData({ ...reassignData, newDoctor: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  >
                    {rosterDoctors.map((doc) => (
                      <option key={doc.id} value={doc.name}>{doc.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Facility *</label>
                  <select
                    value={reassignData.newHospital}
                    onChange={(e) => setReassignData({ ...reassignData, newHospital: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  >
                    {rosterFacilities.map((fac) => (
                      <option key={fac.id} value={fac.name}>{fac.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Reassignment Rationale</label>
                  <input
                    type="text"
                    value={reassignData.reason}
                    onChange={(e) => setReassignData({ ...reassignData, reason: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setReassignModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeReassign}
                  className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 shadow-xs"
                >
                  Confirm Reassignment
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: ESCALATION / FLAG */}
        {/* ========================================================================= */}
        {escalateModalOpen && activeActionApt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Flag for Support Escalation</h3>
                    <p className="text-[10px] text-slate-400">{activeActionApt.id} • {activeActionApt.patient.name}</p>
                  </div>
                </div>
                <button onClick={() => setEscalateModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Severity Level</label>
                    <select
                      value={escalateData.severity}
                      onChange={(e) => setEscalateData({ ...escalateData, severity: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent / Critical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Category</label>
                    <select
                      value={escalateData.category}
                      onChange={(e) => setEscalateData({ ...escalateData, category: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                    >
                      <option value="Doctor Delayed">Doctor Delayed</option>
                      <option value="Patient Dispute">Patient Dispute</option>
                      <option value="Payment Failure">Payment Failure</option>
                      <option value="Clinical Priority">Clinical Priority</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Assigned Lead / Owner</label>
                  <select
                    value={escalateData.owner}
                    onChange={(e) => setEscalateData({ ...escalateData, owner: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  >
                    <option value="Kiran Patel (Admin Ops)">Kiran Patel (Admin Ops)</option>
                    <option value="Pooja Verma (Senior Coordinator)">Pooja Verma (Senior Coordinator)</option>
                    <option value="Dr. Radhika Sen (Chief Credentialing)">Dr. Radhika Sen (Chief Credentialing)</option>
                    <option value="Support Escalation Team">Support Escalation Team</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Escalation Rationale &amp; Notes *</label>
                  <textarea
                    rows={2}
                    value={escalateData.notes}
                    onChange={(e) => setEscalateData({ ...escalateData, notes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setEscalateModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeEscalation}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 shadow-xs"
                >
                  Flag &amp; Assign
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}
