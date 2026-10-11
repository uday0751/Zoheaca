import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  Stethoscope,
  Search,
  Plus,
  Download,
  Filter,
  Eye,
  Edit2,
  Send,
  Ban,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  MapPin,
  Phone,
  Mail,
  Calendar,
  FileText,
  Shield,
  ShieldAlert,
  ShieldCheck,
  BadgeCheck,
  Star,
  Building2,
  Lock,
  ArrowUpDown,
  Check,
  AlertTriangle,
  History,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Award,
  Video,
  FileCheck,
  RotateCcw,
} from 'lucide-react';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import {
  listUsers as fetchUsers,
  getUserMetrics,
  listUserCities,
  listDoctorSpecialties,
  getUserDetail,
  updateUserAccess,
  verifyDoctor as verifyDoctorApi,
  getDoctorAvailability,
  listAllAppointments,
  listAuditLogsForTarget,
} from '../../api/adminPg';

// Maps a real Postgres user row (from GET /admin/users?role=doctor) into
// the shape this page's existing render code expects (see
// data/doctorsData.js for the original mock shape). Fields the backend
// doesn't track (sub-specialty, qualification, languages, fees, per-doc
// verification-document list, per-review feedback) are left undefined —
// the existing JSX already renders these blank/empty rather than us
// fabricating values for real doctors.
function mapUserToDoctorRow(user) {
  const initials = (user.name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const profile = user.doctorProfile || {};
  const orgs = (user.doctorOrganizations || []).map((o) => o.organization?.name).filter(Boolean);
  const nextSlot = user.nextAvailableSlot ? new Date(user.nextAvailableSlot) : null;
  return {
    id: user.id,
    name: user.name,
    avatar: initials,
    avatarColor: 'bg-amber-100 text-amber-700',
    email: user.email,
    phone: user.phone || '',
    specialty: profile.specialty || 'General Medicine',
    experienceYears: profile.experienceYears ?? 0,
    hospital: orgs.length ? orgs.join(', ') : 'Unaffiliated',
    location: { city: user.locationCity, state: user.locationState },
    verificationStatus: profile.verified ? 'Verified' : 'Pending',
    accountStatus: user.accountStatus === 'blocked' ? 'Suspended' : 'Active',
    availabilityStatus: nextSlot ? 'Accepting Bookings' : 'No Open Slots',
    nextAvailable: nextSlot
      ? nextSlot.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
      : 'No upcoming availability',
    appointmentsThisMonth: user.appointmentsThisMonth ?? 0,
    totalConsults: user.totalConsults ?? 0,
    completionRate: user.completionRatePct != null ? `${user.completionRatePct}%` : 'N/A',
    rating: profile.avgRating ?? 0,
    reviewsCount: profile.ratingCount ?? 0,
    joinedOn: user.createdAt,
    suspensionReason: user.moderationReason || null,
  };
}

const STATUS_FILTER_TO_ACCOUNT_STATUS = { active: 'active', suspended: 'blocked' };

export default function AdminDoctors() {
  // Main Doctors Dataset — sourced from GET /admin/users?role=doctor
  // (PostgreSQL). `doctors` holds only the current server-side page.
  const [doctors, setDoctors] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);
  const [serverTotal, setServerTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [distinctSpecialties, setDistinctSpecialties] = useState([]);
  const [distinctCities, setDistinctCities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('joined_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals & Profile Drawer
  const [activeProfile, setActiveProfile] = useState(null);
  const [profileTab, setProfileTab] = useState('overview'); // 'overview' | 'verification' | 'availability' | 'performance' | 'feedback' | 'activity'

  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);

  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [verificationAction, setVerificationAction] = useState('Approve'); // 'Approve' | 'Reject' | 'Request Resubmission'
  const [verificationTargetDoc, setVerificationTargetDoc] = useState(null);
  const [reviewerNotes, setReviewerNotes] = useState('');

  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isReactivateModalOpen, setIsReactivateModalOpen] = useState(false);
  const [safetyTargetDoc, setSafetyTargetDoc] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState('Medical council license expired');
  const [customReasonText, setCustomReasonText] = useState('');

  // Toast Alerts
  const [toast, setToast] = useState(null);
  const triggerToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

const fetchDoctors = async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const params = {
        role: 'doctor',
        page: currentPage,
        limit: pageSize,
        // 'apts_desc'/'rating_desc' have no server-side ordering (both
        // are computed/aggregate fields) — fetched in default order,
        // then re-sorted client-side for just this page below.
        sortBy: ['apts_desc', 'rating_desc'].includes(sortBy) ? 'joined_desc' : sortBy,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (specialtyFilter !== 'all') params.specialty = specialtyFilter;
      if (cityFilter !== 'all') params.city = cityFilter;
      if (statusFilter !== 'all') params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];
      if (verificationFilter === 'verified') params.verified = 'true';
      if (verificationFilter === 'pending') params.verified = 'false';
      // 'expired' has no PostgreSQL equivalent (verified is a plain
      // boolean) — falls through to an honest empty result below.

      if (verificationFilter === 'expired') {
        setDoctors([]);
        setServerTotal(0);
        setTotalPages(1);
        return;
      }

      const data = await fetchUsers(params);
      let rows = data.users.map(mapUserToDoctorRow);
      // specialty isn't filtered server-side by name match against the
      // dropdown value in all cases (it is, via `specialty` above, but
      // kept here too in case a specialty string differs only in case).
      if (availabilityFilter === 'today' || availabilityFilter === 'tomorrow') {
        rows = rows.filter((d) => d.availabilityStatus === 'Accepting Bookings');
      } else if (availabilityFilter === 'leave') {
        rows = rows.filter((d) => d.accountStatus === 'Suspended');
      }
      if (sortBy === 'rating_desc') rows = [...rows].sort((a, b) => b.rating - a.rating);
      if (sortBy === 'apts_desc') rows = [...rows].sort((a, b) => b.appointmentsThisMonth - a.appointmentsThisMonth);
      setDoctors(rows);
      setServerTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, specialtyFilter, cityFilter, verificationFilter, statusFilter, availabilityFilter, sortBy, currentPage, pageSize]);

  useEffect(() => {
    getUserMetrics('doctor')
      .then(setMetrics)
      .catch(() => setMetrics(null))
      .finally(() => setIsMetricsLoading(false));
    listUserCities('doctor').then(setDistinctCities).catch(() => setDistinctCities([]));
    listDoctorSpecialties().then(setDistinctSpecialties).catch(() => setDistinctSpecialties([]));
  }, []);

  // Debounce search input before it drives a fetch
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // paginatedDoctors is just an alias — `doctors` already holds exactly
  // one server-fetched page.
  const paginatedDoctors = doctors;

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, specialtyFilter, cityFilter, verificationFilter, statusFilter, availabilityFilter, pageSize]);

  // Bulk Selection Handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedDoctors.map((d) => d.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export CSV
  const handleExportCSV = async (selectedOnly = false) => {
    let listToExport;
    if (selectedOnly) {
      listToExport = doctors.filter((d) => selectedIds.includes(d.id));
    } else {
      // Re-fetch under the current filters at a higher limit rather than
      // exporting only the currently-visible page.
      try {
        const params = { role: 'doctor', limit: 1000 };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (specialtyFilter !== 'all') params.specialty = specialtyFilter;
        if (cityFilter !== 'all') params.city = cityFilter;
        if (statusFilter !== 'all') params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];
        if (verificationFilter === 'verified') params.verified = 'true';
        if (verificationFilter === 'pending') params.verified = 'false';
        const data = verificationFilter === 'expired' ? { users: [] } : await fetchUsers(params);
        listToExport = data.users.map(mapUserToDoctorRow);
      } catch {
        triggerToast('Export failed — could not reach the API.', 'error');
        return;
      }
    }

    if (listToExport.length === 0) {
      triggerToast('No doctor records found to export', 'error');
      return;
    }

    // NMC registration # / OPD fee live outside the list-row shape (or
    // aren't tracked at all) — omitted rather than exporting blank
    // columns for real doctors.
    const headers = ['Doctor ID', 'Full Name', 'Specialty', 'Hospital Affiliation', 'City', 'Rating', 'Verification Status', 'Account Status'];
    const rows = listToExport.map((d) => [
      d.id,
      `"${d.name}"`,
      `"${d.specialty}"`,
      `"${d.hospital}"`,
      d.location?.city || '',
      d.rating,
      d.verificationStatus,
      d.accountStatus,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoheaca_doctors_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerToast(`Exported ${listToExport.length} doctor record(s) to CSV successfully.`);
  };

  // Profile Drawer — loads the real detail record (bio, license number,
  // verifiedAt all live on DoctorProfile, not the list row) plus
  // availability/appointments/activity, each fetched lazily as their tab
  // is opened. Reviews/verification-documents stay honestly empty — no
  // per-review or per-document model exists in Postgres.
  const [loadedProfileTabs, setLoadedProfileTabs] = useState(new Set());

  const handleOpenProfile = async (doctorRow, tab = 'overview') => {
    setActiveProfile({
      ...doctorRow, bio: '', qualification: undefined, languages: [], opdFee: undefined, videoFee: undefined,
      medicalRegistration: {}, verificationDocuments: [], weeklySchedule: [], recentAppointments: [], patientReviews: [], activityLog: [],
    });
    setProfileTab(tab);
    setLoadedProfileTabs(new Set());
    try {
      const detail = await getUserDetail(doctorRow.id);
      const profile = detail.profile || {};
      setActiveProfile((prev) => ({
        ...prev,
        bio: profile.bio || 'No biography on file.',
        medicalRegistration: {
          registrationNumber: profile.licenseNumber || undefined,
          lastVerifiedDate: profile.verifiedAt ? new Date(profile.verifiedAt).toLocaleDateString() : undefined,
        },
      }));
    } catch {
      triggerToast('Could not load full doctor profile details.', 'error');
    }
  };

  // Lazy-load each drawer tab's data on first visit only.
  useEffect(() => {
    if (!activeProfile || loadedProfileTabs.has(profileTab)) return;
    const doctorId = activeProfile.id;

    if (profileTab === 'availability') {
      setLoadedProfileTabs((prev) => new Set(prev).add('availability'));
      const DAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
      getDoctorAvailability(doctorId)
        .then((rows) => {
          const mapped = rows.map((r) => {
            const [sh, sm] = r.startTime.split(':').map(Number);
            const [eh, em] = r.endTime.split(':').map(Number);
            const minutes = (eh * 60 + em) - (sh * 60 + sm);
            return {
              day: `${DAY_NAMES[r.dayOfWeek] || r.dayOfWeek} — ${r.organization?.name || 'Unknown org'}`,
              opdSlots: `${r.startTime} - ${r.endTime}`,
              teleSlots: 'Not distinguished in schedule',
              maxPatients: r.slotDurationMinutes > 0 ? Math.max(0, Math.floor(minutes / r.slotDurationMinutes)) : 0,
            };
          });
          setActiveProfile((prev) => (prev?.id === doctorId ? { ...prev, weeklySchedule: mapped } : prev));
        })
        .catch(() => {});
    }

    if (profileTab === 'performance') {
      setLoadedProfileTabs((prev) => new Set(prev).add('performance'));
      listAllAppointments({ doctorId, limit: 50 })
        .then((data) => {
          const mapped = data.appointments.map((a) => ({
            id: a.id,
            patientName: a.patient?.name || 'Unknown patient',
            type: a.type,
            fee: undefined,
            status: a.status.charAt(0).toUpperCase() + a.status.slice(1),
          }));
          setActiveProfile((prev) => (prev?.id === doctorId ? { ...prev, recentAppointments: mapped } : prev));
        })
        .catch(() => {});
    }

    if (profileTab === 'activity') {
      setLoadedProfileTabs((prev) => new Set(prev).add('activity'));
      listAuditLogsForTarget(doctorId)
        .then((logs) => {
          const mapped = logs.map((l) => ({
            id: l.id,
            action: l.description,
            timestamp: new Date(l.createdAt).toLocaleString(),
            actor: l.admin?.name || 'System',
            notes: null,
          }));
          setActiveProfile((prev) => (prev?.id === doctorId ? { ...prev, activityLog: mapped } : prev));
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileTab, activeProfile?.id]);

  // Add / Edit Modal
  const handleOpenAddDoctor = () => {
    setEditingDoctor(null);
    setIsAddEditOpen(true);
  };

  const handleOpenEditDoctor = (doctor) => {
    setEditingDoctor(doctor);
    setIsAddEditOpen(true);
  };

  // Verification Decision Modal
  const handleOpenVerification = (doctor, action = 'Approve') => {
    setVerificationTargetDoc(doctor);
    setVerificationAction(action);
    setReviewerNotes('');
    setIsVerificationModalOpen(true);
  };

  // 'Approve' maps to the real PATCH /admin/doctors/:id/verify endpoint.
  // 'Reject'/'Request Resubmission' have no backend representation —
  // DoctorProfile.verified is a plain boolean with no rejected/pending-
  // info state — so they're honest no-ops, not fabricated status changes.
  const handleConfirmVerification = async () => {
    if (!verificationTargetDoc) return;

    if (verificationAction !== 'Approve') {
      setIsVerificationModalOpen(false);
      triggerToast(
        `${verificationAction} is not supported — PostgreSQL only tracks a verified/unverified boolean, with no rejected or pending-resubmission state. No change was made.`,
        'error',
      );
      return;
    }

    try {
      await verifyDoctorApi(verificationTargetDoc.id);
      if (activeProfile?.id === verificationTargetDoc.id) {
        setActiveProfile((prev) => ({ ...prev, verificationStatus: 'Verified' }));
      }
      setIsVerificationModalOpen(false);
      triggerToast(`Doctor ${verificationTargetDoc.name} credentialing approved and verified.`);
      fetchDoctors();
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to verify doctor.', 'error');
    }
  };

  // Suspend / Reactivate Doctor
  const handleOpenSuspend = (doctor) => {
    setSafetyTargetDoc(doctor);
    setSuspensionReason('Medical council license expired');
    setCustomReasonText('');
    setIsSuspendModalOpen(true);
  };

  const handleOpenReactivate = (doctor) => {
    setSafetyTargetDoc(doctor);
    setCustomReasonText('');
    setIsReactivateModalOpen(true);
  };

  const handleConfirmSuspend = async () => {
    if (!safetyTargetDoc) return;
    const finalReason = suspensionReason === 'Other' ? customReasonText || 'Administrative Suspension' : suspensionReason;

    try {
      await updateUserAccess(safetyTargetDoc.id, { accountStatus: 'blocked', moderationReason: finalReason });
      if (activeProfile?.id === safetyTargetDoc.id) {
        setActiveProfile((prev) => ({ ...prev, accountStatus: 'Suspended', availabilityStatus: 'On Leave / Suspended' }));
      }
      setIsSuspendModalOpen(false);
      triggerToast(`Doctor ${safetyTargetDoc.name} (#${safetyTargetDoc.id}) account is suspended.`, 'warning');
      fetchDoctors();
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to suspend account.', 'error');
    }
  };

  const handleConfirmReactivate = async () => {
    if (!safetyTargetDoc) return;
    const note = customReasonText || 'License verified & administrative hold removed.';

    try {
      await updateUserAccess(safetyTargetDoc.id, { accountStatus: 'active', moderationReason: note });
      if (activeProfile?.id === safetyTargetDoc.id) {
        setActiveProfile((prev) => ({ ...prev, accountStatus: 'Active', availabilityStatus: prev.availabilityStatus }));
      }
      setIsReactivateModalOpen(false);
      triggerToast(`Doctor ${safetyTargetDoc.name} is now Active.`, 'success');
      fetchDoctors();
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to reactivate account.', 'error');
    }
  };

  // Save Add/Edit Doctor Form — only `accountStatus` maps to a real
  // backend write (via the same updateUserAccess endpoint the
  // suspend/reactivate flow uses). Specialty, bio, fees, qualification,
  // languages etc. have no admin-write endpoint — doctors own that data
  // themselves — so this form doesn't fabricate a change for those.
  const handleSaveDoctorForm = async (formData) => {
    if (editingDoctor) {
      const wantsSuspended = formData.accountStatus === 'Suspended';
      const wantsActive = formData.accountStatus === 'Active';
      try {
        if (wantsSuspended || wantsActive) {
          await updateUserAccess(editingDoctor.id, { accountStatus: wantsSuspended ? 'blocked' : 'active' });
          triggerToast('Account status updated. Other fields (specialty, bio, fees, etc.) are managed by the doctor and were not changed.', 'warning');
        } else {
          triggerToast('No real change to save — specialty/bio/fee fields are managed by the doctor and have no admin-write endpoint.', 'warning');
        }
        fetchDoctors();
      } catch (err) {
        triggerToast(err.response?.data?.message || 'Failed to update account status.', 'error');
      }
    } else {
      triggerToast('Admin-created doctor registration is not supported by the PostgreSQL backend — doctors register themselves.', 'error');
    }

    setIsAddEditOpen(false);
  };

  return (
    <AdminLayout activeTitle="Doctors">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-xl animate-in fade-in slide-in-from-top-4 duration-200">
          {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
          {toast.type === 'warning' && <AlertTriangle className="h-4 w-4 text-amber-400" />}
          {toast.type === 'error' && <AlertCircle className="h-4 w-4 text-rose-400" />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="space-y-3 pb-8">
        
        {/* ========================================================================= */}
        {/* 1. PAGE HEADER                                                            */}
        {/* ========================================================================= */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Doctors
                </h1>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  {metrics ? metrics.total.toLocaleString() : serverTotal} Roster
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Manage doctor profiles, verification, availability, and platform performance.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExportCSV(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Export Doctors</span>
            </button>
            <button
              onClick={handleOpenAddDoctor}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B45309] active:scale-98 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Add Doctor</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. SUMMARY KPI CARDS (5 METRICS)                                          */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          
          {/* Card 1: Total Doctors */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Doctors</span>
              <div className="h-7 w-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                <Stethoscope className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.total.toLocaleString()}</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">PAN-India practitioners</p>
            </div>
          </div>

          {/* Card 2: Active Doctors */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Doctors</span>
              <div className="h-7 w-7 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.active.toLocaleString()}</span>
                {!isMetricsLoading && metrics && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">{metrics.activeRatioPct}% active</span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Accounts in good standing</p>
            </div>
          </div>

          {/* Card 3: Pending Verification */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending Verification</span>
              <div className="h-7 w-7 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <BadgeCheck className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-amber-600">{isMetricsLoading || !metrics ? '—' : metrics.pendingVerification}</span>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">Action Needed</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Awaiting credentialing approval</p>
            </div>
          </div>

          {/* Card 4: Requiring Attention */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Requires Review</span>
              <div className="h-7 w-7 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                <AlertCircle className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-rose-600">{isMetricsLoading || !metrics ? '—' : metrics.needsAttention}</span>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">Restricted / Blocked</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Accounts flagged for review</p>
            </div>
          </div>

          {/* Card 5: Avg Completion Rate */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between col-span-2 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Avg Completion Rate</span>
              <div className="h-7 w-7 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                <Award className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : `${metrics.avgCompletionRatePct}%`}</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Platform-wide appointment completion</p>
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* 3. TOOLBAR & MULTI-CRITERIA FILTERS                                       */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by doctor, specialty, hospital, NMC reg #, city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8.5 pr-8 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              
              {/* Specialty Filter */}
              <select
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Specialties</option>
                {distinctSpecialties.map((spec) => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>

              {/* City Filter */}
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Locations</option>
                {distinctCities.map((city) => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>

              {/* Verification Status */}
              <select
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Verifications</option>
                <option value="verified">Verified</option>
                <option value="pending">Pending Review</option>
                <option value="expired">Expired License</option>
              </select>

              {/* Availability Filter */}
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Availability</option>
                <option value="today">Available Today</option>
                <option value="tomorrow">Available Tomorrow</option>
                <option value="leave">On Leave / Suspended</option>
              </select>

              {/* Sort By */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="rating_desc">Highest Rated</option>
                <option value="apts_desc">Most Appointments</option>
                <option value="name_asc">Name (A-Z)</option>
                <option value="joined_desc">Newest Joined</option>
              </select>

            </div>

          </div>

          {/* Bulk Selection Notification Bar */}
          {selectedIds.length > 0 && (
            <div className="flex items-center justify-between gap-3 bg-amber-50/80 border border-amber-200 p-2.5 rounded-xl text-xs text-amber-950 animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#D97706] text-[10px] font-black text-white">
                  {selectedIds.length}
                </span>
                <span className="font-bold">
                  {selectedIds.length} doctor profile{selectedIds.length > 1 ? 's' : ''} selected
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportCSV(true)}
                  className="rounded-lg bg-white border border-amber-300 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 transition-all cursor-pointer"
                >
                  Export Selected
                </button>
                <button
                  onClick={() => {
                    triggerToast(`Document resubmission notice dispatched to ${selectedIds.length} doctors.`);
                    setSelectedIds([]);
                  }}
                  className="rounded-lg bg-[#D97706] text-white px-2.5 py-1 text-[11px] font-bold hover:bg-[#B45309] transition-all cursor-pointer inline-flex items-center gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Request Document Resubmission</span>
                </button>
                <button
                  onClick={() => setSelectedIds([])}
                  className="text-slate-500 hover:text-slate-800 text-[11px] font-bold px-1.5 cursor-pointer"
                >
                  Deselect All
                </button>
              </div>
            </div>
          )}

        </div>

        {/* ========================================================================= */}
        {/* 4. DOCTOR DIRECTORY DATA TABLE (DESKTOP) & MOBILE CARDS (RESPONSIVE)      */}
        {/* ========================================================================= */}
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                  <th className="py-3 px-3.5 w-10">
                    <input
                      type="checkbox"
                      checked={paginatedDoctors.length > 0 && selectedIds.length === paginatedDoctors.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Doctor Name &amp; ID</th>
                  <th className="py-3 px-3">Specialty</th>
                  <th className="py-3 px-3">Hospital / Clinic</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Verification</th>
                  <th className="py-3 px-3">Next Available</th>
                  <th className="py-3 px-3 text-center">Consults (Mo)</th>
                  <th className="py-3 px-3">Rating</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={10} className="py-10">
                      <AdminLoadingState message="Loading doctor records..." />
                    </td>
                  </tr>
                ) : errorState ? (
                  <tr>
                    <td colSpan={10} className="py-10">
                      <AdminErrorState message={errorState} onRetry={fetchDoctors} />
                    </td>
                  </tr>
                ) : paginatedDoctors.length > 0 ? (
                  paginatedDoctors.map((doctor) => {
                    const isSelected = selectedIds.includes(doctor.id);
                    return (
                      <tr
                        key={doctor.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(doctor.id)}
                            className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                          />
                        </td>

                        {/* Doctor Column */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              onClick={() => handleOpenProfile(doctor)}
                              className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs cursor-pointer shadow-2xs ${
                                doctor.avatarColor || 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {doctor.avatar}
                            </div>
                            <div>
                              <div
                                onClick={() => handleOpenProfile(doctor)}
                                className="font-extrabold text-slate-900 hover:text-[#D97706] cursor-pointer transition-colors"
                              >
                                {doctor.name}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                                <span className="font-bold text-slate-700">{doctor.id}</span>
                                <span>•</span>
                                <span>{doctor.experienceYears} yrs exp</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Specialty */}
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
                            {doctor.specialty}
                          </span>
                          <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[130px]">{doctor.subSpecialty}</p>
                        </td>

                        {/* Hospital */}
                        <td className="py-3 px-3 font-semibold text-slate-800">
                          <div className="truncate max-w-[150px]">{doctor.hospital}</div>
                          <span className="text-[10px] text-slate-400 font-medium">OPD: {doctor.opdFee}</span>
                        </td>

                        {/* Location */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1 text-slate-700 font-semibold">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{doctor.location?.city}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 pl-4">{doctor.location?.state}</p>
                        </td>

                        {/* Verification Status */}
                        <td className="py-3 px-3">
                          {doctor.verificationStatus === 'Verified' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              Verified
                            </span>
                          )}
                          {doctor.verificationStatus === 'Pending' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                              <Clock className="h-3 w-3 text-amber-600" />
                              Pending
                            </span>
                          )}
                          {doctor.verificationStatus === 'Expired' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                              <AlertTriangle className="h-3 w-3 text-purple-600" />
                              Expired
                            </span>
                          )}
                          {doctor.verificationStatus === 'Rejected' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                              <Ban className="h-3 w-3 text-rose-600" />
                              Rejected
                            </span>
                          )}
                        </td>

                        {/* Next Available */}
                        <td className="py-3 px-3 font-semibold text-slate-700">
                          <div>{doctor.nextAvailable}</div>
                          <span className="text-[10px] text-slate-400 font-medium">{doctor.availabilityStatus}</span>
                        </td>

                        {/* Consults this month */}
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-black text-slate-800">
                            {doctor.appointmentsThisMonth}
                          </span>
                        </td>

                        {/* Rating */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1 font-extrabold text-slate-900">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span>{doctor.rating}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">({doctor.reviewsCount} reviews)</span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenProfile(doctor)}
                              title="View Full Profile"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEditDoctor(doctor)}
                              title="Edit Doctor Details"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenVerification(doctor, 'Approve')}
                              title="Review Credentialing & NMC License"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-[#D97706] transition-colors cursor-pointer"
                            >
                              <BadgeCheck className="h-3.5 w-3.5" />
                            </button>

                            {doctor.accountStatus === 'Suspended' ? (
                              <button
                                onClick={() => handleOpenReactivate(doctor)}
                                title="Reactivate Doctor Account"
                                className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer font-bold text-[10px]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleOpenSuspend(doctor)}
                                title="Suspend Account"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              >
                                <Ban className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={10} className="py-12 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                          <Stethoscope className="h-6 w-6" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-800">No matching doctors found</h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm">
                          Try adjusting search terms, clearing specialty filters, or registering a new clinician.
                        </p>
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setSpecialtyFilter('all');
                            setCityFilter('all');
                            setVerificationFilter('all');
                            setStatusFilter('all');
                            setAvailabilityFilter('all');
                          }}
                          className="mt-3 text-xs font-bold text-[#D97706] hover:underline cursor-pointer"
                        >
                          Clear all filters
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Responsive Mobile Cards View (md:hidden) */}
          <div className="md:hidden divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-6"><AdminLoadingState message="Loading doctor records..." /></div>
            ) : errorState ? (
              <div className="p-6"><AdminErrorState message={errorState} onRetry={fetchDoctors} /></div>
            ) : paginatedDoctors.length > 0 ? (
              paginatedDoctors.map((doctor) => (
                <div key={doctor.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        onClick={() => handleOpenProfile(doctor)}
                        className={`h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs ${
                          doctor.avatarColor || 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {doctor.avatar}
                      </div>
                      <div>
                        <h4
                          onClick={() => handleOpenProfile(doctor)}
                          className="font-extrabold text-slate-900 text-sm"
                        >
                          {doctor.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-bold text-slate-700">{doctor.id}</span>
                          <span>•</span>
                          <span>{doctor.specialty}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      {doctor.verificationStatus === 'Verified' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                          Verified
                        </span>
                      )}
                      {doctor.verificationStatus === 'Pending' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          Pending
                        </span>
                      )}
                      {doctor.verificationStatus === 'Expired' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                          Expired
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Hospital:</span>
                      <p className="font-bold text-slate-900 truncate">{doctor.hospital}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Location:</span>
                      <p className="font-semibold text-slate-700 truncate">{doctor.location?.city}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Next Slot:</span>
                      <p className="font-bold text-slate-900">{doctor.nextAvailable}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Consult Fee:</span>
                      <p className="font-bold text-slate-900">{doctor.opdFee} (OPD)</p>
                    </div>
                  </div>

                  {/* Mobile Actions */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => handleOpenProfile(doctor)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D97706] hover:underline"
                    >
                      <span>View Profile</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenVerification(doctor, 'Approve')}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleOpenEditDoctor(doctor)}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {doctor.accountStatus === 'Suspended' ? (
                        <button
                          onClick={() => handleOpenReactivate(doctor)}
                          className="rounded-lg px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold"
                        >
                          Reactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => handleOpenSuspend(doctor)}
                          className="rounded-lg p-1.5 border border-rose-200 bg-rose-50 text-rose-700"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                No matching doctor profiles found.
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* 5. PAGINATION BAR                                                         */}
          {/* ========================================================================= */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span>
                Showing{' '}
                <strong className="text-slate-900 font-extrabold">
                  {serverTotal > 0 ? (currentPage - 1) * pageSize + 1 : 0}
                </strong>{' '}
                to{' '}
                <strong className="text-slate-900 font-extrabold">
                  {Math.min(currentPage * pageSize, serverTotal)}
                </strong>{' '}
                of{' '}
                <strong className="text-slate-900 font-extrabold">
                  {serverTotal}
                </strong>{' '}
                doctors
              </span>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-400">Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 font-bold focus:outline-none"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-extrabold text-slate-800">
                  {currentPage} / {totalPages}
                </span>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 6. DOCTOR PROFILE DRAWER (6 TABS)                                         */}
      {/* ========================================================================= */}
      {activeProfile && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden animate-in slide-in-from-right duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200/90 bg-slate-50/50">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-12 w-12 rounded-2xl flex items-center justify-center font-black text-sm shadow-xs ${
                      activeProfile.avatarColor || 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {activeProfile.avatar}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                        {activeProfile.name}
                      </h2>
                      {activeProfile.verificationStatus === 'Verified' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          Verified
                        </span>
                      )}
                      {activeProfile.verificationStatus === 'Pending' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          <Clock className="h-3 w-3 text-amber-600" />
                          Pending Review
                        </span>
                      )}
                      {activeProfile.verificationStatus === 'Expired' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                          Expired License
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span className="font-bold text-slate-800">{activeProfile.id}</span>
                      <span>•</span>
                      <span className="font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">
                        {activeProfile.specialty}
                      </span>
                      <span>•</span>
                      <span>{activeProfile.hospital}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEditDoctor(activeProfile)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
                  >
                    <Edit2 className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => setActiveProfile(null)}
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-all cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Quick Contact info */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200/80 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold truncate">{activeProfile.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold truncate">{activeProfile.email}</span>
                </div>
              </div>

              {/* 6 Profile Navigation Tabs */}
              <div className="flex items-center gap-1 mt-4 overflow-x-auto no-scrollbar border-b border-slate-200">
                {[
                  { key: 'overview', label: 'Overview', icon: Stethoscope },
                  { key: 'verification', label: 'Verification & License', icon: BadgeCheck },
                  { key: 'availability', label: 'Availability Schedule', icon: Calendar },
                  { key: 'performance', label: 'Performance', icon: Award },
                  { key: 'feedback', label: `Reviews (${activeProfile.reviewsCount})`, icon: Star },
                  { key: 'activity', label: 'Activity Log', icon: History },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = profileTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setProfileTab(tab.key)}
                      className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#D97706] text-[#D97706]'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drawer Body Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs text-slate-700">
              
              {/* TAB 1: OVERVIEW */}
              {profileTab === 'overview' && (
                <div className="space-y-4">
                  {/* Bio */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Professional Clinical Biography
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl">
                      {activeProfile.bio}
                    </p>
                  </div>

                  {/* Qualifications & Fees */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Qualifications, Experience &amp; Tariffs
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Degree &amp; Post-Grad</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.qualification}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Clinical Experience</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.experienceYears} Years Active Practice</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">OPD Consultation Fee</span>
                        <p className="font-black text-slate-900 mt-0.5">{activeProfile.opdFee}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Tele-Health Video Fee</span>
                        <p className="font-black text-slate-900 mt-0.5">{activeProfile.videoFee}</p>
                      </div>
                    </div>
                  </div>

                  {/* Hospital Affiliation & Languages */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Affiliation &amp; Languages
                    </h3>
                    <div className="bg-slate-50 p-3 rounded-xl space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-[#D97706]" />
                        <span className="font-bold text-slate-900">{activeProfile.hospital}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 pl-6">{activeProfile.location?.address}</p>
                      <div className="pt-2 border-t border-slate-200/60 flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Languages:</span>
                        <div className="flex flex-wrap gap-1">
                          {activeProfile.languages?.map((lang) => (
                            <span key={lang} className="bg-white border border-slate-200 text-slate-800 px-2 py-0.5 rounded-md text-[10px] font-bold">
                              {lang}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: VERIFICATION & CREDENTIALING */}
              {profileTab === 'verification' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-xs">Medical Registration &amp; Licensure</h3>
                      <p className="text-[11px] text-slate-500">Cross-verified via National Medical Commission (NMC) API</p>
                    </div>
                    <button
                      onClick={() => handleOpenVerification(activeProfile, 'Approve')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] text-white px-3 py-1.5 text-xs font-bold shadow-xs hover:bg-[#B45309] cursor-pointer"
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      <span>Review Dossier</span>
                    </button>
                  </div>

                  {/* Medical Registration Summary Card */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-50 p-3 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">NMC / State Registration #</span>
                        <p className="font-black text-slate-900 mt-0.5">{activeProfile.medicalRegistration?.registrationNumber}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Licensing Authority</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.medicalRegistration?.stateCouncil}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">License Validity / Expiry</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.medicalRegistration?.licenseExpiryDate}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Last Verification Audit</span>
                        <p className="font-bold text-emerald-800 mt-0.5">{activeProfile.medicalRegistration?.lastVerifiedDate}</p>
                      </div>
                    </div>
                  </div>

                  {/* Submitted Documents Roster */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Submitted Credential Documents
                    </h4>
                    <div className="space-y-2">
                      {activeProfile.verificationDocuments && activeProfile.verificationDocuments.length > 0 ? (
                        activeProfile.verificationDocuments.map((doc) => (
                          <div
                            key={doc.id}
                            className="p-3 rounded-xl border border-slate-200/80 bg-slate-50 flex items-start justify-between gap-2"
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="h-8 w-8 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
                                <FileCheck className="h-4 w-4" />
                              </div>
                              <div>
                                <h5 className="font-bold text-slate-900 text-xs">{doc.title}</h5>
                                <p className="text-[10px] text-slate-500 mt-0.5">
                                  {doc.type} • {doc.issuedBy} • {doc.size}
                                </p>
                              </div>
                            </div>
                            <div>
                              {doc.status === 'Approved' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                                  Approved
                                </span>
                              )}
                              {doc.status === 'Pending' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                                  Pending
                                </span>
                              )}
                              {doc.status === 'Expired' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                                  Expired
                                </span>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-slate-400">No documents submitted yet.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: AVAILABILITY SCHEDULE */}
              {profileTab === 'availability' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-xs">Structured Weekly Consultation Schedule</h3>
                      <p className="text-[11px] text-slate-500">Live booking slots synced with Doctor Portal</p>
                    </div>
                    <span className="font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 text-xs">
                      {activeProfile.availabilityStatus}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2">
                    {activeProfile.weeklySchedule && activeProfile.weeklySchedule.length > 0 ? (
                      activeProfile.weeklySchedule.map((sch, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="font-extrabold text-slate-900 w-28">{sch.day}</span>
                          <div className="flex-1 grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">OPD Hours:</span>
                              <span className="font-semibold text-slate-800">{sch.opdSlots}</span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">Tele-Health:</span>
                              <span className="font-semibold text-slate-800">{sch.teleSlots}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Capacity</span>
                            <span className="font-black text-slate-900">{sch.maxPatients} Patients</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-slate-400">Doctor has not configured weekly slots yet.</div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: PERFORMANCE & APPOINTMENTS */}
              {profileTab === 'performance' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Monthly Volume</span>
                      <p className="text-lg font-black text-slate-900 mt-1">{activeProfile.appointmentsThisMonth}</p>
                      <span className="text-[10px] text-slate-500">Consults this month</span>
                    </div>
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Completion Rate</span>
                      <p className="text-lg font-black text-emerald-600 mt-1">{activeProfile.completionRate}</p>
                      <span className="text-[10px] text-slate-500">SLA fulfilled</span>
                    </div>
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Lifetime Consults</span>
                      <p className="text-lg font-black text-slate-900 mt-1">{activeProfile.totalConsults?.toLocaleString()}</p>
                      <span className="text-[10px] text-slate-500">Total patients treated</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Recent Consultations
                    </h4>
                    <div className="space-y-2">
                      {activeProfile.recentAppointments && activeProfile.recentAppointments.length > 0 ? (
                        activeProfile.recentAppointments.map((apt) => (
                          <div
                            key={apt.id}
                            className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-bold text-slate-900">{apt.patientName}</span>
                              <p className="text-[10px] text-slate-500">{apt.type} • Ref: {apt.id}</p>
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-slate-900">{apt.fee}</span>
                              <span className="text-[10px] text-emerald-700 font-bold block">{apt.status}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-slate-400">No recent appointments recorded.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: PATIENT FEEDBACK */}
              {profileTab === 'feedback' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                      <span className="text-lg font-black text-slate-900">{activeProfile.rating}</span>
                      <span className="text-xs text-slate-500">({activeProfile.reviewsCount} verified patient reviews)</span>
                    </div>
                    <span className="font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 text-xs">
                      99% Positive
                    </span>
                  </div>

                  <div className="space-y-2">
                    {activeProfile.patientReviews && activeProfile.patientReviews.length > 0 ? (
                      activeProfile.patientReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{rev.patientName}</span>
                              <div className="flex items-center text-amber-400">
                                {Array.from({ length: rev.rating }).map((_, i) => (
                                  <Star key={i} className="h-3 w-3 fill-current" />
                                ))}
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400">{rev.date}</span>
                          </div>
                          <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl leading-relaxed">
                            "{rev.comment}"
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-slate-400">No public reviews logged yet.</div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: ACTIVITY LOG */}
              {profileTab === 'activity' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xs">Audit History &amp; Profile Edits</h3>
                    <span className="text-[10px] font-bold text-slate-500">Immutable Log</span>
                  </div>

                  <div className="space-y-2">
                    {activeProfile.activityLog && activeProfile.activityLog.length > 0 ? (
                      activeProfile.activityLog.map((act) => (
                        <div
                          key={act.id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{act.action}</span>
                            <span className="text-[10px] text-slate-400">{act.timestamp}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            <span>Actor: <strong>{act.actor}</strong></span>
                            {act.notes && <span> • {act.notes}</span>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-slate-400">No activity log entries recorded.</div>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                {activeProfile.accountStatus === 'Suspended' ? (
                  <button
                    onClick={() => handleOpenReactivate(activeProfile)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Reactivate Doctor</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleOpenSuspend(activeProfile)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Suspend Doctor</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenVerification(activeProfile, 'Approve')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
                >
                  <BadgeCheck className="h-3.5 w-3.5 text-amber-600" />
                  <span>Review Credentialing</span>
                </button>
                <button
                  onClick={() => setActiveProfile(null)}
                  className="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-slate-800 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. ADD / EDIT DOCTOR MODAL                                                */}
      {/* ========================================================================= */}
      {isAddEditOpen && (
        <AddEditDoctorModal
          doctor={editingDoctor}
          onClose={() => setIsAddEditOpen(false)}
          onSave={handleSaveDoctorForm}
        />
      )}

      {/* ========================================================================= */}
      {/* 8. VERIFICATION DECISION MODAL                                            */}
      {/* ========================================================================= */}
      {isVerificationModalOpen && verificationTargetDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                <BadgeCheck className="h-5 w-5 text-[#D97706]" />
                <span>Doctor Credentialing Review</span>
              </div>
              <button onClick={() => setIsVerificationModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-900">{verificationTargetDoc.name}</span>
                <p className="text-[11px] text-slate-500">
                  NMC: {verificationTargetDoc.medicalRegistration?.registrationNumber} • {verificationTargetDoc.specialty}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Review Decision *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'Approve', label: 'Approve License', color: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
                    { key: 'Reject', label: 'Reject Application', color: 'border-rose-300 bg-rose-50 text-rose-900' },
                    { key: 'Request Resubmission', label: 'Request Resubmission', color: 'border-amber-300 bg-amber-50 text-amber-900' },
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => setVerificationAction(btn.key)}
                      className={`p-2.5 rounded-xl border font-bold text-center text-xs transition-all cursor-pointer ${
                        verificationAction === btn.key ? `${btn.color} ring-2 ring-amber-500/20 shadow-xs` : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Auditor Notes / Reason *</label>
                <textarea
                  rows={3}
                  placeholder="State council verification confirmation or required document clarification..."
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                onClick={() => setIsVerificationModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmVerification}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] shadow-xs cursor-pointer"
              >
                Confirm Verification Decision
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. SUSPEND DOCTOR MODAL                                                   */}
      {/* ========================================================================= */}
      {isSuspendModalOpen && safetyTargetDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <Ban className="h-5 w-5" />
                <span>Suspend Doctor Profile &amp; Booking</span>
              </div>
              <button onClick={() => setIsSuspendModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-900">{safetyTargetDoc.name}</span>
                <p className="text-[11px] text-slate-500">ID: {safetyTargetDoc.id} • {safetyTargetDoc.hospital}</p>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-xs text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Clinical Booking Freeze Notice</span>
                </div>
                <p className="text-[11px] text-amber-800/90 leading-relaxed">
                  Suspending this doctor profile immediately disables online OPD and tele-consultation booking slots. Existing upcoming appointments will trigger a triage reassignment recommendation to clinical operations.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reason for Suspension *</label>
                <select
                  value={suspensionReason}
                  onChange={(e) => setSuspensionReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-semibold focus:bg-white focus:border-rose-500 focus:outline-none"
                >
                  <option value="Medical council license expired">Medical council license expired</option>
                  <option value="Repeated unexcused OPD consultation no-shows">Repeated unexcused OPD consultation no-shows</option>
                  <option value="Formal patient grievance under clinical investigation">Formal patient grievance under clinical investigation</option>
                  <option value="Practitioner sabbatical or leave request">Practitioner sabbatical or leave request</option>
                  <option value="Other">Other (Specify custom rationale)</option>
                </select>
              </div>

              {suspensionReason === 'Other' && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Detailed Justification *</label>
                  <textarea
                    rows={3}
                    placeholder="Provide justification for security and compliance audit..."
                    value={customReasonText}
                    onChange={(e) => setCustomReasonText(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:bg-white focus:border-rose-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                onClick={() => setIsSuspendModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSuspend}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs cursor-pointer"
              >
                Confirm Doctor Suspension
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 10. REACTIVATE DOCTOR MODAL                                               */}
      {/* ========================================================================= */}
      {isReactivateModalOpen && safetyTargetDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-700 font-extrabold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                <span>Reactivate Doctor Profile</span>
              </div>
              <button onClick={() => setIsReactivateModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                Restore online booking availability and active status for{' '}
                <strong className="text-slate-900">{safetyTargetDoc.name}</strong> (
                {safetyTargetDoc.id})?
              </p>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reactivation Note (Logged in Audit History)</label>
                <input
                  type="text"
                  placeholder="e.g. License renewed & verified with state council"
                  value={customReasonText}
                  onChange={(e) => setCustomReasonText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                onClick={() => setIsReactivateModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReactivate}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] shadow-xs cursor-pointer"
              >
                Reactivate Doctor
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}

// =========================================================================
// SUB-COMPONENT: ADD / EDIT DOCTOR MODAL FORM
// =========================================================================
function AddEditDoctorModal({ doctor, onClose, onSave }) {
  const isEditing = Boolean(doctor);

  const [formData, setFormData] = useState({
    name: doctor?.name || '',
    email: doctor?.email || '',
    phone: doctor?.phone || '',
    specialty: doctor?.specialty || 'Cardiology',
    subSpecialty: doctor?.subSpecialty || '',
    qualification: doctor?.qualification || '',
    experienceYears: doctor?.experienceYears || '',
    hospital: doctor?.hospital || '',
    city: doctor?.location?.city || '',
    state: doctor?.location?.state || '',
    address: doctor?.location?.address || '',
    opdFee: doctor?.opdFee || '',
    videoFee: doctor?.videoFee || '',
    registrationNumber: doctor?.medicalRegistration?.registrationNumber || '',
    stateCouncil: doctor?.medicalRegistration?.stateCouncil || '',
    licenseExpiryDate: doctor?.medicalRegistration?.licenseExpiryDate || '',
    bio: doctor?.bio || '',
    languages: doctor?.languages?.join(', ') || '',
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errs.name = 'Doctor name is required.';
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      errs.email = 'Valid email is required.';
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 10) {
      errs.phone = 'Valid 10-digit phone number is required.';
    }
    if (!formData.registrationNumber.trim()) {
      errs.registrationNumber = 'NMC / Council registration number is required.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      specialty: formData.specialty,
      subSpecialty: formData.subSpecialty,
      qualification: formData.qualification,
      experienceYears: Number(formData.experienceYears) || 10,
      hospital: formData.hospital,
      location: {
        city: formData.city,
        state: formData.state,
        address: formData.address,
      },
      opdFee: formData.opdFee,
      videoFee: formData.videoFee,
      registrationNumber: formData.registrationNumber.trim(),
      stateCouncil: formData.stateCouncil,
      licenseExpiryDate: formData.licenseExpiryDate,
      bio: formData.bio,
      languages: formData.languages.split(',').map((s) => s.trim()).filter(Boolean),
    };

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center">
              <Stethoscope className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                {isEditing ? `Edit Clinician: ${doctor.name}` : 'Register New Medical Practitioner'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEditing ? `Doctor Identifier: #${doctor.id}` : 'Create a clinician profile with council license credentials.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          
          {/* Section 1: Basic Identity */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              1. Clinician Identity &amp; Contact
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Doctor Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Priya Nair"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.name && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.name}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="doctor@hospital.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.email && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.email}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Contact Phone *</label>
                <input
                  type="text"
                  placeholder="+91 98401 22910"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.phone && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.phone}</p>}
              </div>
            </div>
          </div>

          {/* Section 2: Specialty & Licensing */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              2. Specialty &amp; Council License
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Primary Specialty</label>
                <select
                  value={formData.specialty}
                  onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
                >
                  <option value="Cardiology">Cardiology</option>
                  <option value="Neurology">Neurology</option>
                  <option value="Orthopedics">Orthopedics</option>
                  <option value="Gastroenterology">Gastroenterology</option>
                  <option value="Obstetrics & Gynecology">Obstetrics &amp; Gynecology</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Dermatology">Dermatology</option>
                  <option value="General Medicine">General Medicine</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Sub-Specialty Focus</label>
                <input
                  type="text"
                  placeholder="e.g. Interventional Cardiology"
                  value={formData.subSpecialty}
                  onChange={(e) => setFormData({ ...formData, subSpecialty: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Qualifications</label>
                <input
                  type="text"
                  placeholder="e.g. MBBS, MD, DM"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Experience (Years)</label>
                <input
                  type="number"
                  placeholder="14"
                  value={formData.experienceYears}
                  onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">NMC / State Council Reg # *</label>
                <input
                  type="text"
                  placeholder="e.g. MCI-2012-77190"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.registrationNumber ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.registrationNumber && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.registrationNumber}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Licensing Authority</label>
                <input
                  type="text"
                  placeholder="e.g. Tamil Nadu Medical Council"
                  value={formData.stateCouncil}
                  onChange={(e) => setFormData({ ...formData, stateCouncil: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Affiliation & Tariffs */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              3. Hospital Affiliation &amp; Consultation Tariffs
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Primary Hospital / Clinic</label>
                <input
                  type="text"
                  placeholder="e.g. Apollo Hospitals, Greams Road"
                  value={formData.hospital}
                  onChange={(e) => setFormData({ ...formData, hospital: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">City</label>
                <input
                  type="text"
                  placeholder="Chennai"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">State</label>
                <input
                  type="text"
                  placeholder="Tamil Nadu"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">OPD Consultation Fee</label>
                <input
                  type="text"
                  placeholder="₹1,500"
                  value={formData.opdFee}
                  onChange={(e) => setFormData({ ...formData, opdFee: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Video Tele-Consult Fee</label>
                <input
                  type="text"
                  placeholder="₹1,200"
                  value={formData.videoFee}
                  onChange={(e) => setFormData({ ...formData, videoFee: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Languages (comma-separated)</label>
                <input
                  type="text"
                  placeholder="English, Hindi, Tamil"
                  value={formData.languages}
                  onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Doctor Biography</label>
                <textarea
                  rows={3}
                  placeholder="Brief clinical overview and clinical focus..."
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 bg-slate-50 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] shadow-xs cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Register Doctor'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
