import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import {
  listHospitalDepartments,
  createHospitalDepartment,
  setHospitalDepartmentActive,
  listHospitalDoctors,
} from '../../api/hospital';
import EmptyState from './components/ui/EmptyState';
import { CardSkeletonRow } from './components/ui/Skeleton';
import {
  Building2,
  Stethoscope,
  Plus,
  Search,
  ChevronRight,
  SlidersHorizontal,
  X,
  Ban,
  RotateCcw,
} from 'lucide-react';

export default function HospitalDepartments() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [doctorCounts, setDoctorCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('active');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const [newDeptForm, setNewDeptForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [depts, doctors] = await Promise.all([listHospitalDepartments(), listHospitalDoctors()]);
      setDepartments(depts || []);
      const counts = {};
      (doctors || []).forEach((d) => {
        if (d.departmentId) counts[d.departmentId] = (counts[d.departmentId] || 0) + 1;
      });
      setDoctorCounts(counts);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setDepartments([]);
      setDoctorCounts({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const totalDoctorsAssigned = useMemo(
    () => Object.values(doctorCounts).reduce((sum, n) => sum + n, 0),
    [doctorCounts]
  );

  const filteredDepartments = useMemo(() => {
    let result = departments.filter((dept) => {
      if (activeTab === 'active' && !dept.active) return false;
      if (activeTab === 'inactive' && dept.active) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return dept.name.toLowerCase().includes(q) || (dept.description || '').toLowerCase().includes(q);
      }
      return true;
    });

    result.sort((a, b) => {
      if (sortBy === 'doctors') return (doctorCounts[b._id] || 0) - (doctorCounts[a._id] || 0);
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

    return result;
  }, [departments, activeTab, search, sortBy, doctorCounts]);

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    if (!newDeptForm.name.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      await createHospitalDepartment({ name: newDeptForm.name.trim(), description: newDeptForm.description });
      setIsAddModalOpen(false);
      setNewDeptForm({ name: '', description: '' });
      await load();
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Could not create this department.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (dept) => {
    setActionError(null);
    setSavingId(dept._id);
    try {
      await setHospitalDepartmentActive(dept._id, !dept.active);
      await load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update this department.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <HospitalLayout activeTitle="Departments">
      <div className="w-full space-y-6 pb-12">
        {/* Top Header & Direct Action */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Operations Management</span>
              <span>•</span>
              <span>Specialty Units</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Departments & Clinical Units
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage your organization's real department directory and clinician assignments.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <Plus className="h-4 w-4" /> Add Department
            </button>
          </div>
        </div>

        {/* KPI Cards — only what's genuinely real */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Departments
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Building2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{departments.filter((d) => d.active).length}</span>
              <span className="text-[11px] text-slate-500">active · {departments.filter((d) => !d.active).length} inactive</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Clinicians Assigned
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Stethoscope className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{totalDoctorsAssigned}</span>
              <span className="text-[11px] text-slate-500">across all departments</span>
            </div>
          </div>
        </div>

        {actionError && (
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Filters & Search Toolbar */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs p-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              {[
                { key: 'active', label: 'Active', count: departments.filter((d) => d.active).length },
                { key: 'inactive', label: 'Inactive', count: departments.filter((d) => !d.active).length },
                { key: 'all', label: 'All', count: departments.length },
              ].map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap shadow-2xs ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Sort by:</span>
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-emerald-500 transition-colors shadow-2xs"
              >
                <option value="name">Alphabetical</option>
                <option value="doctors">Most Clinicians</option>
              </select>

              <div className="relative min-w-[220px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  type="search"
                  placeholder="Search department…"
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-500 shadow-2xs"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Departments Cards Grid */}
        {loading ? (
          <CardSkeletonRow count={4} />
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState icon={Building2} tone="error" title="Unable to load departments" description={loadError} />
          </div>
        ) : filteredDepartments.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState
              icon={Building2}
              title={departments.length === 0 ? 'No departments configured yet' : 'No departments match this filter'}
              description={departments.length === 0 ? 'Create departments to organize your doctors and specialties.' : 'Try a different search or filter.'}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-2">
            {filteredDepartments.map((dept) => (
              <div
                key={dept._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-200 hover:shadow-sm transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                        {dept.name}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        dept.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {dept.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {dept.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-center">
                    <div className="rounded-lg bg-slate-50 p-2">
                      <span className="text-[10px] font-bold uppercase text-slate-400">Clinicians Assigned</span>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">{doctorCounts[dept._id] || 0}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    onClick={() => navigate('/hospital/doctors')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
                  >
                    <Stethoscope className="h-3 w-3 text-slate-500" /> Doctors <ChevronRight className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => handleToggleActive(dept)}
                    disabled={savingId === dept._id}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors disabled:opacity-50"
                  >
                    {dept.active ? (
                      <>
                        <Ban className="h-3 w-3 text-slate-500" /> Deactivate
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3 w-3 text-slate-500" /> Reactivate
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Department Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Add Department</h3>
                  <p className="text-[11px] text-slate-500">Create a new department for your organization</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddDepartment} className="p-5 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Department Name</label>
                <input
                  required
                  value={newDeptForm.name}
                  onChange={(e) => setNewDeptForm({ ...newDeptForm, name: e.target.value })}
                  placeholder="e.g. Pulmonology & Chest Medicine"
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={newDeptForm.description}
                  onChange={(e) => setNewDeptForm({ ...newDeptForm, description: e.target.value })}
                  placeholder="Primary clinical indications and services offered by this department…"
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {createError && <p className="text-red-600 font-medium">{createError}</p>}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={creating}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs disabled:opacity-60"
                >
                  {creating ? 'Creating…' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </HospitalLayout>
  );
}
