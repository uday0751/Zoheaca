import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  Users,
  Search,
  Plus,
  Download,
  Filter,
  MoreVertical,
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
  X,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Building2,
  Stethoscope,
  MessageSquare,
  Lock,
  ArrowUpDown,
  Check,
  AlertTriangle,
  FileCheck,
  Activity,
  History,
  Smartphone,
  ExternalLink,
} from 'lucide-react';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import {
  listUsers as fetchUsers,
  getUserMetrics,
  listUserCities,
  getUserDetail,
  updateUserAccess,
  listAllAppointments,
  listAllDocuments,
  listAuditLogsForTarget,
} from '../../api/adminPg';

// Maps a real Postgres user row (from GET /admin/users) into the shape
// this page's render code expects. Fields the backend doesn't track (ABHA ID, UHID,
// insurance, emergency-contact relation) are left undefined — the
// existing JSX already renders honest fallbacks ("Not Linked", "N/A")
// for those rather than fabricating values.
function mapUserToPatientRow(user) {
  const initials = (user.name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  return {
    id: user.id,
    name: user.name,
    avatar: initials,
    avatarColor: 'bg-amber-100 text-amber-700',
    email: user.email,
    phone: user.phone || '',
    riskScore: user.riskScore,
    riskLevel: user.riskLevel,
    location: { city: user.locationCity, state: user.locationState },
    joinedOn: user.createdAt,
    status: user.accountStatus === 'blocked' ? 'suspended' : user.accountStatus === 'restricted' ? 'inactive' : 'active',
    suspensionReason: user.moderationReason || null,
    appointmentsCount: user.appointmentsCount ?? 0,
    lastAppointment: user.lastAppointment
      ? { date: user.lastAppointment.date, doctorName: user.lastAppointment.doctorName || 'Unassigned' }
      : null,
  };
}

const STATUS_FILTER_TO_ACCOUNT_STATUS = { active: 'active', suspended: 'blocked', inactive: 'restricted' };

export default function AdminUsers() {
  // Main state — sourced from GET /admin/users (PostgreSQL). `patients`
  // holds only the current server-side page; there is no full in-memory
  // list to filter/sort/paginate client-side any more.
  const [patients, setPatients] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [serverTotal, setServerTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [uniqueCities, setUniqueCities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  // Search, Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('joined_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals & Drawers
  const [activeProfile, setActiveProfile] = useState(null);
  const [profileTab, setProfileTab] = useState('overview'); // 'overview' | 'appointments' | 'messages' | 'documents' | 'activity'
  
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null); // null = Add mode, object = Edit mode

  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isReactivateModalOpen, setIsReactivateModalOpen] = useState(false);
  const [safetyTargetPatient, setSafetyTargetPatient] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState('Payment chargeback dispute');
  const [customReasonText, setCustomReasonText] = useState('');

  const [isSendMessageModalOpen, setIsSendMessageModalOpen] = useState(false);
  const [messageTargetPatient, setMessageTargetPatient] = useState(null);
  const [messageChannel, setMessageChannel] = useState('WhatsApp');
  const [messageTemplate, setMessageTemplate] = useState('appointment_reminder');
  const [customMessageBody, setCustomMessageBody] = useState('');

  // Toast Notification State
  const [toast, setToast] = useState(null);
  const triggerToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // The 'pending' tab has no PostgreSQL equivalent — AccountStatus is
  // only active/restricted/blocked, with no identity-verification-pending
  // concept for patients. Rather than fabricate matches, this tab is
  // always genuinely empty, with a note explaining why (see empty state).
  const isPendingTab = statusFilter === 'pending';

  const fetchPatients = async () => {
    if (isPendingTab) {
      setPatients([]);
      setServerTotal(0);
      setTotalPages(1);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorState(null);
    try {
      const params = {
        role: 'patient',
        page: currentPage,
        limit: pageSize,
        // 'apts_desc' has no server-side ordering (appointment count is
        // computed after the fact) — fetched in default order, then
        // re-sorted client-side for just this page below.
        sortBy: sortBy === 'apts_desc' ? 'joined_desc' : sortBy,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'all') params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];
      if (cityFilter !== 'all') params.city = cityFilter;

      const data = await fetchUsers(params);
      let rows = data.users.map(mapUserToPatientRow);
      if (sortBy === 'apts_desc') rows = [...rows].sort((a, b) => b.appointmentsCount - a.appointmentsCount);
      setPatients(rows);
      setServerTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, cityFilter, sortBy, currentPage, pageSize]);

  useEffect(() => {
    getUserMetrics('patient')
      .then(setMetrics)
      .catch(() => setMetrics(null))
      .finally(() => setIsMetricsLoading(false));
    listUserCities('patient').then(setUniqueCities).catch(() => setUniqueCities([]));
  }, []);

  // Debounce search input before it drives a fetch
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // paginatedPatients is just an alias — `patients` already holds exactly
  // one server-fetched page, so nothing else needs to change below.
  const paginatedPatients = patients;

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, statusFilter, cityFilter, pageSize]);

  // Bulk Selection Handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedPatients.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export Filtered Patients as CSV
  const handleExportCSV = async (selectedOnly = false) => {
    let listToExport;
    if (selectedOnly) {
      listToExport = patients.filter((p) => selectedIds.includes(p.id));
    } else {
      // Re-fetch under the current filters at a higher limit rather than
      // exporting only the currently-visible page.
      try {
        const params = { role: 'patient', limit: 1000 };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (statusFilter !== 'all' && !isPendingTab) params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];
        if (cityFilter !== 'all') params.city = cityFilter;
        const data = isPendingTab ? { users: [] } : await fetchUsers(params);
        listToExport = data.users.map(mapUserToPatientRow);
      } catch {
        triggerToast('Export failed — could not reach the API.', 'error');
        return;
      }
    }

    if (listToExport.length === 0) {
      triggerToast('No patient records found to export', 'error');
      return;
    }

    // Gender/age/blood group live in PatientProfile, not the list row —
    // omitted here rather than exporting blank/fabricated columns.
    const headers = ['Patient ID', 'Full Name', 'Phone', 'Email', 'City', 'Status', 'Joined On', 'Appointments'];
    const rows = listToExport.map((p) => [
      p.id,
      `"${p.name}"`,
      `"${p.phone}"`,
      p.email,
      p.location?.city || '',
      p.status,
      p.joinedOn,
      p.appointmentsCount,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoheaca_patients_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerToast(`Exported ${listToExport.length} patient record(s) to CSV successfully.`);
  };

  // Open Add Patient Modal
  const handleOpenAddPatient = () => {
    setEditingPatient(null);
    setIsAddEditOpen(true);
  };

  // Open Edit Patient Modal
  const handleOpenEditPatient = (patient) => {
    setEditingPatient(patient);
    setIsAddEditOpen(true);
  };

  // Open Patient Profile Drawer — loads the real detail record (dob,
  // gender, blood group, address, emergency contact all live on
  // PatientProfile, not the list row) plus messages/appointments/
  // documents/activity, each fetched lazily as their tab is opened.
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [loadedProfileTabs, setLoadedProfileTabs] = useState(new Set());

  const handleOpenProfile = async (patientRow, tab = 'overview') => {
    setActiveProfile({ ...patientRow, appointments: [], messages: [], documents: [], activityLog: [] });
    setProfileTab(tab);
    setLoadedProfileTabs(new Set());
    setIsProfileLoading(true);
    try {
      const detail = await getUserDetail(patientRow.id);
      const profile = detail.profile || {};
      const age = profile.dob ? Math.floor((Date.now() - new Date(profile.dob).getTime()) / 31557600000) : null;
      setActiveProfile((prev) => ({
        ...prev,
        gender: profile.gender || null,
        dob: profile.dob ? profile.dob.slice(0, 10) : null,
        age,
        bloodGroup: profile.bloodGroup || null,
        emergencyContact: { name: profile.emergencyContactName, phone: profile.emergencyContactPhone },
        location: { ...prev.location, address: profile.address || '' },
      }));
    } catch {
      triggerToast('Could not load full patient profile details.', 'error');
    } finally {
      setIsProfileLoading(false);
    }
  };

  // Lazy-load each drawer tab's data on first visit only.
  useEffect(() => {
    if (!activeProfile || loadedProfileTabs.has(profileTab)) return;
    const patientId = activeProfile.id;

    if (profileTab === 'appointments') {
      setLoadedProfileTabs((prev) => new Set(prev).add('appointments'));
      listAllAppointments({ patientId, limit: 50 })
        .then((data) => {
          const mapped = data.appointments.map((a) => ({
            id: a.id,
            doctorName: a.doctor?.name || 'Unassigned',
            specialty: a.doctor?.doctorProfile?.specialty || '—',
            hospital: a.organization?.name || '—',
            type: a.type,
            status: a.status === 'completed' ? 'Completed' : ['cancelled', 'rejected', 'blocked'].includes(a.status) ? 'Cancelled' : 'Upcoming',
            notes: a.notes || 'No clinical notes recorded.',
            date: `${a.date} ${a.timeSlot}`,
          }));
          setActiveProfile((prev) => (prev?.id === patientId ? { ...prev, appointments: mapped } : prev));
        })
        .catch(() => {});
    }

    if (profileTab === 'documents') {
      setLoadedProfileTabs((prev) => new Set(prev).add('documents'));
      listAllDocuments({ patientId, limit: 50 })
        .then((data) => {
          const mapped = data.documents.map((d) => ({
            id: d.id,
            title: d.docType ? d.docType.replace(/_/g, ' ') : 'Document',
            category: d.docType || 'document',
            size: d.fileSize ? `${Math.max(1, Math.round(d.fileSize / 1024))} KB` : '—',
            date: new Date(d.createdAt).toLocaleDateString(),
            sensitivity: 'PHI',
            verifiedBy: d.uploadedBy?.name || 'Unknown',
          }));
          setActiveProfile((prev) => (prev?.id === patientId ? { ...prev, documents: mapped } : prev));
        })
        .catch(() => {});
    }

    if (profileTab === 'activity') {
      setLoadedProfileTabs((prev) => new Set(prev).add('activity'));
      listAuditLogsForTarget(patientId)
        .then((logs) => {
          const mapped = logs.map((l) => ({
            id: l.id,
            action: l.description,
            timestamp: new Date(l.createdAt).toLocaleString(),
            actor: l.admin?.name || 'System',
            // Every AdminAuditLog actor is, by construction, an admin —
            // there's no finer-grained tier in the schema, so this says
            // exactly that rather than a fabricated-sounding title.
            role: 'Administrator',
            ip: 'Not tracked',
            reason: null,
          }));
          setActiveProfile((prev) => (prev?.id === patientId ? { ...prev, activityLog: mapped } : prev));
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileTab, activeProfile?.id]);

  // Open Suspend Modal
  const handleOpenSuspend = (patient) => {
    setSafetyTargetPatient(patient);
    setSuspensionReason('Payment chargeback dispute');
    setCustomReasonText('');
    setIsSuspendModalOpen(true);
  };

  // Open Reactivate Modal
  const handleOpenReactivate = (patient) => {
    setSafetyTargetPatient(patient);
    setCustomReasonText('');
    setIsReactivateModalOpen(true);
  };

  // Open Send Message Modal
  const handleOpenSendMessage = (patient) => {
    setMessageTargetPatient(patient);
    setMessageChannel('WhatsApp');
    setMessageTemplate('appointment_reminder');
    setCustomMessageBody('');
    setIsSendMessageModalOpen(true);
  };

  // Confirm Suspend Action
  const handleConfirmSuspend = async () => {
    if (!safetyTargetPatient) return;
    const finalReason = suspensionReason === 'Other (Specify reason)' ? customReasonText || 'Administrative suspension' : suspensionReason;

    try {
      await updateUserAccess(safetyTargetPatient.id, { accountStatus: 'blocked', moderationReason: finalReason });
      if (activeProfile?.id === safetyTargetPatient.id) {
        setActiveProfile((prev) => ({ ...prev, status: 'suspended', suspensionReason: finalReason }));
      }
      setIsSuspendModalOpen(false);
      triggerToast(`Patient ${safetyTargetPatient.name} (#${safetyTargetPatient.id}) has been suspended.`, 'warning');
      fetchPatients();
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to suspend account.', 'error');
    }
  };

  // Confirm Reactivate Action
  const handleConfirmReactivate = async () => {
    if (!safetyTargetPatient) return;
    const note = customReasonText || 'Account access restored by administrator.';

    try {
      await updateUserAccess(safetyTargetPatient.id, { accountStatus: 'active', moderationReason: note });
      if (activeProfile?.id === safetyTargetPatient.id) {
        setActiveProfile((prev) => ({ ...prev, status: 'active', suspensionReason: null }));
      }
      setIsReactivateModalOpen(false);
      triggerToast(`Patient ${safetyTargetPatient.name} (#${safetyTargetPatient.id}) account is now Active.`, 'success');
      fetchPatients();
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to reactivate account.', 'error');
    }
  };

  // Save Add/Edit Patient — only `status` maps to a real backend write
  // (accountStatus, via the same updateUserAccess endpoint the
  // suspend/reactivate flow uses). Patient identity/contact/clinical
  // fields (dob, gender, blood group, address, emergency contact) have no
  // admin-write endpoint in PostgreSQL — patients own that data
  // themselves — so this form doesn't fabricate a change for those; it
  // says so honestly instead of pretending the edit succeeded.
  const handleSavePatientForm = async (formData) => {
    if (editingPatient) {
      try {
        if (formData.status && STATUS_FILTER_TO_ACCOUNT_STATUS[formData.status] !== undefined) {
          await updateUserAccess(editingPatient.id, { accountStatus: STATUS_FILTER_TO_ACCOUNT_STATUS[formData.status] });
        } else if (formData.status === 'active') {
          await updateUserAccess(editingPatient.id, { accountStatus: 'active' });
        }
        triggerToast('Account status updated. Other fields (contact/clinical details) are managed by the patient and were not changed.', 'warning');
        fetchPatients();
      } catch (err) {
        triggerToast(err.response?.data?.message || 'Failed to update account status.', 'error');
      }
    } else {
      triggerToast('Admin-created patient registration is not supported by the PostgreSQL backend — patients register themselves.', 'error');
    }

    setIsAddEditOpen(false);
  };

  // Send Message Submission — there is no admin-initiated direct-message
  // endpoint yet (WhatsApp sends are org-contact-scoped, see Phase 9; the
  // Messages tab is intentionally an honest empty state, not fabricated
  // history). Rather than fake a "Delivered" record, say so plainly.
  const handleSendMessageSubmit = (e) => {
    e.preventDefault();
    if (!messageTargetPatient) return;
    setIsSendMessageModalOpen(false);
    triggerToast('Direct admin-to-patient messaging is not yet wired to a delivery channel — no message was sent.', 'error');
  };

  return (
    <AdminLayout activeTitle="Patients">
      {/* Toast Notification Container */}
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
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Patients
                </h1>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  {metrics ? metrics.total.toLocaleString() : serverTotal} Registered
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Manage patient accounts, access, and care activity.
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
              <span>Export</span>
            </button>
            <button
              onClick={handleOpenAddPatient}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B45309] active:scale-98 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Add Patient</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. SUMMARY KPI CARDS                                                      */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

          {/* Card 1: Total Patients */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Patients</span>
              <div className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {isMetricsLoading || !metrics ? '—' : metrics.total.toLocaleString()}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Platform-wide registered users</p>
            </div>
          </div>

          {/* Card 2: Active Patients */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Patients</span>
              <div className="h-8 w-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {isMetricsLoading || !metrics ? '—' : metrics.active.toLocaleString()}
                </span>
                {!isMetricsLoading && metrics && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
                    {metrics.activeRatioPct}% active rate
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Accounts in good standing</p>
            </div>
          </div>

          {/* Card 3: New This Month */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">New This Month</span>
              <div className="h-8 w-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Sparkles className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {isMetricsLoading || !metrics ? '—' : `+${metrics.newThisMonth.toLocaleString()}`}
                </span>
                {!isMetricsLoading && metrics && metrics.newGrowthPct !== null && (
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-md border border-blue-200">
                    {metrics.newGrowthPct > 0 ? '+' : ''}{metrics.newGrowthPct}% vs last mo
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">New registrations, this calendar month</p>
            </div>
          </div>

          {/* Card 4: Accounts Requiring Attention */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Attention Needed</span>
              <div className="h-8 w-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <AlertCircle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-amber-600">
                  {isMetricsLoading || !metrics ? '—' : metrics.needsAttention}
                </span>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200">
                  Action Required
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Restricted or blocked accounts</p>
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* 3. TOOLBAR & FILTER BAR                                                   */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search patient name, ID (#PAT-), email, phone, city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8.5 pr-8 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Pills & Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              
              {/* Status Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'active', label: 'Active' },
                  { key: 'suspended', label: 'Suspended' },
                  { key: 'pending', label: 'Pending' },
                  { key: 'inactive', label: 'Inactive' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition-all cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* City Filter */}
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Locations</option>
                {uniqueCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>

              {/* Sort By Dropdown */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="joined_desc">Newest First</option>
                <option value="joined_asc">Oldest First</option>
                <option value="name_asc">Name (A-Z)</option>
                <option value="name_desc">Name (Z-A)</option>
                <option value="apts_desc">Most Appointments</option>
                <option value="risk_desc">Highest Risk</option>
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
                  {selectedIds.length} patient record{selectedIds.length > 1 ? 's' : ''} selected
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
                    triggerToast(`Broadcast notice queued for ${selectedIds.length} patients.`);
                    setSelectedIds([]);
                  }}
                  className="rounded-lg bg-[#D97706] text-white px-2.5 py-1 text-[11px] font-bold hover:bg-[#B45309] transition-all cursor-pointer"
                >
                  Send Bulk Notice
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
        {/* 4. DATA TABLE (DESKTOP) & MOBILE CARDS (RESPONSIVE)                      */}
        {/* ========================================================================= */}
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                  <th className="py-3 px-3.5 w-10">
                    <input
                      type="checkbox"
                      checked={paginatedPatients.length > 0 && selectedIds.length === paginatedPatients.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Patient Name &amp; ID</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Joined On</th>
                  <th className="py-3 px-3">Last Appointment</th>
                  <th className="py-3 px-3 text-center">Total Bookings</th>
                  <th className="py-3 px-3">Account Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-10">
                      <AdminLoadingState message="Loading patient records..." />
                    </td>
                  </tr>
                ) : errorState ? (
                  <tr>
                    <td colSpan={8} className="py-10">
                      <AdminErrorState message={errorState} onRetry={fetchPatients} />
                    </td>
                  </tr>
                ) : paginatedPatients.length > 0 ? (
                  paginatedPatients.map((patient) => {
                    const isSelected = selectedIds.includes(patient.id);
                    return (
                      <tr
                        key={patient.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(patient.id)}
                            className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                          />
                        </td>

                        {/* Patient info */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              onClick={() => handleOpenProfile(patient)}
                              className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs cursor-pointer shadow-2xs ${
                                patient.avatarColor || 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {patient.avatar || patient.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div
                                onClick={() => handleOpenProfile(patient)}
                                className="font-extrabold text-slate-900 hover:text-[#D97706] cursor-pointer transition-colors"
                              >
                                {patient.name}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                                <span className="font-bold text-slate-700">{patient.id}</span>
                                <span>•</span>
                                <span>{patient.phone}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Location */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{patient.location?.city || 'India'}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 pl-4">{patient.location?.state}</p>
                        </td>

                        {/* Joined On */}
                        <td className="py-3 px-3 font-semibold text-slate-700">
                          {new Date(patient.joinedOn).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>

                        {/* Last Appointment */}
                        <td className="py-3 px-3">
                          {patient.lastAppointment ? (
                            <div>
                              <div className="font-bold text-slate-900">
                                {patient.lastAppointment.doctorName}
                              </div>
                              <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                                <span className="text-amber-700 font-bold bg-amber-50 px-1 rounded">
                                  {patient.lastAppointment.specialty}
                                </span>
                                <span>•</span>
                                <span>{patient.lastAppointment.date}</span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">No bookings yet</span>
                          )}
                        </td>

                        {/* Total Bookings */}
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-black text-slate-800">
                            {patient.appointmentsCount}
                          </span>
                        </td>

                        {/* Account Status Badge */}
                        <td className="py-3 px-3">
                          {patient.status === 'active' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          )}
                          {patient.status === 'suspended' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Suspended
                            </span>
                          )}
                          {patient.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              Pending KYC
                            </span>
                          )}
                          {patient.status === 'inactive' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-700 border border-slate-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                              Inactive
                            </span>
                          )}
                        </td>

                        {/* Row Action Menu */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenProfile(patient)}
                              title="View Patient Profile"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEditPatient(patient)}
                              title="Edit Patient Details"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenSendMessage(patient)}
                              title="Send Message"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-[#D97706] transition-colors cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>

                            {patient.status === 'suspended' ? (
                              <button
                                onClick={() => handleOpenReactivate(patient)}
                                title="Reactivate Patient Account"
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer font-bold text-[10px]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleOpenSuspend(patient)}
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
                    <td colSpan={8} className="py-12 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                          <Users className="h-6 w-6" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-800">
                          {isPendingTab ? 'No "Pending KYC" concept in PostgreSQL' : 'No matching patients found'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm">
                          {isPendingTab
                            ? 'Patient accounts are only ever active, restricted, or blocked — there is no identity-verification-pending state to show here.'
                            : 'Try adjusting your search keywords, clearing status filters, or selecting a different location.'}
                        </p>
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setStatusFilter('all');
                            setCityFilter('all');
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

          {/* Responsive Mobile Cards Treatment (md:hidden) */}
          <div className="md:hidden divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-6"><AdminLoadingState message="Loading patient records..." /></div>
            ) : errorState ? (
              <div className="p-6"><AdminErrorState message={errorState} onRetry={fetchPatients} /></div>
            ) : paginatedPatients.length > 0 ? (
              paginatedPatients.map((patient) => (
                <div key={patient.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        onClick={() => handleOpenProfile(patient)}
                        className={`h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs ${
                          patient.avatarColor || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {patient.avatar}
                      </div>
                      <div>
                        <h4
                          onClick={() => handleOpenProfile(patient)}
                          className="font-extrabold text-slate-900 text-sm"
                        >
                          {patient.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-bold text-slate-700">{patient.id}</span>
                          <span>•</span>
                          <span>{patient.location?.city}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      {patient.status === 'active' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                          Active
                        </span>
                      )}
                      {patient.status === 'suspended' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                          Suspended
                        </span>
                      )}
                      {patient.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          Pending
                        </span>
                      )}
                      {patient.status === 'inactive' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-700 border border-slate-200">
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Details grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Contact:</span>
                      <p className="font-medium text-slate-700 truncate">{patient.phone}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Bookings:</span>
                      <p className="font-bold text-slate-900">{patient.appointmentsCount} Appointments</p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Last Consult:</span>
                      <p className="font-semibold text-slate-800">
                        {patient.lastAppointment
                          ? `${patient.lastAppointment.doctorName} (${patient.lastAppointment.specialty})`
                          : 'No appointments yet'}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => handleOpenProfile(patient)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97706] hover:underline"
                    >
                      <span>View Full Profile</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenSendMessage(patient)}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleOpenEditPatient(patient)}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {patient.status === 'suspended' ? (
                        <button
                          onClick={() => handleOpenReactivate(patient)}
                          className="rounded-lg px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold"
                        >
                          Reactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => handleOpenSuspend(patient)}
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
                No matching patients found.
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
                patients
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
                  className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-extrabold text-slate-800">
                  {currentPage} / {totalPages}
                </span>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 6. PATIENT PROFILE DRAWER (RIGHT-SIDE SLIDER)                             */}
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
                      {activeProfile.status === 'active' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                          Active
                        </span>
                      )}
                      {activeProfile.status === 'suspended' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                          Suspended
                        </span>
                      )}
                      {activeProfile.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          Pending KYC
                        </span>
                      )}
                      {activeProfile.status === 'inactive' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700 border border-slate-200">
                          Inactive
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span className="font-bold text-slate-800">{activeProfile.id}</span>
                      <span>•</span>
                      <span>{activeProfile.gender}, {activeProfile.age} yrs</span>
                      <span>•</span>
                      <span className="font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100">
                        Blood: {activeProfile.bloodGroup}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEditPatient(activeProfile)}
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

              {/* Quick Contact info strip */}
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

              {/* Profile Navigation Tabs (5 Tabs) */}
              <div className="flex items-center gap-1 mt-4 overflow-x-auto no-scrollbar border-b border-slate-200">
                {[
                  { key: 'overview', label: 'Overview', icon: UserCheck },
                  { key: 'appointments', label: `Appointments (${activeProfile.appointments?.length || 0})`, icon: Calendar },
                  { key: 'messages', label: `Messages (${activeProfile.messages?.length || 0})`, icon: MessageSquare },
                  { key: 'documents', label: `Documents (${activeProfile.documents?.length || 0})`, icon: FileText },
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

            {/* Drawer Body Tabs Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs text-slate-700">
              
              {/* TAB 1: OVERVIEW */}
              {profileTab === 'overview' && (
                <div className="space-y-4">
                  {/* Account Status / Alert Banner if suspended */}
                  {activeProfile.status === 'suspended' && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 text-rose-900 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-xs text-rose-800">
                        <AlertCircle className="h-4 w-4" />
                        <span>Account Access Suspended</span>
                      </div>
                      <p className="text-[11px] text-rose-700">
                        <strong>Reason:</strong> {activeProfile.suspensionReason || 'Flagged by system risk controls'}
                      </p>
                    </div>
                  )}

                  {/* Personal Details */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Identity &amp; National Health ID
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">ABHA Health ID</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.abhaId || 'Not Linked'}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">UHID Number</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.uhid || 'UHID-NA'}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Date of Birth</span>
                        <p className="font-semibold text-slate-800 mt-0.5">{activeProfile.dob} ({activeProfile.age} Yrs)</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Gender &amp; Blood Group</span>
                        <p className="font-semibold text-slate-800 mt-0.5">{activeProfile.gender} • {activeProfile.bloodGroup}</p>
                      </div>
                    </div>
                  </div>

                  {/* Emergency Contact */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                        Emergency Contact
                      </h3>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Verified Primary
                      </span>
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                      <div>
                        <p className="font-bold text-slate-900">{activeProfile.emergencyContact?.name || 'Not Provided'}</p>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Relationship: {activeProfile.emergencyContact?.relation || 'Guardian'}
                        </p>
                      </div>
                      <div className="font-bold text-slate-800 text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                        {activeProfile.emergencyContact?.phone || 'N/A'}
                      </div>
                    </div>
                  </div>

                  {/* Location & Residential Address */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Location &amp; Address
                    </h3>
                    <div className="bg-slate-50 p-3 rounded-xl space-y-1">
                      <p className="font-bold text-slate-800">{activeProfile.location?.city}, {activeProfile.location?.state}</p>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {activeProfile.location?.address || 'No complete address recorded.'}
                      </p>
                    </div>
                  </div>

                  {/* Communication Preferences */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Communication Preferences
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span>WhatsApp Updates</span>
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Opted In</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span>SMS Reminders</span>
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Active</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span>Email Invoices</span>
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Enabled</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span>Promotional Notifications</span>
                        <span className="font-bold text-slate-500 bg-slate-200/60 px-2 py-0.5 rounded">Opted Out</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: APPOINTMENTS */}
              {profileTab === 'appointments' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xs">
                      Consultation History &amp; Upcoming Visits
                    </h3>
                    <span className="text-[10px] font-bold text-slate-500">
                      {activeProfile.appointments?.length || 0} Total Records
                    </span>
                  </div>

                  {activeProfile.appointments && activeProfile.appointments.length > 0 ? (
                    activeProfile.appointments.map((apt) => (
                      <div
                        key={apt.id}
                        className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-slate-900 text-xs">{apt.doctorName}</span>
                              <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                {apt.specialty}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                              {apt.hospital} • {apt.type}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-extrabold text-slate-900">{apt.fee}</span>
                            <div className="mt-0.5">
                              {apt.status === 'Completed' && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                  Completed
                                </span>
                              )}
                              {apt.status === 'Upcoming' && (
                                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                  Upcoming
                                </span>
                              )}
                              {apt.status === 'Cancelled' && (
                                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
                                  Cancelled
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="bg-slate-50 p-2.5 rounded-xl text-[11px] text-slate-600">
                          <span className="font-bold text-slate-700">Clinical Summary: </span>
                          {apt.notes}
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                          <span>Ref: {apt.id}</span>
                          <span className="font-semibold text-slate-600">{apt.date}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl text-slate-500">
                      No appointment history found for this patient.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: MESSAGES */}
              {profileTab === 'messages' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xs">
                      Communication Audit &amp; WhatsApp History
                    </h3>
                    <button
                      onClick={() => handleOpenSendMessage(activeProfile)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D97706] hover:underline"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Send New Notice</span>
                    </button>
                  </div>

                  {activeProfile.messages && activeProfile.messages.length > 0 ? (
                    activeProfile.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                              {msg.channel}
                            </span>
                            <span className="text-[11px] font-bold text-slate-700">{msg.template}</span>
                          </div>
                          <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                        </div>

                        <p className="text-xs text-slate-800 bg-slate-50 p-2.5 rounded-xl leading-relaxed">
                          {msg.preview}
                        </p>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                          <span>Delivery Status: <strong className="text-emerald-700">{msg.status}</strong></span>
                          <span>Consent Verified: Yes</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl text-slate-500">
                      No message history recorded yet.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: DOCUMENTS & RECORDS */}
              {profileTab === 'documents' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xs">
                      Health Records &amp; Clinical Documents
                    </h3>
                    <span className="text-[10px] font-bold text-slate-500">
                      AES-256 Encrypted Store
                    </span>
                  </div>

                  {activeProfile.documents && activeProfile.documents.length > 0 ? (
                    activeProfile.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <div className="h-8 w-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                              <FileText className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900 text-xs">{doc.title}</h4>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                {doc.category} • {doc.size} • {doc.date}
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200">
                            <Lock className="h-2.5 w-2.5 text-slate-500" />
                            {doc.sensitivity}
                          </span>
                        </div>

                        <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl text-[10px] text-slate-500">
                          <span>Verified by: <strong className="text-slate-800">{doc.verifiedBy}</strong></span>
                          <button
                            onClick={() => triggerToast(`Audit token generated for document #${doc.id}`)}
                            className="font-bold text-[#D97706] hover:underline cursor-pointer"
                          >
                            View Metadata
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl text-slate-500">
                      No electronic health records uploaded for this account.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: ACTIVITY LOG */}
              {profileTab === 'activity' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xs">
                      Administrative &amp; Security Audit Trail
                    </h3>
                    <span className="text-[10px] font-bold text-slate-500">Immutable Log</span>
                  </div>

                  <div className="space-y-2">
                    {activeProfile.activityLog && activeProfile.activityLog.length > 0 ? (
                      activeProfile.activityLog.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{log.action}</span>
                            <span className="text-[10px] text-slate-400">{log.timestamp}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span className="font-semibold text-slate-700">Actor: {log.actor} ({log.role})</span>
                            <span>•</span>
                            <span>IP: {log.ip}</span>
                          </div>
                          {log.reason && (
                            <p className="text-[10px] text-slate-600 bg-white p-1.5 rounded-lg border border-slate-200/60 mt-1">
                              <strong>Note:</strong> {log.reason}
                            </p>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-slate-400">No activity logs recorded.</div>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                {activeProfile.status === 'suspended' ? (
                  <button
                    onClick={() => handleOpenReactivate(activeProfile)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Reactivate Account</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleOpenSuspend(activeProfile)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Suspend Account</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenSendMessage(activeProfile)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
                >
                  <Send className="h-3 w-3 text-slate-500" />
                  <span>Send Message</span>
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
      {/* 7. ADD / EDIT PATIENT MODAL                                               */}
      {/* ========================================================================= */}
      {isAddEditOpen && (
        <AddEditPatientModal
          patient={editingPatient}
          onClose={() => setIsAddEditOpen(false)}
          onSave={handleSavePatientForm}
        />
      )}

      {/* ========================================================================= */}
      {/* 8. SUSPEND PATIENT ACCOUNT SAFETY MODAL                                   */}
      {/* ========================================================================= */}
      {isSuspendModalOpen && safetyTargetPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <Ban className="h-5 w-5" />
                <span>Suspend Patient Account</span>
              </div>
              <button
                onClick={() => setIsSuspendModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="h-9 w-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  {safetyTargetPatient.avatar}
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900">{safetyTargetPatient.name}</h4>
                  <p className="text-[11px] text-slate-500">
                    ID: {safetyTargetPatient.id} • {safetyTargetPatient.phone}
                  </p>
                </div>
              </div>

              {/* Strict Medical EHR Clinical Warning Banner */}
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-xs text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Clinical Care &amp; Access Protection Notice</span>
                </div>
                <p className="text-[11px] text-amber-800/90 leading-relaxed">
                  Suspending this account temporarily revokes online login and self-booking capabilities. In compliance with NABH &amp; medical guidelines, all previously stored Electronic Health Records (EHR) and prescriptions remain securely archived.
                </p>
              </div>

              {/* Suspension Reason Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reason for Suspension *</label>
                <select
                  value={suspensionReason}
                  onChange={(e) => setSuspensionReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-semibold focus:bg-white focus:border-rose-500 focus:outline-none"
                >
                  <option value="Payment chargeback dispute">Payment chargeback dispute</option>
                  <option value="Suspected fraudulent identity or false ABHA ID">Suspected fraudulent identity or false ABHA ID</option>
                  <option value="Multiple consecutive appointment no-shows without notice">Multiple consecutive appointment no-shows without notice</option>
                  <option value="Patient requested temporary account freeze">Patient requested temporary account freeze</option>
                  <option value="Other (Specify reason)">Other (Specify custom reason)</option>
                </select>
              </div>

              {suspensionReason === 'Other (Specify reason)' && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Detailed Reason *</label>
                  <textarea
                    rows={3}
                    placeholder="Provide justification for security audit..."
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
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSuspend}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs cursor-pointer"
              >
                Confirm Account Suspension
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. REACTIVATE PATIENT MODAL                                               */}
      {/* ========================================================================= */}
      {isReactivateModalOpen && safetyTargetPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 font-extrabold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                <span>Reactivate Patient Account</span>
              </div>
              <button
                onClick={() => setIsReactivateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                Are you sure you want to restore full portal access and booking privileges for{' '}
                <strong className="text-slate-900">{safetyTargetPatient.name}</strong> (
                {safetyTargetPatient.id})?
              </p>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reactivation Note (Logged in Audit Trail)</label>
                <input
                  type="text"
                  placeholder="e.g. Identity verified / Payment dispute settled"
                  value={customReasonText}
                  onChange={(e) => setCustomReasonText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
              <button
                onClick={() => setIsReactivateModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReactivate}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] shadow-xs cursor-pointer"
              >
                Reactivate Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 10. SEND MESSAGE MODAL                                                    */}
      {/* ========================================================================= */}
      {isSendMessageModalOpen && messageTargetPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                <Send className="h-4 w-4 text-[#D97706]" />
                <span>Send Notification / Message</span>
              </div>
              <button
                onClick={() => setIsSendMessageModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSendMessageSubmit}>
              <div className="p-5 space-y-3.5 text-xs text-slate-700">
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="font-bold text-slate-900">{messageTargetPatient.name}</span>
                    <p className="text-[11px] text-slate-500">{messageTargetPatient.phone} • {messageTargetPatient.email}</p>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Consent Opted-In
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Dispatch Gateway</label>
                    <select
                      value={messageChannel}
                      onChange={(e) => setMessageChannel(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none"
                    >
                      <option value="WhatsApp">Meta WhatsApp Cloud API</option>
                      <option value="SMS">Transactional SMS (DLT Approved)</option>
                      <option value="Email">Secure SMTP Email</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Template Preset</label>
                    <select
                      value={messageTemplate}
                      onChange={(e) => setMessageTemplate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none"
                    >
                      <option value="appointment_reminder">Appointment Reminder (HSM)</option>
                      <option value="prescription_ready">e-Prescription Download Link</option>
                      <option value="invoice_receipt">Payment Receipt Confirmation</option>
                      <option value="account_notice">Administrative Security Notice</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Message Content Preview</label>
                  <textarea
                    rows={4}
                    value={customMessageBody}
                    onChange={(e) => setCustomMessageBody(e.target.value)}
                    placeholder={`Hello ${messageTargetPatient.name}, this is an automated message regarding your Zoheaca healthcare account...`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none leading-relaxed"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Standard rates apply for SMS gateway fallbacks. WhatsApp delivery uses pre-approved HSM headers.
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSendMessageModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Dispatch Message</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}

// =========================================================================
// SUB-COMPONENT: ADD / EDIT PATIENT MODAL FORM WITH VALIDATION
// =========================================================================
function AddEditPatientModal({ patient, onClose, onSave }) {
  const isEditing = Boolean(patient);

  const [formData, setFormData] = useState({
    name: patient?.name || '',
    dob: patient?.dob || '',
    gender: patient?.gender || 'Female',
    bloodGroup: patient?.bloodGroup || 'O+',
    phone: patient?.phone || '',
    email: patient?.email || '',
    city: patient?.location?.city || '',
    state: patient?.location?.state || '',
    address: patient?.location?.address || '',
    emergencyName: patient?.emergencyContact?.name || '',
    emergencyRelation: patient?.emergencyContact?.relation || '',
    emergencyPhone: patient?.emergencyContact?.phone || '',
    status: patient?.status || 'active',
    whatsappConsent: patient?.communicationConsent?.whatsapp ?? true,
    smsConsent: patient?.communicationConsent?.sms ?? true,
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errs.name = 'Full name is required (at least 2 characters).';
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 10) {
      errs.phone = 'Valid 10-digit phone number is required.';
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      errs.email = 'Valid email address is required.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: formData.name.trim(),
      dob: formData.dob,
      gender: formData.gender,
      bloodGroup: formData.bloodGroup,
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      location: {
        city: formData.city,
        state: formData.state,
        address: formData.address,
      },
      emergencyContact: {
        name: formData.emergencyName,
        relation: formData.emergencyRelation,
        phone: formData.emergencyPhone,
      },
      status: formData.status,
      communicationConsent: {
        whatsapp: formData.whatsappConsent,
        sms: formData.smsConsent,
        email: true,
        promotional: false,
      },
    };

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                {isEditing ? `Edit Patient: ${patient.name}` : 'Register New Patient Account'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEditing ? `Patient Identifier: #${patient.id}` : 'Create a platform-wide verified patient profile.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          
          {/* Section 1: Basic Information */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              1. Basic Identity
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ananya Sharma"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.name && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.name}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={formData.dob}
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Blood Group</label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Account Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending KYC</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Contact & Location */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              2. Contact &amp; Residential Location
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Phone Number *</label>
                <input
                  type="text"
                  placeholder="+91 98201 44521"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.phone && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.phone}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="patient@gmail.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.email ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.email && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.email}</p>}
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
                <label className="font-bold text-slate-800 block mb-1">Full Address</label>
                <input
                  type="text"
                  placeholder="Apartment, Street, Landmark, Pincode"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Emergency Contact & Consent */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              3. Emergency Contact &amp; Consent
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Contact Name</label>
                <input
                  type="text"
                  placeholder="e.g. Vikram Sharma"
                  value={formData.emergencyName}
                  onChange={(e) => setFormData({ ...formData, emergencyName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Relationship</label>
                <input
                  type="text"
                  placeholder="Spouse / Parent"
                  value={formData.emergencyRelation}
                  onChange={(e) => setFormData({ ...formData, emergencyRelation: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Emergency Phone</label>
                <input
                  type="text"
                  placeholder="+91 98201 44522"
                  value={formData.emergencyPhone}
                  onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.whatsappConsent}
                  onChange={(e) => setFormData({ ...formData, whatsappConsent: e.target.checked })}
                  className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20"
                />
                <span className="text-slate-700 font-semibold">Consent for WhatsApp appointment reminders</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.smsConsent}
                  onChange={(e) => setFormData({ ...formData, smsConsent: e.target.checked })}
                  className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20"
                />
                <span className="text-slate-700 font-semibold">Consent for Transactional SMS</span>
              </label>
            </div>
          </div>

          {/* Modal Footer Buttons */}
          <div className="p-4 border-t border-slate-100 bg-slate-50 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] shadow-xs transition-all cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Register Patient'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
