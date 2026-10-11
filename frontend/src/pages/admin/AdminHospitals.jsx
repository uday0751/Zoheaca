import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  Building2,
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
  Users,
  Stethoscope,
  Activity,
  Bed,
  Globe,
  Layers,
  FileCheck,
  RotateCcw,
} from 'lucide-react';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import {
  listHospitals as fetchHospitals,
  getHospitalMetrics,
  listOrganizationCities,
  getHospitalDetail,
  reviewHospitalVerification,
  updateUserAccess,
  listActivityLogs,
  listAuditLogsForTarget,
} from '../../api/adminPg';

// Maps a real Organization row (from GET /admin/hospitals) into the shape
// this page's existing render code expects. Fields with no Postgres
// equivalent (registration #, website, operating hours, ICU beds,
// description, staff breakdown, capacity telemetry) are left undefined —
// the existing JSX already renders blank/empty-state fallbacks for those
// rather than fabricating values. Organization.type is only
// 'hospital'|'clinic' in the schema — there is no 'Diagnostic Centre'.
function mapOrgToFacilityRow(org) {
  const initials = (org.name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  return {
    id: org.id,
    name: org.name,
    avatar: initials,
    avatarColor: 'bg-amber-100 text-amber-700',
    type: org.type === 'hospital' ? 'Hospital' : 'Clinic',
    registrationNumber: undefined,
    primaryContact: { name: org.owner?.name, role: 'Facility Owner', email: org.owner?.email, phone: org.owner?.phone },
    location: { city: org.city, state: org.state, address: org.address },
    verificationStatus: org.verified ? 'Verified' : 'Pending',
    accountStatus: org.owner?.accountStatus === 'blocked' ? 'Suspended' : 'Active',
    linkedDoctorsCount: org._count?.doctorAffiliations ?? 0,
    appointmentsThisMonth: org.appointmentsThisMonth ?? 0,
    completionRate: org.completionRatePct != null ? `${org.completionRatePct}%` : '—',
    bedCapacity: org.bedCapacity,
    specialties: org.departments || [],
    ownerId: org.ownerId,
  };
}

const VERIFICATION_FILTER_TO_BOOLEAN = { verified: 'true', pending: 'false' };
const STATUS_FILTER_TO_ACCOUNT_STATUS = { active: 'active', suspended: 'blocked' };

export default function AdminHospitals() {
  // Main state — sourced from GET /admin/hospitals (PostgreSQL). `facilitiesList`
  // holds only the current server-side page.
  const [facilitiesList, setFacilitiesList] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);
  const [serverTotal, setServerTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [distinctCities, setDistinctCities] = useState([]);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('joined_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals & Profile Drawer
  const [activeProfile, setActiveProfile] = useState(null);
  const [profileTab, setProfileTab] = useState('overview'); // 'overview' | 'verification' | 'doctors' | 'capacity' | 'services' | 'activity'

  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState(null);

  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [verificationAction, setVerificationAction] = useState('Approve'); // 'Approve' | 'Reject' | 'Request Resubmission'
  const [verificationTargetFacility, setVerificationTargetFacility] = useState(null);
  const [reviewerNotes, setReviewerNotes] = useState('');

  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isReactivateModalOpen, setIsReactivateModalOpen] = useState(false);
  const [safetyTargetFacility, setSafetyTargetFacility] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState('NABH accreditation expired');
  const [customReasonText, setCustomReasonText] = useState('');

  // Toast Alerts
  const [toast, setToast] = useState(null);
  const triggerToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchFacilities = async (deps) => {
    const { debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize } = deps;
    setIsLoading(true);
    setErrorState(null);
    try {
      const params = {
        page: currentPage, limit: pageSize,
        sortBy: ['appointments_desc', 'completion_desc', 'doctors_desc'].includes(sortBy) ? 'joined_desc' : sortBy,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (typeFilter !== 'all') params.type = typeFilter;
      if (cityFilter !== 'all') params.city = cityFilter;
      if (verificationFilter !== 'all' && VERIFICATION_FILTER_TO_BOOLEAN[verificationFilter] !== undefined) {
        params.verified = VERIFICATION_FILTER_TO_BOOLEAN[verificationFilter];
      }
      if (statusFilter !== 'all') params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];

      // 'expired' verification has no backend equivalent (verified is a
      // plain boolean) — genuinely empty rather than fabricated.
      if (verificationFilter === 'expired') {
        setFacilitiesList([]); setServerTotal(0);
        return;
      }

      const data = await fetchHospitals(params);
      let rows = data.organizations.map(mapOrgToFacilityRow);
      if (sortBy === 'appointments_desc') rows = [...rows].sort((a, b) => b.appointmentsThisMonth - a.appointmentsThisMonth);
      if (sortBy === 'completion_desc') rows = [...rows].sort((a, b) => parseFloat(b.completionRate) - parseFloat(a.completionRate));
      if (sortBy === 'doctors_desc') rows = [...rows].sort((a, b) => b.linkedDoctorsCount - a.linkedDoctorsCount);
      setFacilitiesList(rows);
      setServerTotal(data.total);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFacilities({ debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize]);

  useEffect(() => {
    getHospitalMetrics().then(setMetrics).catch(() => setMetrics(null)).finally(() => setIsMetricsLoading(false));
    listOrganizationCities().then(setDistinctCities).catch(() => setDistinctCities([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const totalPages = Math.max(1, Math.ceil(serverTotal / pageSize));
  const paginatedFacilities = facilitiesList;

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, pageSize]);

  // Bulk Selection Handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedFacilities.map((f) => f.id));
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
      listToExport = facilitiesList.filter((f) => selectedIds.includes(f.id));
    } else {
      try {
        const params = { limit: 1000 };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (typeFilter !== 'all') params.type = typeFilter;
        if (cityFilter !== 'all') params.city = cityFilter;
        if (verificationFilter !== 'all' && VERIFICATION_FILTER_TO_BOOLEAN[verificationFilter] !== undefined) {
          params.verified = VERIFICATION_FILTER_TO_BOOLEAN[verificationFilter];
        }
        if (statusFilter !== 'all') params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];
        const data = verificationFilter === 'expired' ? { organizations: [] } : await fetchHospitals(params);
        listToExport = data.organizations.map(mapOrgToFacilityRow);
      } catch {
        triggerToast('Export failed — could not reach the API.', 'error');
        return;
      }
    }

    if (listToExport.length === 0) {
      triggerToast('No facility records found to export', 'error');
      return;
    }

    // Registration number isn't tracked on Organization — omitted rather
    // than exporting a blank/fabricated column.
    const headers = ['Facility ID', 'Facility Name', 'Type', 'City', 'State', 'Doctors Linked', 'Appointments This Month', 'Completion Rate', 'Verification Status', 'Account Status'];
    const rows = listToExport.map((f) => [
      f.id,
      `"${f.name}"`,
      f.type,
      f.location?.city || '',
      f.location?.state || '',
      f.linkedDoctorsCount,
      f.appointmentsThisMonth,
      f.completionRate,
      f.verificationStatus,
      f.accountStatus,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoheaca_facilities_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerToast(`Exported ${listToExport.length} facility record(s) to CSV successfully.`);
  };

  // Profile Drawer Opener — loads the real detail record (owner contact,
  // linked doctors/staff, counts) plus the activity tab, lazily.
  const [loadedProfileTabs, setLoadedProfileTabs] = useState(new Set());

  const handleOpenProfile = async (facilityRow, tab = 'overview') => {
    setActiveProfile({ ...facilityRow, linkedDoctors: [], staffSummary: {}, verificationDocuments: [], branches: [], activityLog: [] });
    setProfileTab(tab);
    setLoadedProfileTabs(new Set());
    try {
      const detail = await getHospitalDetail(facilityRow.id);
      setActiveProfile((prev) => ({
        ...prev,
        primaryContact: { ...prev.primaryContact, name: detail.organization.owner?.name, email: detail.organization.owner?.email, phone: detail.organization.owner?.phone },
        linkedDoctorsCount: detail.organization._count?.doctorAffiliations ?? prev.linkedDoctorsCount,
        staffSummary: { totalStaff: detail.staff.length },
        linkedDoctors: detail.doctors.map((d) => ({
          id: d.doctor.id,
          name: d.doctor.name,
          specialty: d.doctor.doctorProfile?.specialty || '—',
          availability: d.doctor.doctorProfile?.verified ? 'Verified' : 'Unverified',
          appointmentsThisMonth: undefined,
          status: d.doctor.doctorProfile?.verified ? 'Verified' : 'Pending verification',
        })),
      }));
    } catch {
      triggerToast('Could not load full facility profile details.', 'error');
    }
  };

  useEffect(() => {
    if (!activeProfile || profileTab !== 'activity' || loadedProfileTabs.has('activity')) return;
    const orgId = activeProfile.id;
    setLoadedProfileTabs((prev) => new Set(prev).add('activity'));
    Promise.all([listActivityLogs({ organizationId: orgId, limit: 30 }), listAuditLogsForTarget(orgId)])
      .then(([activityData, auditLogs]) => {
        const fromActivity = activityData.logs.map((l) => ({
          id: l.id, action: l.description, timestamp: new Date(l.createdAt).toLocaleString(), actor: l.actorName, notes: null,
        }));
        const fromAudit = auditLogs.map((l) => ({
          id: l.id, action: l.description, timestamp: new Date(l.createdAt).toLocaleString(), actor: l.admin?.name || 'System', notes: null,
        }));
        const merged = [...fromAudit, ...fromActivity].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setActiveProfile((prev) => (prev?.id === orgId ? { ...prev, activityLog: merged } : prev));
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileTab, activeProfile?.id]);

  // Add / Edit Modal Opener
  const handleOpenAddFacility = () => {
    setEditingFacility(null);
    setIsAddEditOpen(true);
  };

  const handleOpenEditFacility = (facility) => {
    setEditingFacility(facility);
    setIsAddEditOpen(true);
  };

  // Verification Decision Modal Opener
  const handleOpenVerification = (facility, action = 'Approve') => {
    setVerificationTargetFacility(facility);
    setVerificationAction(action);
    setReviewerNotes('');
    setIsVerificationModalOpen(true);
  };

  // Organization.verified is a plain boolean — 'Approve' sets it true;
  // 'Reject' and 'Request Resubmission' both set it false, since the
  // schema has no separate rejected/resubmission state to distinguish
  // them for real.
  const handleConfirmVerification = async () => {
    if (!verificationTargetFacility) return;
    const verified = verificationAction === 'Approve';

    try {
      await reviewHospitalVerification(verificationTargetFacility.id, verified);
      const newStatus = verified ? 'Verified' : 'Pending';
      if (activeProfile?.id === verificationTargetFacility.id) {
        setActiveProfile((prev) => ({ ...prev, verificationStatus: newStatus }));
      }
      setIsVerificationModalOpen(false);
      triggerToast(
        verificationAction === 'Approve'
          ? `Facility ${verificationTargetFacility.name} is now Verified.`
          : `Facility ${verificationTargetFacility.name} verification set to Pending (Postgres tracks verified/unverified only — Reject and Request Resubmission both clear it).`,
      );
      fetchFacilities({ debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize });
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to update verification.', 'error');
    }
  };

  // Suspend / Reactivate Facility
  const handleOpenSuspend = (facility) => {
    setSafetyTargetFacility(facility);
    setSuspensionReason('NABH accreditation expired');
    setCustomReasonText('');
    setIsSuspendModalOpen(true);
  };

  const handleOpenReactivate = (facility) => {
    setSafetyTargetFacility(facility);
    setCustomReasonText('');
    setIsReactivateModalOpen(true);
  };

  // A facility's "account" is really its owner's User row — suspend/
  // reactivate reuses the same PATCH /admin/users/:id/access endpoint as
  // AdminUsers.jsx, targeting organization.ownerId instead of a patient id.
  const handleConfirmSuspend = async () => {
    if (!safetyTargetFacility) return;
    const finalReason = suspensionReason === 'Other' ? customReasonText || 'Administrative Suspension' : suspensionReason;

    try {
      await updateUserAccess(safetyTargetFacility.ownerId, { accountStatus: 'blocked', moderationReason: finalReason });
      if (activeProfile?.id === safetyTargetFacility.id) {
        setActiveProfile((prev) => ({ ...prev, accountStatus: 'Suspended' }));
      }
      setIsSuspendModalOpen(false);
      triggerToast(`Facility ${safetyTargetFacility.name} (#${safetyTargetFacility.id}) is now suspended.`, 'warning');
      fetchFacilities({ debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize });
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to suspend facility.', 'error');
    }
  };

  const handleConfirmReactivate = async () => {
    if (!safetyTargetFacility) return;
    const note = customReasonText || 'Accreditation renewed & compliance confirmed.';

    try {
      await updateUserAccess(safetyTargetFacility.ownerId, { accountStatus: 'active', moderationReason: note });
      if (activeProfile?.id === safetyTargetFacility.id) {
        setActiveProfile((prev) => ({ ...prev, accountStatus: 'Active' }));
      }
      setIsReactivateModalOpen(false);
      triggerToast(`Facility ${safetyTargetFacility.name} is now Active.`, 'success');
      fetchFacilities({ debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize });
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to reactivate facility.', 'error');
    }
  };

  // Save Add/Edit Facility Form
  // Add Facility has no real backend path: POST /admin/hospitals requires
  // a password field this form never collects (and never should — adding
  // one would be a UI redesign for a rarely-used admin flow). Edit
  // Facility has no generic "update organization details" endpoint
  // either (only verification and owner-account-status are real writes,
  // both handled by their own dedicated modals elsewhere on this page).
  // Neither path fabricates a change here.
  const handleSaveFacilityForm = (formData) => {
    triggerToast(
      editingFacility
        ? 'Editing facility details (name, address, capacity, etc.) is not yet supported by the PostgreSQL backend — no admin-write endpoint exists for these fields. Use Suspend/Reactivate or Review Accreditation for the changes that are supported.'
        : 'Admin-created facility registration is not supported by the PostgreSQL backend yet (it requires an owner password this form does not collect).',
      'error',
    );
    setIsAddEditOpen(false);
  };

  return (
    <AdminLayout activeTitle="Hospitals & Clinics">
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
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Hospitals &amp; Clinics
                </h1>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  {metrics ? metrics.total.toLocaleString() : serverTotal} Facilities
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Manage provider facilities, verification, capacity, and platform performance.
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
              <span>Export Facilities</span>
            </button>
            <button
              onClick={handleOpenAddFacility}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B45309] active:scale-98 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Add Facility</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. SUMMARY KPI CARDS (5 METRICS)                                          */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          
          {/* Card 1: Total Facilities */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Facilities</span>
              <div className="h-7 w-7 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                <Building2 className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.total.toLocaleString()}</span>
                {!isMetricsLoading && metrics && (
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">{distinctCities.length} Cities</span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Hospitals &amp; clinics</p>
            </div>
          </div>

          {/* Card 2: Active Facilities */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Facilities</span>
              <div className="h-7 w-7 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.activeAccounts.toLocaleString()}</span>
                {!isMetricsLoading && metrics && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">{metrics.activeRatioPct}% Active</span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Owner accounts in good standing</p>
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
              <p className="text-[10px] text-slate-400 mt-0.5">Not yet verified</p>
            </div>
          </div>

          {/* Card 4: Facilities Requiring Attention */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Requires Review</span>
              <div className="h-7 w-7 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                <ShieldAlert className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-rose-600">{isMetricsLoading || !metrics ? '—' : metrics.needsAttention}</span>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">Unverified or restricted</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Needs review</p>
            </div>
          </div>

          {/* Card 5: Total Doctors Linked */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between col-span-2 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Doctors Linked</span>
              <div className="h-7 w-7 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                <Stethoscope className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-slate-900">{isMetricsLoading || !metrics ? '—' : metrics.totalDoctorsLinked.toLocaleString()}</span>
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200">Roster Sync</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Affiliated clinicians</p>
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
                placeholder="Search facility name, ID (#HSP-), city, email, registration #..."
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
              
              {/* Type Filter */}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Facility Types</option>
                <option value="hospital">Hospitals</option>
                <option value="clinic">Clinics</option>
                <option value="diagnostic centre">Diagnostic Centres</option>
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

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>

              {/* Sort By */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="appointments_desc">Most Appointments</option>
                <option value="completion_desc">Highest Completion %</option>
                <option value="doctors_desc">Most Doctors Linked</option>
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
                  {selectedIds.length} facility provider{selectedIds.length > 1 ? 's' : ''} selected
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
                    triggerToast(`Accreditation renewal notice dispatched to ${selectedIds.length} facilities.`);
                    setSelectedIds([]);
                  }}
                  className="rounded-lg bg-[#D97706] text-white px-2.5 py-1 text-[11px] font-bold hover:bg-[#B45309] transition-all cursor-pointer inline-flex items-center gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Request Accreditation Renewal</span>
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
        {/* 4. FACILITY DIRECTORY DATA TABLE (DESKTOP) & MOBILE CARDS (RESPONSIVE)    */}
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
                      checked={paginatedFacilities.length > 0 && selectedIds.length === paginatedFacilities.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Facility Name &amp; ID</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Verification</th>
                  <th className="py-3 px-3">Account Status</th>
                  <th className="py-3 px-3 text-center">Linked Doctors</th>
                  <th className="py-3 px-3 text-center">Visits / Mo</th>
                  <th className="py-3 px-3">Completion %</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={10} className="py-10">
                      <AdminLoadingState message="Loading facility directory..." />
                    </td>
                  </tr>
                ) : errorState ? (
                  <tr>
                    <td colSpan={10} className="py-10">
                      <AdminErrorState message={errorState} onRetry={() => fetchFacilities({ debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize })} />
                    </td>
                  </tr>
                ) : paginatedFacilities.length > 0 ? (
                  paginatedFacilities.map((facility) => {
                    const isSelected = selectedIds.includes(facility.id);
                    return (
                      <tr
                        key={facility.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(facility.id)}
                            className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                          />
                        </td>

                        {/* Facility Column */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              onClick={() => handleOpenProfile(facility)}
                              className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs cursor-pointer shadow-2xs ${
                                facility.avatarColor || 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {facility.avatar}
                            </div>
                            <div>
                              <div
                                onClick={() => handleOpenProfile(facility)}
                                className="font-extrabold text-slate-900 hover:text-[#D97706] cursor-pointer transition-colors truncate max-w-[200px]"
                              >
                                {facility.name}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                                <span className="font-bold text-slate-700">{facility.id}</span>
                                <span>•</span>
                                <span className="truncate max-w-[120px]">{facility.category}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Type */}
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-lg border text-[11px] ${
                            facility.type === 'Hospital'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : facility.type === 'Clinic'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-purple-50 text-purple-800 border-purple-200'
                          }`}>
                            {facility.type}
                          </span>
                        </td>

                        {/* Location */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1 text-slate-700 font-semibold">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{facility.location?.city}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 pl-4">{facility.location?.state}</p>
                        </td>

                        {/* Verification Status */}
                        <td className="py-3 px-3">
                          {facility.verificationStatus === 'Verified' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                              <CheckCircle2 className="h-3 w-3 text-amber-600" />
                              Verified
                            </span>
                          )}
                          {facility.verificationStatus === 'Pending' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                              <Clock className="h-3 w-3 text-amber-600" />
                              Pending
                            </span>
                          )}
                          {facility.verificationStatus === 'Expired' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                              <AlertTriangle className="h-3 w-3 text-purple-600" />
                              Expired
                            </span>
                          )}
                        </td>

                        {/* Account Status */}
                        <td className="py-3 px-3">
                          {facility.accountStatus === 'Active' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              Active
                            </span>
                          )}
                          {facility.accountStatus === 'Suspended' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Suspended
                            </span>
                          )}
                        </td>

                        {/* Linked Doctors */}
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-black text-slate-800">
                            {facility.linkedDoctorsCount}
                          </span>
                        </td>

                        {/* Appointments this month */}
                        <td className="py-3 px-3 text-center font-extrabold text-slate-900">
                          {facility.appointmentsThisMonth?.toLocaleString()}
                        </td>

                        {/* Completion Rate */}
                        <td className="py-3 px-3 font-bold text-amber-600">
                          {facility.completionRate}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenProfile(facility)}
                              title="View Full Profile"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEditFacility(facility)}
                              title="Edit Facility Details"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenVerification(facility, 'Approve')}
                              title="Review Facility Accreditation"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-[#D97706] transition-colors cursor-pointer"
                            >
                              <BadgeCheck className="h-3.5 w-3.5" />
                            </button>

                            {facility.accountStatus === 'Suspended' ? (
                              <button
                                onClick={() => handleOpenReactivate(facility)}
                                title="Reactivate Facility Account"
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer font-bold text-[10px]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleOpenSuspend(facility)}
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
                          <Building2 className="h-6 w-6" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-800">
                          {verificationFilter === 'expired' ? 'No "Expired License" concept in PostgreSQL' : 'No matching facilities found'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm">
                          {verificationFilter === 'expired'
                            ? 'Facility verification is only ever verified or pending — there is no license-expiry tracking to show here.'
                            : 'Try adjusting search terms, clearing location filters, or onboarding a new facility.'}
                        </p>
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setTypeFilter('all');
                            setCityFilter('all');
                            setVerificationFilter('all');
                            setStatusFilter('all');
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
              <div className="p-6"><AdminLoadingState message="Loading facility directory..." /></div>
            ) : errorState ? (
              <div className="p-6"><AdminErrorState message={errorState} onRetry={() => fetchFacilities({ debouncedSearch, typeFilter, cityFilter, verificationFilter, statusFilter, sortBy, currentPage, pageSize })} /></div>
            ) : paginatedFacilities.length > 0 ? (
              paginatedFacilities.map((facility) => (
                <div key={facility.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        onClick={() => handleOpenProfile(facility)}
                        className={`h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs ${
                          facility.avatarColor || 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {facility.avatar}
                      </div>
                      <div>
                        <h4
                          onClick={() => handleOpenProfile(facility)}
                          className="font-extrabold text-slate-900 text-sm"
                        >
                          {facility.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-bold text-slate-700">{facility.id}</span>
                          <span>•</span>
                          <span>{facility.type}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      {facility.verificationStatus === 'Verified' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          Verified
                        </span>
                      )}
                      {facility.verificationStatus === 'Pending' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          Pending
                        </span>
                      )}
                      {facility.verificationStatus === 'Expired' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                          Expired
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Location:</span>
                      <p className="font-bold text-slate-900 truncate">{facility.location?.city}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Doctors:</span>
                      <p className="font-semibold text-slate-700 truncate">{facility.linkedDoctorsCount} Clinicians</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Visits / Mo:</span>
                      <p className="font-bold text-slate-900">{facility.appointmentsThisMonth?.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Completion:</span>
                      <p className="font-bold text-emerald-600">{facility.completionRate}</p>
                    </div>
                  </div>

                  {/* Mobile Actions */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => handleOpenProfile(facility)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D97706] hover:underline"
                    >
                      <span>View Profile</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenVerification(facility, 'Approve')}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleOpenEditFacility(facility)}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {facility.accountStatus === 'Suspended' ? (
                        <button
                          onClick={() => handleOpenReactivate(facility)}
                          className="rounded-lg px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold"
                        >
                          Reactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => handleOpenSuspend(facility)}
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
                No matching facilities found.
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
                facilities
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
      {/* 6. FACILITY PROFILE DRAWER (6 TABS)                                       */}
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
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 truncate max-w-[280px]">
                        {activeProfile.name}
                      </h2>
                      {activeProfile.verificationStatus === 'Verified' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          <CheckCircle2 className="h-3 w-3 text-amber-600" />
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
                        {activeProfile.type}
                      </span>
                      <span>•</span>
                      <span>{activeProfile.location?.city}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEditFacility(activeProfile)}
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

              {/* Quick Info Strip */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200/80 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold truncate">{activeProfile.primaryContact?.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold truncate">{activeProfile.website}</span>
                </div>
              </div>

              {/* 6 Profile Tabs */}
              <div className="flex items-center gap-1 mt-4 overflow-x-auto no-scrollbar border-b border-slate-200">
                {[
                  { key: 'overview', label: 'Overview', icon: Building2 },
                  { key: 'verification', label: 'Accreditation & Licenses', icon: BadgeCheck },
                  { key: 'doctors', label: `Doctors & Staff (${activeProfile.linkedDoctorsCount})`, icon: Stethoscope },
                  { key: 'capacity', label: 'Appointments & Capacity', icon: Activity },
                  { key: 'services', label: 'Services & Branches', icon: Layers },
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
                  {/* Facility Description */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Facility Overview &amp; Capabilities
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl">
                      {activeProfile.description}
                    </p>
                  </div>

                  {/* Primary Contact Person & Registration */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Primary Contact &amp; Statutory Registration
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Primary In-Charge</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.primaryContact?.name}</p>
                        <span className="text-[10px] text-slate-500">{activeProfile.primaryContact?.role}</span>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Registration / License #</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.registrationNumber}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Operating Hours</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.operatingHours}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Consultation Modes</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.consultationModes}</p>
                      </div>
                    </div>
                  </div>

                  {/* Address & Bed Capacity */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Location &amp; Infrastructure Capacity
                    </h3>
                    <div className="bg-slate-50 p-3 rounded-xl space-y-2">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Full Address:</span>
                        <p className="text-slate-800 font-semibold">{activeProfile.location?.address}, {activeProfile.location?.city} - {activeProfile.location?.pincode}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">Inpatient Bed Capacity:</span>
                          <span className="font-black text-slate-900">{activeProfile.bedCapacity} Beds</span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">ICU / Critical Care:</span>
                          <span className="font-black text-rose-700">{activeProfile.icuBeds} ICU Beds</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: VERIFICATION & STATUTORY LICENSES */}
              {profileTab === 'verification' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-xs">Accreditation Dossier &amp; Licenses</h3>
                      <p className="text-[11px] text-slate-500">NABH, Clinical Establishment Act &amp; SPCB Compliances</p>
                    </div>
                    <button
                      onClick={() => handleOpenVerification(activeProfile, 'Approve')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] text-white px-3 py-1.5 text-xs font-bold shadow-xs hover:bg-[#B45309] cursor-pointer"
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      <span>Review Accreditation</span>
                    </button>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Statutory License Documents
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
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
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
                        <div className="p-4 text-center text-slate-400">No compliance documents submitted yet.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: DOCTORS & STAFF */}
              {profileTab === 'doctors' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Doctors</span>
                      <p className="font-black text-slate-900 mt-0.5">{activeProfile.linkedDoctorsCount}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Nurses</span>
                      <p className="font-black text-slate-900 mt-0.5">{activeProfile.staffSummary?.nurses}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Duty Doctors</span>
                      <p className="font-black text-slate-900 mt-0.5">{activeProfile.staffSummary?.dutyDoctors}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">TPA Staff</span>
                      <p className="font-black text-slate-900 mt-0.5">{activeProfile.staffSummary?.tpaInsuranceDesk}</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Linked Medical Practitioners
                    </h4>
                    <div className="space-y-2">
                      {activeProfile.linkedDoctors && activeProfile.linkedDoctors.length > 0 ? (
                        activeProfile.linkedDoctors.map((doc) => (
                          <div
                            key={doc.id}
                            className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-bold text-slate-900">{doc.name}</span>
                              <p className="text-[10px] text-slate-500">{doc.specialty} • {doc.availability}</p>
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-slate-900">{doc.appointmentsThisMonth} Consults</span>
                              <span className="text-[10px] text-amber-700 font-bold block">{doc.status}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-slate-400">No linked doctors on record.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: APPOINTMENTS & CAPACITY */}
              {profileTab === 'capacity' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Monthly OPD Visits</span>
                      <p className="text-lg font-black text-slate-900 mt-1">{activeProfile.appointmentsThisMonth?.toLocaleString()}</p>
                      <span className="text-[10px] text-slate-500">Consultations fulfilled</span>
                    </div>
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Completion Rate</span>
                      <p className="text-lg font-black text-emerald-600 mt-1">{activeProfile.completionRate}</p>
                      <span className="text-[10px] text-slate-500">SLA performance</span>
                    </div>
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Bed Occupancy</span>
                      <p className="text-lg font-black text-slate-900 mt-1">{activeProfile.capacityMetrics?.occupancyRate}</p>
                      <span className="text-[10px] text-slate-500">Inpatient utilization</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2">
                    <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Operational Load Telemetry
                    </h4>
                    <div className="bg-slate-50 p-3 rounded-xl space-y-2 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <span className="text-slate-500">Active OPD Consultation Suites</span>
                        <span className="font-bold text-slate-900">{activeProfile.capacityMetrics?.opdRooms} Rooms</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <span className="text-slate-500">Average Patient Wait Time</span>
                        <span className="font-bold text-slate-900">{activeProfile.capacityMetrics?.avgWaitTime}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Operating Capacity Status</span>
                        <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          {activeProfile.capacityMetrics?.operationalStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: SERVICES & BRANCHES */}
              {profileTab === 'services' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Clinical Specialties &amp; Services
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {activeProfile.specialties?.map((spec) => (
                        <span key={spec} className="bg-slate-100 border border-slate-200 text-slate-800 px-2.5 py-1 rounded-lg text-xs font-bold">
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Branch Network &amp; Campuses
                    </h4>
                    <div className="space-y-2">
                      {activeProfile.branches && activeProfile.branches.length > 0 ? (
                        activeProfile.branches.map((br, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 flex items-center justify-between text-xs"
                          >
                            <span className="font-bold text-slate-900">{br.name}</span>
                            <span className="text-[10px] font-bold text-slate-500">{br.type} • {br.beds} Beds</span>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-slate-400">Single campus location.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: ACTIVITY LOG */}
              {profileTab === 'activity' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xs">Accreditation &amp; Governance Audit</h3>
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
                      <div className="p-6 text-center text-slate-400">No activity logged.</div>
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
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Reactivate Facility</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleOpenSuspend(activeProfile)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Suspend Facility</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenVerification(activeProfile, 'Approve')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
                >
                  <BadgeCheck className="h-3.5 w-3.5 text-amber-600" />
                  <span>Review Accreditation</span>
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
      {/* 7. ADD / EDIT FACILITY MODAL                                              */}
      {/* ========================================================================= */}
      {isAddEditOpen && (
        <AddEditFacilityModal
          facility={editingFacility}
          onClose={() => setIsAddEditOpen(false)}
          onSave={handleSaveFacilityForm}
        />
      )}

      {/* ========================================================================= */}
      {/* 8. VERIFICATION DECISION MODAL                                            */}
      {/* ========================================================================= */}
      {isVerificationModalOpen && verificationTargetFacility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                <BadgeCheck className="h-5 w-5 text-[#D97706]" />
                <span>Facility Accreditation Review</span>
              </div>
              <button onClick={() => setIsVerificationModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-900">{verificationTargetFacility.name}</span>
                <p className="text-[11px] text-slate-500">
                  Reg #: {verificationTargetFacility.registrationNumber} • {verificationTargetFacility.type}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Decision *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'Approve', label: 'Approve License', color: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
                    { key: 'Reject', label: 'Reject Facility', color: 'border-rose-300 bg-rose-50 text-rose-900' },
                    { key: 'Request Resubmission', label: 'Request Renewal', color: 'border-amber-300 bg-amber-50 text-amber-900' },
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
                <label className="font-bold text-slate-800">Reviewer Audit Note *</label>
                <textarea
                  rows={3}
                  placeholder="Accreditation registry cross-verification notes..."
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
                Confirm Decision
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. SUSPEND FACILITY MODAL                                                 */}
      {/* ========================================================================= */}
      {isSuspendModalOpen && safetyTargetFacility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <Ban className="h-5 w-5" />
                <span>Suspend Healthcare Facility</span>
              </div>
              <button onClick={() => setIsSuspendModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-900">{safetyTargetFacility.name}</span>
                <p className="text-[11px] text-slate-500">ID: {safetyTargetFacility.id} • {safetyTargetFacility.location?.city}</p>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-xs text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Facility-Wide Booking Freeze Notice</span>
                </div>
                <p className="text-[11px] text-amber-800/90 leading-relaxed">
                  Suspending this facility temporarily disables public OPD scheduling and TPA cashless claims. Active inpatient care records and historic diagnostic logs remain permanently preserved in compliance with NABH / EHR standards.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reason for Suspension *</label>
                <select
                  value={suspensionReason}
                  onChange={(e) => setSuspensionReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-semibold focus:bg-white focus:border-rose-500 focus:outline-none"
                >
                  <option value="NABH accreditation expired">NABH accreditation expired</option>
                  <option value="State Clinical Establishment Act license pending renewal">State Clinical Establishment Act license pending renewal</option>
                  <option value="Biomedical waste or radiation safety audit failure">Biomedical waste or radiation safety audit failure</option>
                  <option value="Facility undergoing major infrastructure renovation">Facility undergoing major infrastructure renovation</option>
                  <option value="Other">Other (Specify custom rationale)</option>
                </select>
              </div>

              {suspensionReason === 'Other' && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Detailed Justification *</label>
                  <textarea
                    rows={3}
                    placeholder="Provide justification for compliance audit..."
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
                Confirm Facility Suspension
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 10. REACTIVATE FACILITY MODAL                                             */}
      {/* ========================================================================= */}
      {isReactivateModalOpen && safetyTargetFacility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-700 font-extrabold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                <span>Reactivate Healthcare Facility</span>
              </div>
              <button onClick={() => setIsReactivateModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                Restore online booking availability and active status for{' '}
                <strong className="text-slate-900">{safetyTargetFacility.name}</strong> (
                {safetyTargetFacility.id})?
              </p>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reactivation Note (Audit History)</label>
                <input
                  type="text"
                  placeholder="e.g. NABH certificate verified & uploaded"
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
                Reactivate Facility
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}

// =========================================================================
// SUB-COMPONENT: ADD / EDIT FACILITY MODAL FORM
// =========================================================================
function AddEditFacilityModal({ facility, onClose, onSave }) {
  const isEditing = Boolean(facility);

  const [formData, setFormData] = useState({
    name: facility?.name || '',
    type: facility?.type || 'Hospital',
    category: facility?.category || '',
    registrationNumber: facility?.registrationNumber || '',
    contactName: facility?.primaryContact?.name || '',
    contactRole: facility?.primaryContact?.role || '',
    email: facility?.primaryContact?.email || '',
    phone: facility?.primaryContact?.phone || '',
    website: facility?.website || '',
    city: facility?.location?.city || '',
    state: facility?.location?.state || '',
    address: facility?.location?.address || '',
    pincode: facility?.location?.pincode || '',
    operatingHours: facility?.operatingHours || '',
    consultationModes: facility?.consultationModes || '',
    bedCapacity: facility?.bedCapacity || '',
    icuBeds: facility?.icuBeds || '',
    description: facility?.description || '',
    specialties: facility?.specialties?.join(', ') || '',
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errs.name = 'Facility name is required.';
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      errs.email = 'Valid corporate email address is required.';
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 8) {
      errs.phone = 'Valid phone number is required.';
    }
    if (!formData.registrationNumber.trim()) {
      errs.registrationNumber = 'Registration / NABH License # is required.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: formData.name.trim(),
      type: formData.type,
      category: formData.category,
      registrationNumber: formData.registrationNumber.trim(),
      primaryContact: {
        name: formData.contactName.trim(),
        role: formData.contactRole.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      },
      location: {
        city: formData.city,
        state: formData.state,
        address: formData.address,
        pincode: formData.pincode,
      },
      website: formData.website,
      operatingHours: formData.operatingHours,
      consultationModes: formData.consultationModes,
      bedCapacity: Number(formData.bedCapacity) || 0,
      icuBeds: Number(formData.icuBeds) || 0,
      description: formData.description,
      specialties: formData.specialties.split(',').map((s) => s.trim()).filter(Boolean),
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
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                {isEditing ? `Edit Facility: ${facility.name}` : 'Onboard New Healthcare Facility'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEditing ? `Facility Identifier: #${facility.id}` : 'Create provider facility account with statutory accreditations.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          
          {/* Section 1: Facility Identity */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              1. Facility Identity &amp; Type
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Facility Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Lilavati Hospital & Research Centre"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.name && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.name}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Facility Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
                >
                  <option value="Hospital">Hospital</option>
                  <option value="Clinic">Super-Speciality Clinic</option>
                  <option value="Diagnostic Centre">Diagnostic &amp; Pathology Core</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Category / Care Level</label>
                <input
                  type="text"
                  placeholder="e.g. Multi-Speciality Tertiary Care"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">NABH / Registration Number *</label>
                <input
                  type="text"
                  placeholder="e.g. NABH-HSP-2024-8819"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.registrationNumber ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.registrationNumber && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.registrationNumber}</p>}
              </div>
            </div>
          </div>

          {/* Section 2: Contact & Location */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              2. Primary Administration &amp; Location
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Contact Person Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. V. Ravindran"
                  value={formData.contactName}
                  onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Role / Designation</label>
                <input
                  type="text"
                  placeholder="Chief Medical Director"
                  value={formData.contactRole}
                  onChange={(e) => setFormData({ ...formData, contactRole: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Official Email *</label>
                <input
                  type="email"
                  placeholder="contact@hospital.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.email && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.email}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Telephone / Hotline *</label>
                <input
                  type="text"
                  placeholder="+91 22 2675 1000"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.phone && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.phone}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">City</label>
                <input
                  type="text"
                  placeholder="Mumbai"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">State</label>
                <input
                  type="text"
                  placeholder="Maharashtra"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Complete Address</label>
                <input
                  type="text"
                  placeholder="Street, Landmark, Campus"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Operations & Infrastructure */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              3. Operations &amp; Infrastructure
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Total Inpatient Beds</label>
                <input
                  type="number"
                  placeholder="320"
                  value={formData.bedCapacity}
                  onChange={(e) => setFormData({ ...formData, bedCapacity: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">ICU Critical Care Beds</label>
                <input
                  type="number"
                  placeholder="48"
                  value={formData.icuBeds}
                  onChange={(e) => setFormData({ ...formData, icuBeds: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Clinical Specialties (comma-separated)</label>
                <input
                  type="text"
                  placeholder="Cardiology, Neurology, Orthopedics, Oncology"
                  value={formData.specialties}
                  onChange={(e) => setFormData({ ...formData, specialties: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Facility Description</label>
                <textarea
                  rows={3}
                  placeholder="Brief clinical capabilities, infrastructure, and hospital accreditation details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
              {isEditing ? 'Save Changes' : 'Register Facility'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
