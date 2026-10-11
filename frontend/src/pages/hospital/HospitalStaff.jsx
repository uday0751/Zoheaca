import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import {
  Users,
  ShieldCheck,
  Plus,
  Search,
  Filter,
  DoorOpen,
  HeartPulse,
  Building2,
  Clock,
  CheckCircle2,
  Mail,
  Phone,
  Key,
  UserPlus,
  Eye,
  MoreVertical,
  Activity,
  SlidersHorizontal,
  Lock,
} from 'lucide-react';

import { listHospitalStaff } from '../../api/hospital';
import { STAFF_ROLES, ROLE_META, PERMISSIONS } from '../../constants/staffRoles';

import StaffDetailDrawer from './components/StaffDetailDrawer';
import AddStaffQuickModal from './components/AddStaffQuickModal';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';

export default function HospitalStaff() {
  const navigate = useNavigate();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [selectedRole, setSelectedRole] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [addStaffOpen, setAddStaffOpen] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const staff = await listHospitalStaff();
      setStaffList(staff || []);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setStaffList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleStaffAdded = (newStaff) => {
    showToast(`Staff member ${newStaff.user?.name || ''} created successfully.`);
    load();
  };

  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const user = s.user || {};
      if (selectedRole !== 'All' && s.staffRole !== selectedRole) return false;
      if (statusFilter !== 'All' && user.accountStatus !== statusFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = (user.name || '').toLowerCase().includes(q);
        const matchEmail = (user.email || '').toLowerCase().includes(q);
        const matchPhone = (user.phone || '').toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchPhone) return false;
      }
      return true;
    });
  }, [staffList, selectedRole, statusFilter, searchQuery]);

  const activeCount = staffList.filter((s) => s.user?.accountStatus === 'active').length;

  return (
    <HospitalLayout activeTitle="Staff & Access Control">
      
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="h-4 w-4 text-[#0FA87A]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-6 pb-12">
        
        {/* ── 1. Top Header & Toolbar ── */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-200 shadow-xs">
                <Users className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Staff & Access Control
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                RBAC Security Active
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Manage front-desk coordinators, ward nursing leads, and administrative role-based access permissions.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <button
              onClick={() => navigate('/hospital/activity-logs')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition"
            >
              <Activity className="h-3.5 w-3.5 text-slate-500" />
              <span>Audit Access Logs</span>
            </button>

            <button
              onClick={() => setAddStaffOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-sm hover:shadow-md transition active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Staff Member</span>
            </button>
          </div>
        </div>

        {/* ── 2. Executive Staff KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* KPI 1: Total Staff */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all group">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Enrolled Staff</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#0FA87A] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight font-mono">
                {staffList.length}
              </span>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                {staffList.length ? `${Math.round((activeCount / staffList.length) * 100)}% Active` : '—'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Across this organization</p>
          </div>

          {/* KPI 2: Active Accounts */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all group">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Accounts</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight font-mono">
                {activeCount}
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                of {staffList.length}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Based on account status</p>
          </div>

          {/* KPI 3: Roles & Permissions */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-purple-300 transition-all group">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">RBAC Role Categories</span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Key className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight font-mono">
                {STAFF_ROLES.length} Roles
              </span>
              <span className="text-xs font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                {PERMISSIONS.length} Permissions
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Strict departmental privilege separation</p>
          </div>

          {/* KPI 4: Permission Control */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all group">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Permission Control</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                Admin-Managed
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Granted via the platform admin console</p>
          </div>

        </div>

        {/* ── 3. Role Overview Badges Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {STAFF_ROLES.map((role) => {
            const meta = ROLE_META[role] || { label: role, description: '' };
            const isSelected = selectedRole === role;
            const staffInRole = staffList.filter((s) => s.staffRole === role);
            const activeInRole = staffInRole.filter((s) => s.user?.accountStatus === 'active').length;

            return (
              <div
                key={role}
                onClick={() => setSelectedRole(isSelected ? 'All' : role)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer shadow-xs ${
                  isSelected
                    ? 'border-[#0FA87A] bg-emerald-50/40 shadow-sm ring-2 ring-[#0FA87A]/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#0FA87A]" />
                    <h3 className="font-bold text-slate-900 text-xs">{meta.label}</h3>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                    {staffInRole.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                  {meta.description}
                </p>
                <div className="flex justify-between items-center text-[10.5px] pt-2 mt-2 border-t border-slate-100 text-slate-500">
                  <span>{activeInRole} active</span>
                  <span className="text-[#0FA87A] font-bold">
                    {isSelected ? '✓ Filtering' : 'Click to filter'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── 4. Tabs & Search / Filter Controls ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
          
          {/* Role Tabs */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'All', label: 'All Staff Members', count: staffList.length },
                ...STAFF_ROLES.map((role) => ({
                  id: role,
                  label: ROLE_META[role]?.label || role,
                  count: staffList.filter((s) => s.staffRole === role).length,
                })),
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedRole(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    selectedRole === tab.id
                      ? 'bg-[#0FA87A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      selectedRole === tab.id ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400 font-medium">
              Showing <span className="font-bold text-slate-700">{filteredStaff.length}</span> staff members
            </div>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            
            {/* Search Input */}
            <div className="relative w-full sm:w-96">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, or phone..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:border-[#0FA87A] focus:bg-white focus:outline-none transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  ×
                </button>
              )}
            </div>

            {/* Account Status Dropdown */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-semibold focus:border-[#0FA87A] focus:outline-none"
              >
                <option value="All">All Account Statuses</option>
                <option value="active">🟢 Active</option>
                <option value="restricted">🟡 Restricted</option>
                <option value="blocked">⚪ Blocked</option>
              </select>
            </div>

          </div>

        </div>

        {/* ── 5. Staff Directory Table ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Employee & Role</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 text-center">Privileges</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr><td colSpan="6"><TableSkeleton rows={5} cols={6} /></td></tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan="6">
                      <EmptyState
                        icon={Users}
                        tone="error"
                        title="Unable to load staff"
                        description={loadError}
                        action={<button onClick={load} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
                      />
                    </td>
                  </tr>
                ) : filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <EmptyState
                        icon={Users}
                        title={staffList.length === 0 ? 'No staff members yet' : 'No staff members found'}
                        description={staffList.length === 0 ? 'Staff you add to your organization will appear here.' : 'Try a different search or filter.'}
                        action={staffList.length > 0 ? (
                          <button
                            onClick={() => { setSearchQuery(''); setSelectedRole('All'); setStatusFilter('All'); }}
                            className="text-xs font-semibold text-emerald-600 hover:text-emerald-800"
                          >
                            Reset all filters
                          </button>
                        ) : undefined}
                      />
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((s) => {
                    const user = s.user || {};
                    const isActive = user.accountStatus === 'active';
                    const meta = ROLE_META[s.staffRole] || { label: s.staffRole };

                    return (
                      <tr
                        key={s._id}
                        onClick={() => {
                          setSelectedStaff(s);
                          setDetailDrawerOpen(true);
                        }}
                        className="hover:bg-slate-50/80 transition cursor-pointer group"
                      >
                        {/* Employee Name & Role */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-xs bg-[#0FA87A]">
                              {(user.name || '?').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 group-hover:text-[#0FA87A] transition">
                                {user.name}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {meta.label}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                          <div>{user.email}</div>
                          <div className="text-slate-400">{user.phone}</div>
                        </td>

                        {/* Joined */}
                        <td className="py-3.5 px-4 text-slate-700">
                          {s.createdAt ? new Date(s.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                        </td>

                        {/* Permissions chip */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                            <Key className="h-3 w-3" />
                            {s.permissions?.length || 0} Perms
                          </span>
                        </td>

                        {/* Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            {user.accountStatus || 'unknown'}
                          </span>
                        </td>

                        {/* Row Actions */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedStaff(s);
                                setDetailDrawerOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              title="View Staff Profile"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedStaff(s);
                                setDetailDrawerOpen(true);
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition"
                              title="View Privileges"
                            >
                              View
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 gap-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Roster:</span>
              <span className="text-emerald-700 font-bold">
                {activeCount} Active
              </span>
              <span>•</span>
              <span className="text-slate-500">
                {staffList.length - activeCount} Inactive
              </span>
            </div>
            <div className="text-slate-400 text-[11px]">
              RBAC Role-Based Access Control Verified by Hospital IT Security
            </div>
          </div>
        </div>

      </div>

      {/* ── Modals & Drawers ── */}
      <StaffDetailDrawer
        staff={selectedStaff}
        isOpen={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
      />

      <AddStaffQuickModal
        isOpen={addStaffOpen}
        onClose={() => setAddStaffOpen(false)}
        onStaffAdded={handleStaffAdded}
      />

    </HospitalLayout>
  );
}
