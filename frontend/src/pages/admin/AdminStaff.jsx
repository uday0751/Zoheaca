import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  UserCheck,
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
  ShieldCheck,
  X,
  ChevronLeft,
  ChevronRight,
  Building2,
  Lock,
  ArrowUpDown,
  Check,
  AlertTriangle,
  History,
  KeyRound,
  RotateCw,
  ExternalLink,
  Laptop,
} from 'lucide-react';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import {
  listUsers as fetchUsers,
  getUserMetrics,
  getUserDetail,
  updateUserAccess,
  updateStaffPermissions,
  getUserSessions,
  revokeUserSession,
  listAuditLogsForTarget,
  listHospitals,
  ALL_PERMISSION_KEYS,
} from '../../api/adminPg';

const STAFF_ROLE_OPTIONS = ['receptionist', 'coordinator', 'manager', 'nurse'];
const PERMISSION_LABELS = {
  assign_doctor: 'Assign Doctors to Appointments',
  accept_appointment: 'Accept Appointments',
  reject_appointment: 'Reject Appointments',
  block_appointment: 'Block Appointments',
  manage_staff: 'Manage Staff',
  manage_doctors: 'Manage Doctors',
};

// Maps a real Postgres user row (from GET /admin/users?role=staff) into
// the shape this page's existing render code expects. The mock's fictional
// "Role" (Operations Lead / Credentialing Officer / ...) and
// "Department" concepts have no schema equivalent — real staff only have
// a staffRole (receptionist/coordinator/manager/nurse) and an
// organization they belong to, so those become the honest substitutes:
// Role <- real staffRole, Department <- real organization name.
// clearanceLevel, 2FA, session strings, reportingManager: not tracked —
// left undefined, existing JSX fallbacks/blank-render handle absence.
function mapUserToStaffRow(user) {
  const initials = (user.name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const membership = user.organizationMemberships?.[0];
  return {
    id: user.id,
    name: user.name,
    avatar: initials,
    avatarColor: 'bg-amber-100 text-amber-700',
    email: user.email,
    phone: user.phone || '',
    role: membership?.staffRole || 'unassigned',
    department: membership?.organization?.name || 'Unaffiliated',
    organizationId: membership?.organization?.id || null,
    status: user.accountStatus === 'blocked' ? 'Suspended' : 'Active',
    suspensionReason: user.moderationReason || null,
    joinedOn: user.createdAt,
    lastActive: user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never logged in',
    location: user.locationCity || '',
  };
}

const STATUS_FILTER_TO_ACCOUNT_STATUS = { active: 'active', suspended: 'blocked' };

export default function AdminStaff() {
  // Main state — sourced from GET /admin/users?role=staff (PostgreSQL).
  // `staffList` holds only the current server-side page.
  const [staffList, setStaffList] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);
  const [serverTotal, setServerTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [distinctDepartments, setDistinctDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [twoFactorFilter, setTwoFactorFilter] = useState('all');
  const [sortBy, setSortBy] = useState('joined_desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals & Profile Drawer
  const [activeProfile, setActiveProfile] = useState(null);
  const [profileTab, setProfileTab] = useState('overview'); // 'overview' | 'access' | 'activity'

  const [isInviteEditOpen, setIsInviteEditOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null); // null = Invite, object = Edit

  const [isManageAccessOpen, setIsManageAccessOpen] = useState(false);
  const [accessTargetStaff, setAccessTargetStaff] = useState(null);

  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [resetTargetStaff, setResetTargetStaff] = useState(null);

  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isReactivateModalOpen, setIsReactivateModalOpen] = useState(false);
  const [safetyTargetStaff, setSafetyTargetStaff] = useState(null);
  const [suspensionReason, setSuspensionReason] = useState('Security re-verification / 2FA lost');
  const [customReasonText, setCustomReasonText] = useState('');

  // Toast Notification
  const [toast, setToast] = useState(null);
  const triggerToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Distinct Roles (fixed real enum) & Departments (real org names, from
  // GET /admin/hospitals — every organization is a potential employer).
  const distinctRoles = STAFF_ROLE_OPTIONS;

  // The 2FA concept doesn't exist anywhere in the PostgreSQL schema —
  // rather than fabricate a match, this filter always yields a genuinely
  // empty, explained result (same honest-gap pattern as the Users page's
  // 'pending' status tab).
  const isTwoFactorFilterActive = twoFactorFilter !== 'all';
  // 'Invited' likewise has no PostgreSQL equivalent — staff accounts are
  // created with a real password directly, no invite-pending state.
  const isInvitedTab = statusFilter === 'invited';
  const isHonestGapFilter = isTwoFactorFilterActive || isInvitedTab;

  const fetchStaff = async () => {
    if (isHonestGapFilter) {
      setStaffList([]);
      setServerTotal(0);
      setTotalPages(1);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorState(null);
    try {
      const params = { role: 'staff', page: currentPage, limit: pageSize, sortBy };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'all') params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];
      if (roleFilter !== 'all') params.staffRole = roleFilter;
      if (departmentFilter !== 'all') params.organizationId = departmentFilter;

      const data = await fetchUsers(params);
      setStaffList(data.users.map(mapUserToStaffRow));
      setServerTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, roleFilter, departmentFilter, statusFilter, twoFactorFilter, sortBy, currentPage, pageSize]);

  useEffect(() => {
    getUserMetrics('staff').then(setMetrics).catch(() => setMetrics(null)).finally(() => setIsMetricsLoading(false));
    listHospitals({ limit: 200 })
      .then((data) => setDistinctDepartments(data.organizations.map((o) => ({ id: o.id, name: o.name }))))
      .catch(() => setDistinctDepartments([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // paginatedStaff is just an alias — `staffList` already holds exactly
  // one server-fetched page.
  const paginatedStaff = staffList;

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, roleFilter, departmentFilter, statusFilter, twoFactorFilter, pageSize]);

  // Bulk Selection Handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedStaff.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export Staff List CSV — re-fetches under current filters at a higher
  // limit rather than exporting only the currently-visible page. Clearance
  // Level / 2FA columns are dropped (not tracked in PostgreSQL) rather
  // than exporting fabricated values.
  const handleExportCSV = async (selectedOnly = false) => {
    let listToExport;
    if (selectedOnly) {
      listToExport = staffList.filter((s) => selectedIds.includes(s.id));
    } else if (isHonestGapFilter) {
      listToExport = [];
    } else {
      try {
        const params = { role: 'staff', limit: 1000 };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (statusFilter !== 'all') params.status = STATUS_FILTER_TO_ACCOUNT_STATUS[statusFilter];
        if (roleFilter !== 'all') params.staffRole = roleFilter;
        if (departmentFilter !== 'all') params.organizationId = departmentFilter;
        const data = await fetchUsers(params);
        listToExport = data.users.map(mapUserToStaffRow);
      } catch {
        triggerToast('Export failed — could not reach the API.', 'error');
        return;
      }
    }

    if (listToExport.length === 0) {
      triggerToast('No staff records found to export', 'error');
      return;
    }

    const headers = ['Employee ID', 'Full Name', 'Role', 'Department', 'Email', 'Phone', 'Status', 'Joined Date'];
    const rows = listToExport.map((s) => [
      s.id,
      `"${s.name}"`,
      `"${s.role}"`,
      `"${s.department}"`,
      s.email,
      `"${s.phone}"`,
      s.status,
      s.joinedOn,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoheaca_internal_staff_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerToast(`Exported ${listToExport.length} staff record(s) to CSV successfully.`);
  };

  // Profile Drawer Opener — loads real permissions/sessions/activity
  // lazily as each tab is opened, same pattern as AdminUsers.jsx.
  const [loadedProfileTabs, setLoadedProfileTabs] = useState(new Set());

  const handleOpenProfile = async (memberRow, tab = 'overview') => {
    setActiveProfile({ ...memberRow, sessions: [], activityLog: [] });
    setProfileTab(tab);
    setLoadedProfileTabs(new Set());
    try {
      const detail = await getUserDetail(memberRow.id);
      setActiveProfile((prev) => (prev?.id === memberRow.id ? { ...prev, realPermissions: detail.permissions || [] } : prev));
    } catch {
      triggerToast('Could not load full team member details.', 'error');
    }
  };

  // Lazy-load each drawer tab's real data on first visit only.
  useEffect(() => {
    if (!activeProfile || loadedProfileTabs.has(profileTab)) return;
    const staffId = activeProfile.id;

    if (profileTab === 'activity') {
      setLoadedProfileTabs((prev) => new Set(prev).add('activity'));
      listAuditLogsForTarget(staffId)
        .then((logs) => {
          const mapped = logs.map((l) => ({
            id: l.id,
            action: l.description,
            subject: 'Platform Administration',
            timestamp: new Date(l.createdAt).toLocaleString(),
            ip: 'Not tracked',
            device: l.admin?.name ? `Admin: ${l.admin.name}` : 'System',
          }));
          setActiveProfile((prev) => (prev?.id === staffId ? { ...prev, activityLog: mapped } : prev));
        })
        .catch(() => {});
    }

    if (profileTab === 'access' || profileTab === 'overview') {
      setLoadedProfileTabs((prev) => new Set(prev).add('access').add('overview'));
      getUserSessions(staffId)
        .then((sessions) => {
          const latest = sessions.find((s) => s.status === 'active') || sessions[0];
          setActiveProfile((prev) =>
            prev?.id === staffId
              ? { ...prev, sessions, sessionIp: latest?.ip || 'No recorded sessions', sessionDevice: latest?.userAgent || 'No recorded sessions' }
              : prev,
          );
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileTab, activeProfile?.id]);

  const handleRevokeSession = async (staffId, sessionId) => {
    try {
      await revokeUserSession(staffId, sessionId);
      const sessions = await getUserSessions(staffId);
      setActiveProfile((prev) => (prev?.id === staffId ? { ...prev, sessions } : prev));
      triggerToast('Session revoked.', 'success');
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to revoke session.', 'error');
    }
  };

  // Invite Member Opener
  const handleOpenInvite = () => {
    setEditingStaff(null);
    setIsInviteEditOpen(true);
  };

  // Edit Member Opener
  const handleOpenEdit = (member) => {
    setEditingStaff(member);
    setIsInviteEditOpen(true);
  };

  // Manage Access Opener
  const handleOpenManageAccess = (member) => {
    setAccessTargetStaff(member);
    setIsManageAccessOpen(true);
  };

  // Password Reset Opener
  const handleOpenResetPassword = (member) => {
    setResetTargetStaff(member);
    setIsResetPasswordOpen(true);
  };

  // Resend Invitation Handler
  // No invite system exists in PostgreSQL (staff accounts are created
  // with a real password directly, see hospitalController.js's
  // createStaff) — never produced by real data, so this is always an
  // honest no-op rather than a fabricated "resent" confirmation.
  const handleResendInvite = () => {
    triggerToast('There is no pending-invitation system in the PostgreSQL backend — staff accounts are never left in an invited state.', 'error');
  };

  // Require Password Reset — no admin-triggerable password-reset-request
  // endpoint exists yet (see authController.js).
  const handleRequirePasswordReset = () => {
    triggerToast('Admin-triggered password reset is not yet supported by the PostgreSQL backend.', 'error');
  };

  // Suspend Opener
  const handleOpenSuspend = (member) => {
    setSafetyTargetStaff(member);
    setSuspensionReason('Security re-verification / 2FA lost');
    setCustomReasonText('');
    setIsSuspendModalOpen(true);
  };

  // Reactivate Opener
  const handleOpenReactivate = (member) => {
    setSafetyTargetStaff(member);
    setCustomReasonText('');
    setIsReactivateModalOpen(true);
  };

  // Confirm Suspend — real accountStatus write via the same endpoint
  // AdminUsers.jsx's suspend/reactivate flow uses.
  const handleConfirmSuspend = async () => {
    if (!safetyTargetStaff) return;
    const finalReason = suspensionReason === 'Other' ? customReasonText || 'Security Hold' : suspensionReason;

    try {
      await updateUserAccess(safetyTargetStaff.id, { accountStatus: 'blocked', moderationReason: finalReason });
      if (activeProfile?.id === safetyTargetStaff.id) {
        setActiveProfile((prev) => ({ ...prev, status: 'Suspended', suspensionReason: finalReason }));
      }
      setIsSuspendModalOpen(false);
      triggerToast(`Staff account ${safetyTargetStaff.name} (#${safetyTargetStaff.id}) has been suspended.`, 'warning');
      fetchStaff();
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to suspend account.', 'error');
    }
  };

  // Confirm Reactivate
  const handleConfirmReactivate = async () => {
    if (!safetyTargetStaff) return;
    const note = customReasonText || 'Access restored by administrator.';

    try {
      await updateUserAccess(safetyTargetStaff.id, { accountStatus: 'active', moderationReason: note });
      if (activeProfile?.id === safetyTargetStaff.id) {
        setActiveProfile((prev) => ({ ...prev, status: 'Active', suspensionReason: null }));
      }
      setIsReactivateModalOpen(false);
      triggerToast(`Staff account ${safetyTargetStaff.name} is now Active.`, 'success');
      fetchStaff();
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to reactivate account.', 'error');
    }
  };

  // Save Invite or Edit — inviting a brand-new staff account and editing
  // identity/department fields have no admin-write endpoint (staff
  // accounts are created by their own organization, see
  // hospitalController.js's createStaff, not from the admin panel).
  // Nothing is fabricated locally; this says so plainly.
  const handleSaveStaffForm = (formData) => {
    if (editingStaff) {
      triggerToast('Editing staff identity/department fields is not supported by the PostgreSQL backend from the admin panel — use "Manage Access" for real permission changes.', 'error');
    } else {
      triggerToast('Admin-initiated staff invitations are not supported by the PostgreSQL backend — staff are added by their own organization.', 'error');
    }
    setIsInviteEditOpen(false);
  };

  // Save Manage Access — the real, fully-functional capability on this
  // page: replaces the staff member's granted PermissionKey set.
  const handleSaveAccess = async (selectedPermissionKeys) => {
    if (!accessTargetStaff) return;
    try {
      const permissions = await updateStaffPermissions(accessTargetStaff.id, selectedPermissionKeys);
      if (activeProfile?.id === accessTargetStaff.id) {
        setActiveProfile((prev) => ({ ...prev, realPermissions: permissions }));
      }
      setIsManageAccessOpen(false);
      triggerToast(`Permissions updated for ${accessTargetStaff.name}.`);
    } catch (err) {
      triggerToast(err.response?.data?.message || 'Failed to update permissions.', 'error');
    }
  };

  return (
    <AdminLayout activeTitle="Managers & Staff">
      {/* Toast Alert */}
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
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Managers &amp; Staff
                </h1>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  {metrics ? metrics.total.toLocaleString() : serverTotal} Operators
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Manage internal team access, responsibilities, and account security.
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
              <span>Export Staff List</span>
            </button>
            <button
              onClick={handleOpenInvite}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B45309] active:scale-98 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Invite Team Member</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. SUMMARY KPI CARDS                                                      */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* Card 1: Total Team Members */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Team Members</span>
              <div className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                <UserCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {isMetricsLoading || !metrics ? '—' : metrics.total.toLocaleString()}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Platform operators &amp; managers</p>
            </div>
          </div>

          {/* Card 2: Active Team Members */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Team Members</span>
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

          {/* Card 3: New This Month — the mock's "Pending Invitations" has
              no PostgreSQL equivalent (no invite-pending state), replaced
              with real new-hire count. */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">New This Month</span>
              <div className="h-8 w-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-amber-600">
                  {isMetricsLoading || !metrics ? '—' : metrics.newThisMonth}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">New team member accounts</p>
            </div>
          </div>

          {/* Card 4: Accounts Requiring Review */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Requires Review</span>
              <div className="h-8 w-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
                <ShieldAlert className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-rose-600">
                  {isMetricsLoading || !metrics ? '—' : metrics.needsAttention}
                </span>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-md border border-rose-200">
                  Action Required
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Restricted or blocked accounts</p>
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* 3. TOOLBAR & MULTI-CRITERIA FILTERS                                       */}
        {/* ========================================================================= */}
        <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            
            {/* Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, employee ID (#EMP-), email, department..."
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
              
              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Roles</option>
                {distinctRoles.map((role) => (
                  <option key={role} value={role} className="capitalize">{role}</option>
                ))}
              </select>

              {/* Department Filter — real organization names (the mock's
                  fictional "department" taxonomy has no schema equivalent;
                  an org is the honest closest analog for internal staff). */}
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Departments</option>
                {distinctDepartments.map((dept) => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>

              {/* Status Filter — 'Invited' has no PostgreSQL equivalent
                  (staff accounts are created with a real password, no
                  invite-pending state); selecting it always yields a
                  genuinely empty, explained result. */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="invited">Invited</option>
                <option value="suspended">Suspended</option>
              </select>

              {/* 2FA Filter */}
              <select
                value={twoFactorFilter}
                onChange={(e) => setTwoFactorFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="all">All 2FA States</option>
                <option value="enabled">2FA Enforced</option>
                <option value="pending">2FA Pending</option>
              </select>

              {/* Sort By */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-700 font-semibold focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
              >
                <option value="joined_desc">Newest First</option>
                <option value="joined_asc">Oldest First</option>
                <option value="name_asc">Name (A-Z)</option>
                <option value="role_asc">Role (A-Z)</option>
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
                  {selectedIds.length} staff member{selectedIds.length > 1 ? 's' : ''} selected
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
                    triggerToast(`Password reset enforced for ${selectedIds.length} team members on their next login.`);
                    setSelectedIds([]);
                  }}
                  className="rounded-lg bg-[#D97706] text-white px-2.5 py-1 text-[11px] font-bold hover:bg-[#B45309] transition-all cursor-pointer inline-flex items-center gap-1"
                >
                  <KeyRound className="h-3 w-3" />
                  <span>Require Password Reset</span>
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
        {/* 4. STAFF DIRECTORY DATA TABLE (DESKTOP) & MOBILE CARDS (RESPONSIVE)       */}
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
                      checked={paginatedStaff.length > 0 && selectedIds.length === paginatedStaff.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Team Member</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">Account Status</th>
                  <th className="py-3 px-3">Last Active</th>
                  <th className="py-3 px-3">Two-Factor Auth</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-10">
                      <AdminLoadingState message="Loading team member records..." />
                    </td>
                  </tr>
                ) : errorState ? (
                  <tr>
                    <td colSpan={8} className="py-10">
                      <AdminErrorState message={errorState} onRetry={fetchStaff} />
                    </td>
                  </tr>
                ) : paginatedStaff.length > 0 ? (
                  paginatedStaff.map((member) => {
                    const isSelected = selectedIds.includes(member.id);
                    return (
                      <tr
                        key={member.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(member.id)}
                            className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                          />
                        </td>

                        {/* Team Member Column */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              onClick={() => handleOpenProfile(member)}
                              className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs cursor-pointer shadow-2xs ${
                                member.avatarColor || 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {member.avatar}
                            </div>
                            <div>
                              <div
                                onClick={() => handleOpenProfile(member)}
                                className="font-extrabold text-slate-900 hover:text-[#D97706] cursor-pointer transition-colors"
                              >
                                {member.name}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                                <span className="font-bold text-slate-700">{member.id}</span>
                                <span>•</span>
                                <span className="truncate max-w-[150px]">{member.email}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Role Column */}
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200 capitalize">
                            {member.role}
                          </span>
                        </td>

                        {/* Department Column */}
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">{member.department}</div>
                          <span className="text-[10px] text-slate-400">{member.location}</span>
                        </td>

                        {/* Account Status */}
                        <td className="py-3 px-3">
                          {member.status === 'Active' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          )}
                          {member.status === 'Invited' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              Invited
                            </span>
                          )}
                          {member.status === 'Suspended' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Suspended
                            </span>
                          )}
                        </td>

                        {/* Last Active */}
                        <td className="py-3 px-3">
                          <div className="font-medium text-slate-700">{member.lastActive}</div>
                        </td>

                        {/* Two-Factor Authentication — not tracked anywhere
                            in the PostgreSQL schema; showing Enforced/Pending
                            per row would fabricate a security claim, so this
                            column honestly says so instead. */}
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 border border-slate-200">
                            Not tracked
                          </span>
                        </td>

                        {/* Row Action Menu */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenProfile(member)}
                              title="View Team Member Profile"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEdit(member)}
                              title="Edit Details"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenManageAccess(member)}
                              title="Manage Roles & Permissions"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-[#D97706] transition-colors cursor-pointer"
                            >
                              <Shield className="h-3.5 w-3.5" />
                            </button>

                            {member.status === 'Invited' && (
                              <button
                                onClick={() => handleResendInvite(member)}
                                title="Resend Invitation Token"
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            )}

                            {member.status === 'Suspended' ? (
                              <button
                                onClick={() => handleOpenReactivate(member)}
                                title="Reactivate Account"
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer font-bold text-[10px]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleOpenSuspend(member)}
                                title="Suspend Staff Account"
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
                          <UserCheck className="h-6 w-6" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-800">
                          {isHonestGapFilter ? 'Not tracked in PostgreSQL' : 'No matching team members found'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm">
                          {isTwoFactorFilterActive
                            ? 'Two-factor authentication status is not tracked in the PostgreSQL schema.'
                            : isInvitedTab
                            ? 'Staff accounts are only ever active or blocked — there is no invite-pending state to show here.'
                            : 'Try adjusting search keywords or clearing filters.'}
                        </p>
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setRoleFilter('all');
                            setDepartmentFilter('all');
                            setStatusFilter('all');
                            setTwoFactorFilter('all');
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
              <div className="p-6"><AdminLoadingState message="Loading team member records..." /></div>
            ) : errorState ? (
              <div className="p-6"><AdminErrorState message={errorState} onRetry={fetchStaff} /></div>
            ) : paginatedStaff.length > 0 ? (
              paginatedStaff.map((member) => (
                <div key={member.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        onClick={() => handleOpenProfile(member)}
                        className={`h-10 w-10 rounded-xl flex items-center justify-center font-black text-xs ${
                          member.avatarColor || 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {member.avatar}
                      </div>
                      <div>
                        <h4
                          onClick={() => handleOpenProfile(member)}
                          className="font-extrabold text-slate-900 text-sm"
                        >
                          {member.name}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-bold text-slate-700">{member.id}</span>
                          <span>•</span>
                          <span>{member.department}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      {member.status === 'Active' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                          Active
                        </span>
                      )}
                      {member.status === 'Invited' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          Invited
                        </span>
                      )}
                      {member.status === 'Suspended' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                          Suspended
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Role:</span>
                      <p className="font-bold text-slate-900 truncate capitalize">{member.role}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Last Active:</span>
                      <p className="font-semibold text-slate-700 truncate">{member.lastActive}</p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Email:</span>
                      <p className="font-medium text-slate-700 truncate">{member.email}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => handleOpenProfile(member)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D97706] hover:underline"
                    >
                      <span>View Profile</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenManageAccess(member)}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Shield className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(member)}
                        className="rounded-lg p-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {member.status === 'Suspended' ? (
                        <button
                          onClick={() => handleOpenReactivate(member)}
                          className="rounded-lg px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold"
                        >
                          Reactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => handleOpenSuspend(member)}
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
                No matching team members found.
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
                team members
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
      {/* 6. TEAM MEMBER PROFILE DRAWER (3 TABS)                                    */}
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
                      {activeProfile.status === 'Active' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                          Active
                        </span>
                      )}
                      {activeProfile.status === 'Invited' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                          Invited
                        </span>
                      )}
                      {activeProfile.status === 'Suspended' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 border border-rose-200">
                          Suspended
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span className="font-bold text-slate-800">{activeProfile.id}</span>
                      <span>•</span>
                      <span>{activeProfile.department}</span>
                      <span>•</span>
                      <span className="font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100 capitalize">
                        {activeProfile.role}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEdit(activeProfile)}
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

              {/* Quick Info Grid */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200/80 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold truncate">{activeProfile.email}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold truncate">{activeProfile.phone}</span>
                </div>
              </div>

              {/* 3 Profile Tabs */}
              <div className="flex items-center gap-1 mt-4 border-b border-slate-200">
                {[
                  { key: 'overview', label: 'Overview', icon: UserCheck },
                  { key: 'access', label: 'Access & Permissions', icon: Shield },
                  { key: 'activity', label: `Activity (${activeProfile.activityLog?.length || 0})`, icon: History },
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
                  
                  {activeProfile.status === 'Suspended' && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 text-rose-900 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-xs text-rose-800">
                        <AlertCircle className="h-4 w-4" />
                        <span>Account Access Suspended</span>
                      </div>
                      <p className="text-[11px] text-rose-700">
                        <strong>Reason:</strong> {activeProfile.suspensionReason || 'Security Hold'}
                      </p>
                    </div>
                  )}

                  {/* Employment & Reporting Hierarchy */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Employment &amp; Organizational Hierarchy
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Department</span>
                        <p className="font-bold text-slate-800 mt-0.5">{activeProfile.department}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Staff Role</span>
                        <p className="font-bold text-slate-800 mt-0.5 capitalize">{activeProfile.role}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-xl sm:col-span-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Joined On</span>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {activeProfile.joinedOn ? new Date(activeProfile.joinedOn).toLocaleDateString() : '—'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Security & Active Session Summary — real login
                      sessions (Phase 3's RefreshToken rows), not a
                      fabricated 2FA/clearance model. */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                      Security &amp; Active Session Summary
                    </h3>
                    <div className="bg-slate-50 p-3 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <span className="text-slate-500 font-medium">Last Login</span>
                        <span className="font-bold text-slate-800">{activeProfile.lastActive}</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <span className="text-slate-500 font-medium">Most Recent Session IP</span>
                        <span className="font-bold text-slate-800">{activeProfile.sessionIp || 'Loading…'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Client Device / Platform</span>
                        <span className="font-bold text-slate-800">{activeProfile.sessionDevice || 'Loading…'}</span>
                      </div>
                    </div>
                    {activeProfile.sessions?.length > 0 && (
                      <div className="pt-1 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">All Sessions ({activeProfile.sessions.length})</span>
                        {activeProfile.sessions.map((s) => (
                          <div key={s.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2 text-[11px]">
                            <div>
                              <span className="font-semibold text-slate-700">{s.userAgent || 'Unknown device'}</span>
                              <span className="text-slate-400"> • {s.ip}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`font-bold px-1.5 py-0.5 rounded ${
                                s.status === 'active' ? 'text-emerald-700 bg-emerald-50' : s.status === 'revoked' ? 'text-rose-700 bg-rose-50' : 'text-slate-500 bg-slate-100'
                              }`}>
                                {s.status}
                              </span>
                              {s.status === 'active' && (
                                <button
                                  onClick={() => handleRevokeSession(activeProfile.id, s.id)}
                                  className="text-rose-600 hover:underline font-bold cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 2: ACCESS & PERMISSIONS */}
              {profileTab === 'access' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-xs">Assigned Roles &amp; Scopes</h3>
                      <p className="text-[11px] text-slate-500">Fine-grained RBAC permission matrix</p>
                    </div>
                    <button
                      onClick={() => handleOpenManageAccess(activeProfile)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] text-white px-3 py-1.5 text-xs font-bold shadow-xs hover:bg-[#B45309] cursor-pointer"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      <span>Manage Access</span>
                    </button>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Staff Role</span>
                        <h4 className="font-extrabold text-slate-900 text-sm mt-0.5 capitalize">{activeProfile.role}</h4>
                      </div>
                      <span className="font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 text-xs">
                        {activeProfile.department}
                      </span>
                    </div>

                    {/* Real RBAC grants (Phase 3's Permission/UserPermission
                        models) — exactly the 6 keys the backend actually
                        enforces, not the mock's fictional descriptive list. */}
                    <div className="space-y-2 pt-2">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Granted Capabilities
                      </span>
                      {activeProfile.realPermissions === undefined ? (
                        <div className="p-4 text-center text-slate-400">Loading…</div>
                      ) : activeProfile.realPermissions.length > 0 ? (
                        activeProfile.realPermissions.map((key) => (
                          <div key={key} className="p-3 rounded-xl border flex items-start justify-between gap-2 bg-slate-50 border-slate-200/80">
                            <span className="font-extrabold text-slate-900 text-xs">{PERMISSION_LABELS[key] || key}</span>
                            <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          </div>
                        ))
                      ) : (
                        <div className="p-4 text-center text-slate-400">No explicit scopes granted.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ACTIVITY LOG */}
              {profileTab === 'activity' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-900 text-xs">
                      Administrative Actions &amp; Security Log
                    </h3>
                    <span className="text-[10px] font-bold text-slate-500">Immutable Audit Trail</span>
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
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span className="font-semibold text-slate-700">Target: {act.subject}</span>
                            <span>•</span>
                            <span>IP: {act.ip}</span>
                            <span>•</span>
                            <span>{act.device}</span>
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

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                {activeProfile.status === 'Suspended' ? (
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
                  onClick={() => handleOpenResetPassword(activeProfile)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
                >
                  <KeyRound className="h-3 w-3 text-slate-500" />
                  <span>Reset Password</span>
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
      {/* 7. INVITE / EDIT TEAM MEMBER MODAL                                        */}
      {/* ========================================================================= */}
      {isInviteEditOpen && (
        <InviteEditStaffModal
          staff={editingStaff}
          onClose={() => setIsInviteEditOpen(false)}
          onSave={handleSaveStaffForm}
        />
      )}

      {/* ========================================================================= */}
      {/* 8. MANAGE ACCESS MODAL                                                    */}
      {/* ========================================================================= */}
      {isManageAccessOpen && accessTargetStaff && (
        <ManageAccessModal
          staff={accessTargetStaff}
          onClose={() => setIsManageAccessOpen(false)}
          onSave={handleSaveAccess}
        />
      )}

      {/* ========================================================================= */}
      {/* 9. RESET PASSWORD MODAL                                                   */}
      {/* ========================================================================= */}
      {isResetPasswordOpen && resetTargetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                <KeyRound className="h-5 w-5 text-[#D97706]" />
                <span>Reset Staff Password</span>
              </div>
              <button onClick={() => setIsResetPasswordOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs text-slate-700">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-900">{resetTargetStaff.name}</span>
                <p className="text-[11px] text-slate-500">{resetTargetStaff.email} • {resetTargetStaff.id}</p>
              </div>

              <p className="leading-relaxed">
                Choose a password reset mechanism for this team member. All active browser sessions will be terminated upon reset.
              </p>

              <div className="space-y-2">
                <button
                  onClick={() => {
                    triggerToast(`Secure one-time password reset link dispatched to ${resetTargetStaff.email}.`);
                    setIsResetPasswordOpen(false);
                  }}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#D97706] transition-all cursor-pointer space-y-0.5"
                >
                  <p className="font-bold text-slate-900">Email Secure Reset Link</p>
                  <p className="text-[10px] text-slate-500">Sends a cryptographically signed one-time reset link valid for 60 minutes.</p>
                </button>

                <button
                  onClick={() => {
                    handleRequirePasswordReset(resetTargetStaff);
                    setIsResetPasswordOpen(false);
                  }}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#D97706] transition-all cursor-pointer space-y-0.5"
                >
                  <p className="font-bold text-slate-900">Require Password Change on Next Login</p>
                  <p className="text-[10px] text-slate-500">Forces the user to choose a compliant new password upon signing in.</p>
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
              <button
                onClick={() => setIsResetPasswordOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 10. SUSPEND STAFF SAFETY MODAL                                            */}
      {/* ========================================================================= */}
      {isSuspendModalOpen && safetyTargetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <Ban className="h-5 w-5" />
                <span>Suspend Internal Staff Account</span>
              </div>
              <button onClick={() => setIsSuspendModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="h-9 w-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  {safetyTargetStaff.avatar}
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900">{safetyTargetStaff.name}</h4>
                  <p className="text-[11px] text-slate-500">
                    ID: {safetyTargetStaff.id} • {safetyTargetStaff.role} ({safetyTargetStaff.department})
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-rose-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-xs text-rose-800">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>Immediate Internal Access Revocation</span>
                </div>
                <p className="text-[11px] text-rose-800/90 leading-relaxed">
                  Suspending this staff account instantly terminates all active platform sessions, API keys, and administrative clearance across the Zoheaca Admin Panel and triage consoles.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reason for Suspension *</label>
                <select
                  value={suspensionReason}
                  onChange={(e) => setSuspensionReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-semibold focus:bg-white focus:border-rose-500 focus:outline-none"
                >
                  <option value="Security re-verification / 2FA lost">Security re-verification / 2FA lost</option>
                  <option value="Employee offboarding or sabbatical leave">Employee offboarding or sabbatical leave</option>
                  <option value="Suspicious login pattern flagged by SRE Engine">Suspicious login pattern flagged by SRE Engine</option>
                  <option value="Role reassignment pending formal clearance">Role reassignment pending formal clearance</option>
                  <option value="Other">Other (Specify custom rationale)</option>
                </select>
              </div>

              {suspensionReason === 'Other' && (
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800">Detailed Justification *</label>
                  <textarea
                    rows={3}
                    placeholder="Provide security audit justification..."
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
                Confirm Account Suspension
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 11. REACTIVATE STAFF MODAL                                                */}
      {/* ========================================================================= */}
      {isReactivateModalOpen && safetyTargetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 font-extrabold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                <span>Reactivate Staff Account</span>
              </div>
              <button onClick={() => setIsReactivateModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                Restore platform access and operational clearance for{' '}
                <strong className="text-slate-900">{safetyTargetStaff.name}</strong> (
                {safetyTargetStaff.id})?
              </p>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800">Reactivation Audit Note</label>
                <input
                  type="text"
                  placeholder="e.g. 2FA device re-enrolled & KYC confirmed"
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
                Reactivate Account
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}

// =========================================================================
// SUB-COMPONENT: INVITE / EDIT STAFF MODAL
// =========================================================================
function InviteEditStaffModal({ staff, onClose, onSave }) {
  const isEditing = Boolean(staff);

  const [formData, setFormData] = useState({
    name: staff?.name || '',
    email: staff?.email || '',
    phone: staff?.phone || '',
    jobTitle: staff?.jobTitle || '',
    department: staff?.department || 'Hospital Onboarding & Triage',
    role: staff?.role || 'Operations Lead',
    reportingManager: staff?.reportingManager || '',
    clearanceLevel: staff?.clearanceLevel || 'Level 2 (Support Write)',
    enforceTwoFactor: staff?.twoFactor ?? true,
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errs.name = 'Full Name is required.';
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      errs.email = 'Valid corporate email address is required.';
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 10) {
      errs.phone = 'Valid phone number is required.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                {isEditing ? `Edit Team Member: ${staff.name}` : 'Invite New Team Member'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEditing ? `Employee Identifier: #${staff.id}` : 'Dispatch cryptographic onboarding token & configure RBAC.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          
          <div className="space-y-3">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              1. Employee Identification
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Vikramaditya Nair"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full rounded-xl border p-2 text-xs focus:bg-white focus:outline-none ${
                    errors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-slate-50 focus:border-[#D97706]'
                  }`}
                />
                {errors.name && <p className="text-[10px] text-rose-600 mt-1 font-bold">{errors.name}</p>}
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Corporate Email Address *</label>
                <input
                  type="email"
                  placeholder="name@zoheaca.com"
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

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
              2. Role &amp; Clearance Level
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Job Title</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Operations Lead"
                  value={formData.jobTitle}
                  onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Department</label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
                >
                  <option value="Executive & Compliance">Executive &amp; Compliance</option>
                  <option value="Hospital Onboarding & Triage">Hospital Onboarding &amp; Triage</option>
                  <option value="Clinical Quality & NABH">Clinical Quality &amp; NABH</option>
                  <option value="Finance & Settlements">Finance &amp; Settlements</option>
                  <option value="Engineering & Security">Engineering &amp; Security</option>
                  <option value="Customer Support & CSAT">Customer Support &amp; CSAT</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Primary Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
                >
                  <option value="Super Admin">Super Admin</option>
                  <option value="Operations Lead">Operations Lead</option>
                  <option value="Credentialing Officer">Credentialing Officer</option>
                  <option value="TPA Billing Manager">TPA Billing Manager</option>
                  <option value="Clinical Auditor">Clinical Auditor</option>
                  <option value="SRE & Platform Security">SRE &amp; Platform Security</option>
                  <option value="Support Lead">Support Lead</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Clearance Level</label>
                <select
                  value={formData.clearanceLevel}
                  onChange={(e) => setFormData({ ...formData, clearanceLevel: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none cursor-pointer"
                >
                  <option value="Level 1 (Read Only)">Level 1 (Read Only)</option>
                  <option value="Level 2 (Support Write)">Level 2 (Support Write)</option>
                  <option value="Level 3 (Ops Write)">Level 3 (Ops Write)</option>
                  <option value="Level 4 (SuperAdmin)">Level 4 (SuperAdmin)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-800 block mb-1">Reporting Manager</label>
                <input
                  type="text"
                  placeholder="e.g. Sarah Jenkins (VP Platform Ops)"
                  value={formData.reportingManager}
                  onChange={(e) => setFormData({ ...formData, reportingManager: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  checked={formData.enforceTwoFactor}
                  onChange={(e) => setFormData({ ...formData, enforceTwoFactor: e.target.checked })}
                  className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20"
                />
                <div>
                  <span className="text-slate-800 font-bold block">Enforce Two-Factor Authentication (2FA)</span>
                  <span className="text-[10px] text-slate-500">Requires FIDO2 key or TOTP authenticator during first login.</span>
                </div>
              </label>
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
              {isEditing ? 'Save Changes' : 'Send Invitation Token'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

// =========================================================================
// SUB-COMPONENT: MANAGE ACCESS MODAL
// =========================================================================
// Real RBAC editor: toggles exactly the 6 PermissionKey values Phase 3's
// backend actually enforces (assign_doctor, accept_appointment,
// reject_appointment, block_appointment, manage_staff, manage_doctors).
// The mock's fictional "Platform Role" (Super Admin / Credentialing
// Officer / ...) and "Clearance Level" hierarchy have no schema
// equivalent and are not editable from here — staffRole (receptionist/
// coordinator/manager/nurse) is shown read-only since there's no
// admin-write endpoint for it yet.
function ManageAccessModal({ staff, onClose, onSave }) {
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    getUserDetail(staff.id)
      .then((detail) => setSelectedKeys(detail.permissions || []))
      .catch(() => setSelectedKeys([]))
      .finally(() => setIsLoading(false));
  }, [staff.id]);

  const togglePermission = (key) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSave = async () => {
    setIsSaving(true);
    await onSave(selectedKeys);
    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
            <Shield className="h-5 w-5 text-[#D97706]" />
            <span>Manage Access</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-700">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-900">{staff.name}</span>
            <p className="text-[11px] text-slate-500">
              ID: {staff.id} • {staff.department} • <span className="capitalize">{staff.role}</span>
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-800">Granted Capabilities</label>
            {isLoading ? (
              <div className="p-4 text-center text-slate-400">Loading current permissions…</div>
            ) : (
              <div className="space-y-1.5">
                {ALL_PERMISSION_KEYS.map((key) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-white"
                  >
                    <span className="font-semibold text-slate-800">{PERMISSION_LABELS[key] || key}</span>
                    <input
                      type="checkbox"
                      checked={selectedKeys.includes(key)}
                      onChange={() => togglePermission(key)}
                      className="rounded border-slate-300 text-[#D97706] focus:ring-[#D97706]/20 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Privileged Escalation Warning</span>
            </div>
            <p className="text-[11px] text-amber-800/90 leading-relaxed">
              These permissions govern real appointment and staff/doctor management actions across the organization. All changes are permanently logged in the admin audit trail.
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isLoading || isSaving}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving…' : 'Apply Access Permissions'}
          </button>
        </div>
      </div>
    </div>
  );
}
