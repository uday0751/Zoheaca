import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import AdminEmptyState from './components/AdminEmptyState';
import AdminLoadingState from './components/AdminLoadingState';
import {
  ShieldAlert,
  Search,
  CheckCircle2,
  Shield,
  Layers,
  Check,
  AlertTriangle,
  X,
  Eye,
  History,
  UserCheck,
  Clock,
  ArrowRight,
  Download,
  Users,
  Key,
} from 'lucide-react';
import {
  listUsers,
  getUserDetail,
  updateStaffPermissions,
  listAdminAuditLogs,
  ALL_PERMISSION_KEYS,
} from '../../api/adminPg';

// The real PostgreSQL backend has no "custom named role" concept — a
// staff account's capabilities are a flat set of these 6 permission keys
// (backend/src/pg/utils/permissions.js), assigned per individual account
// via PATCH /admin/users/:id/permissions. There is also no access-review
// workflow and no separate "access activity" log distinct from the real
// admin audit trail. This page used to invent all four; it now shows only
// what the backend actually has, using the same real staff-row mapping
// and Manage-Access flow already proven correct in AdminStaff.jsx.
const PERMISSION_LABELS = {
  assign_doctor: 'Assign Doctors to Appointments',
  accept_appointment: 'Accept Appointments',
  reject_appointment: 'Reject Appointments',
  block_appointment: 'Block Appointments',
  manage_staff: 'Manage Staff',
  manage_doctors: 'Manage Doctors',
};
const PERMISSION_DESCRIPTIONS = {
  assign_doctor: 'Assign a doctor to a pending appointment request.',
  accept_appointment: 'Accept a pending or assigned appointment for the organization.',
  reject_appointment: 'Reject a pending or assigned appointment.',
  block_appointment: 'Block a flagged or duplicate booking.',
  manage_staff: "Add staff members and edit each other's granted permissions.",
  manage_doctors: "Add doctors to the organization and edit the roster listing.",
};
const STAFF_ROLES = ['receptionist', 'coordinator', 'manager', 'nurse'];

function mapUserToStaffRow(user) {
  const initials = (user.name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const membership = user.organizationMemberships?.[0];
  return {
    id: user.id,
    name: user.name,
    initials,
    email: user.email,
    staffRole: membership?.staffRole || 'unassigned',
    organizationName: membership?.organization?.name || 'Unaffiliated',
    status: user.accountStatus === 'blocked' ? 'Suspended' : 'Active',
  };
}

function getStaffRoleBadge(role) {
  switch (role) {
    case 'manager':
      return 'bg-purple-50 text-purple-800 border-purple-200';
    case 'coordinator':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'nurse':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'receptionist':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export default function AdminRoles() {
  const [activeTab, setActiveTab] = useState('staff'); // staff | matrix | reviews | activity

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [recentChangeCount, setRecentChangeCount] = useState(null);

  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  useEffect(() => {
    setLoading(true);
    setLoadError(null);
    listUsers({ role: 'staff' })
      .then((data) => setStaff((data.users || []).map(mapUserToStaffRow)))
      .catch((err) => setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setLoading(false));
    listAdminAuditLogs({ actions: 'update_staff_permissions', limit: 1 })
      .then((data) => setRecentChangeCount(data.total ?? 0))
      .catch(() => setRecentChangeCount(null));
  }, []);

  // ── Tab 1 & 2 filters ──
  const [staffSearch, setStaffSearch] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('All');

  const filteredStaff = staff.filter((s) => {
    const q = staffSearch.toLowerCase();
    const matchSearch =
      s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || s.organizationName.toLowerCase().includes(q);
    const matchRole = staffRoleFilter === 'All' || s.staffRole === staffRoleFilter;
    return matchSearch && matchRole;
  });

  // ── Permission matrix: needs each staff member's real granted keys,
  // which listUsers doesn't return — fetched lazily the first time this
  // tab is opened, one real getUserDetail call per row, cached by id. ──
  const [matrixPermissions, setMatrixPermissions] = useState({});
  const [matrixLoading, setMatrixLoading] = useState(false);
  const [matrixError, setMatrixError] = useState(null);
  const [matrixLoaded, setMatrixLoaded] = useState(false);

  useEffect(() => {
    if (activeTab !== 'matrix' || matrixLoaded || staff.length === 0) return;
    setMatrixLoading(true);
    setMatrixError(null);
    Promise.all(staff.map((s) => getUserDetail(s.id).then((d) => [s.id, d.permissions || []])))
      .then((pairs) => {
        setMatrixPermissions(Object.fromEntries(pairs));
        setMatrixLoaded(true);
      })
      .catch((err) => setMatrixError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setMatrixLoading(false));
  }, [activeTab, staff, matrixLoaded]);

  // ── Access drawer: the one real, fully-functional write on this page ──
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [isAccessDrawerOpen, setIsAccessDrawerOpen] = useState(false);
  const [editingKeys, setEditingKeys] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const openAccessDrawer = (row) => {
    setSelectedStaff(row);
    setIsAccessDrawerOpen(true);
    setDrawerLoading(true);
    getUserDetail(row.id)
      .then((detail) => setEditingKeys(detail.permissions || []))
      .catch(() => setEditingKeys([]))
      .finally(() => setDrawerLoading(false));
  };

  const togglePermission = (key) => {
    setEditingKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSavePermissions = async () => {
    if (!selectedStaff) return;
    setSaving(true);
    try {
      await updateStaffPermissions(selectedStaff.id, editingKeys);
      setMatrixPermissions((prev) => ({ ...prev, [selectedStaff.id]: editingKeys }));
      setRecentChangeCount((prev) => (typeof prev === 'number' ? prev + 1 : prev));
      showToast(`Permissions updated for ${selectedStaff.name}.`);
      setIsAccessDrawerOpen(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update permissions.');
    } finally {
      setSaving(false);
    }
  };

  // ── Permission-change activity: the real admin audit trail, filtered
  // to permission-grant events — not a separate fabricated log. ──
  const [activity, setActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState(null);
  const [activitySearch, setActivitySearch] = useState('');
  const [selectedActivityItem, setSelectedActivityItem] = useState(null);
  const [activityLoaded, setActivityLoaded] = useState(false);

  useEffect(() => {
    if (activeTab !== 'activity' || activityLoaded) return;
    setActivityLoading(true);
    setActivityError(null);
    listAdminAuditLogs({ actions: 'update_staff_permissions', limit: 50 })
      .then((data) => {
        setActivity(data.logs || []);
        setActivityLoaded(true);
      })
      .catch((err) => setActivityError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setActivityLoading(false));
  }, [activeTab, activityLoaded]);

  const filteredActivity = activity.filter((a) => {
    const q = activitySearch.toLowerCase();
    return (a.description || '').toLowerCase().includes(q) || (a.admin?.name || '').toLowerCase().includes(q);
  });

  const handleExportActivity = () => {
    const headers = ['ID', 'Timestamp', 'Admin', 'Description'];
    const rows = filteredActivity.map((a) => [
      a.id,
      `"${new Date(a.createdAt).toLocaleString()}"`,
      `"${a.admin?.name || 'System'}"`,
      `"${(a.description || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `zoheaca_permission_activity_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AdminLayout activeTitle="Roles & Permissions">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="h-4 w-4 text-[#D97706]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-4 pb-12">
        {/* ── 1. Page Header ── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Roles &amp; Permissions
                </h1>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  {staff.length} Staff Accounts
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage what each staff account can do across appointments, doctors, and staffing.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('activity')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-all"
            >
              <History className="h-4 w-4 text-slate-500" />
              <span>View Permission Activity</span>
            </button>
          </div>
        </div>

        {/* ── 2. Summary KPI Cards ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Staff Accounts</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-[#D97706]">
                <Users className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">{staff.length}</div>
            <div className="text-[10px] font-bold text-amber-700 mt-0.5">Across all organizations</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">By Staff Role</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <Layers className="h-3 w-3" />
              </span>
            </div>
            <div className="text-[11px] font-bold text-slate-800 mt-1.5 leading-relaxed">
              {STAFF_ROLES.map((r) => `${staff.filter((s) => s.staffRole === r).length} ${r}`).join(' · ')}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Permission Scopes</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Key className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">{ALL_PERMISSION_KEYS.length} Scopes</div>
            <div className="text-[10px] font-bold text-amber-700 mt-0.5">Appointment &amp; roster management</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Permission Changes</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-50 text-purple-700">
                <History className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {recentChangeCount === null ? '—' : recentChangeCount}
            </div>
            <div className="text-[10px] font-bold text-purple-700 mt-0.5">Logged in the admin audit trail</div>
          </div>
        </div>

        {/* ── 3. Main Navigation Tabs ── */}
        <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          {[
            { id: 'staff', label: 'Staff Access', icon: Shield, count: staff.length },
            { id: 'matrix', label: 'Permission Matrix', icon: Layers },
            { id: 'reviews', label: 'Access Reviews', icon: UserCheck },
            { id: 'activity', label: 'Permission Activity', icon: History, count: recentChangeCount ?? undefined },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isActive ? 'bg-[#D97706] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── TAB 1: STAFF ACCESS ── */}
        {activeTab === 'staff' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search staff by name, email, or organization..."
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
              <select
                value={staffRoleFilter}
                onChange={(e) => setStaffRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none font-medium"
              >
                <option value="All">All Staff Roles</option>
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r} className="capitalize">{r}</option>
                ))}
              </select>
            </div>

            {loading ? (
              <AdminLoadingState message="Loading staff accounts..." />
            ) : loadError ? (
              <AdminEmptyState icon={AlertTriangle} title="Could not load staff accounts" description={loadError} />
            ) : filteredStaff.length === 0 ? (
              <AdminEmptyState title="No staff match this filter" description="Try a different search term or staff role." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredStaff.map((row) => (
                  <div
                    key={row.id}
                    className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-xs flex flex-col justify-between hover:border-amber-200 hover:shadow-md transition-all text-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] font-extrabold text-xs border border-amber-100">
                            {row.initials}
                          </span>
                          <div>
                            <h3 className="font-extrabold text-slate-900 text-sm">{row.name}</h3>
                            <span className="text-[10px] text-slate-400">{row.email}</span>
                          </div>
                        </div>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold border capitalize ${getStaffRoleBadge(row.staffRole)}`}>
                          {row.staffRole}
                        </span>
                      </div>

                      <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Organization</div>
                        <div className="text-xs font-bold text-slate-800 mt-0.5">{row.organizationName}</div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold ${row.status === 'Active' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                        {row.status}
                      </span>
                      <button
                        onClick={() => openAccessDrawer(row)}
                        className="font-bold text-[#D97706] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Manage Permissions</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: PERMISSION MATRIX ── */}
        {activeTab === 'matrix' && (
          <div className="space-y-3">
            {matrixLoading ? (
              <div className="p-12 text-center text-xs text-slate-500">Loading real permission grants for {staff.length} staff accounts&hellip;</div>
            ) : matrixError ? (
              <AdminEmptyState icon={AlertTriangle} title="Could not load the permission matrix" description={matrixError} />
            ) : staff.length === 0 ? (
              <AdminEmptyState title="No staff accounts yet" description="The permission matrix has nothing to show until a staff account exists." />
            ) : (
              <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60 sticky top-0">
                        <th className="py-3 px-3.5 rounded-l-xl w-52 bg-slate-50">Staff Member</th>
                        {ALL_PERMISSION_KEYS.map((key) => (
                          <th key={key} className="py-3 px-2.5 text-center min-w-[110px]">
                            {PERMISSION_LABELS[key]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staff.map((row) => {
                        const granted = matrixPermissions[row.id] || [];
                        return (
                          <tr key={row.id} className="hover:bg-amber-50/20 transition-colors">
                            <td className="py-3 px-3.5 font-bold text-slate-900 bg-white sticky left-0 z-10 whitespace-nowrap shadow-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span>{row.name}</span>
                                <span className="text-[8px] font-black uppercase px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 capitalize">
                                  {row.staffRole}
                                </span>
                              </div>
                            </td>
                            {ALL_PERMISSION_KEYS.map((key) => {
                              const hasAccess = granted.includes(key);
                              return (
                                <td key={key} className="py-3 px-2.5 text-center">
                                  {hasAccess ? (
                                    <span
                                      onClick={() => openAccessDrawer(row)}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-[#D97706] border border-amber-200 mx-auto cursor-pointer hover:scale-110 transition-transform"
                                      title={`Granted: ${PERMISSION_LABELS[key]} — click to edit`}
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                    </span>
                                  ) : (
                                    <span
                                      onClick={() => openAccessDrawer(row)}
                                      className="inline-block h-1.5 w-1.5 rounded-full bg-slate-200 mx-auto cursor-pointer"
                                      title="Not granted — click to edit"
                                    />
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: ACCESS REVIEWS (honest — no backend workflow exists) ── */}
        {activeTab === 'reviews' && (
          <AdminEmptyState
            icon={UserCheck}
            title="Access reviews aren't available yet"
            description="There is no periodic access-review workflow in the PostgreSQL backend. Permissions can be edited directly from Staff Access, and every change is recorded in Permission Activity below."
            actionLabel="Go to Staff Access"
            onAction={() => setActiveTab('staff')}
          />
        )}

        {/* ── TAB 4: PERMISSION ACTIVITY (real admin audit trail, filtered) ── */}
        {activeTab === 'activity' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by admin or description..."
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>
              <button
                onClick={handleExportActivity}
                disabled={filteredActivity.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                <span>Export CSV</span>
              </button>
            </div>

            {activityLoading ? (
              <div className="p-12 text-center text-xs text-slate-500">Loading permission activity&hellip;</div>
            ) : activityError ? (
              <AdminEmptyState icon={AlertTriangle} title="Could not load permission activity" description={activityError} />
            ) : filteredActivity.length === 0 ? (
              <AdminEmptyState title="No permission changes yet" description="Permission grants and revocations will appear here as soon as one is made." />
            ) : (
              <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                        <th className="py-3 px-3.5 rounded-l-xl">Timestamp &amp; Admin</th>
                        <th className="py-3 px-3">Description</th>
                        <th className="py-3 px-3.5 text-right rounded-r-xl">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredActivity.map((log) => (
                        <tr key={log.id} className="hover:bg-amber-50/20 transition-colors">
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <div className="font-bold text-slate-900 text-xs">{log.admin?.name || 'System'}</div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {new Date(log.createdAt).toLocaleString()}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-700">{log.description}</td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            <button
                              onClick={() => setSelectedActivityItem(log)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#D97706] hover:bg-amber-50"
                              title="Inspect change"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── DRAWER: MANAGE PERMISSIONS (real, persists via updateStaffPermissions) ── */}
        {isAccessDrawerOpen && selectedStaff && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col text-xs overflow-hidden animate-in slide-in-from-right duration-200">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                    <Shield className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">{selectedStaff.name}</h3>
                    <span className="text-[10px] text-slate-400">{selectedStaff.email} &middot; {selectedStaff.organizationName}</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsAccessDrawerOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                <div className="font-bold text-slate-900 text-xs">Granted Capabilities</div>
                {drawerLoading ? (
                  <div className="p-6 text-center text-slate-400">Loading current permissions&hellip;</div>
                ) : (
                  ALL_PERMISSION_KEYS.map((key) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-white"
                    >
                      <div>
                        <div className="font-bold text-slate-800">{PERMISSION_LABELS[key]}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{PERMISSION_DESCRIPTIONS[key]}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={editingKeys.includes(key)}
                        onChange={() => togglePermission(key)}
                        className="h-4 w-4 accent-[#D97706] rounded cursor-pointer shrink-0"
                      />
                    </label>
                  ))
                )}

                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Real, Logged Change</span>
                  </div>
                  <p className="text-[11px] text-amber-800/90 leading-relaxed">
                    Saving here immediately updates this account's real permissions in PostgreSQL and is recorded in the admin audit trail.
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-2">
                <button
                  onClick={() => setIsAccessDrawerOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSavePermissions}
                  disabled={saving || drawerLoading}
                  className="px-4 py-2 rounded-xl bg-[#D97706] font-bold text-white shadow-xs hover:bg-[#B45309] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Permissions'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL: PERMISSION CHANGE DETAIL ── */}
        {selectedActivityItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">Permission Change</h3>
                <button onClick={() => setSelectedActivityItem(null)} className="p-1 rounded text-slate-400 hover:text-slate-700">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-[11px]">
                <div>Admin: <strong>{selectedActivityItem.admin?.name || 'System'}</strong></div>
                <div>Timestamp: <span className="text-slate-500">{new Date(selectedActivityItem.createdAt).toLocaleString()}</span></div>
                <div>Description: <span className="text-slate-700">{selectedActivityItem.description}</span></div>
              </div>

              {selectedActivityItem.metadata?.permissionKeys && (
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-1 text-[11px]">
                  <div className="font-bold text-amber-900">Resulting Granted Scopes:</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedActivityItem.metadata.permissionKeys.length === 0 ? (
                      <span className="text-slate-500">None (all permissions revoked)</span>
                    ) : (
                      selectedActivityItem.metadata.permissionKeys.map((k) => (
                        <span key={k} className="bg-white text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                          {PERMISSION_LABELS[k] || k}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedActivityItem(null)}
                  className="px-4 py-1.5 rounded-xl bg-[#D97706] text-white font-bold"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
