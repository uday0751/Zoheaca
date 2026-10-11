import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import AddDoctorModal from './components/AddDoctorModal';
import { listHospitalDoctors } from '../../api/hospital';
import { Skeleton } from './components/ui/Skeleton';
import { exportToCsv } from './utils/exportCsv';
import {
  Stethoscope,
  Users,
  UserCheck,
  AlertCircle,
  Calendar,
  Clock,
  Plus,
  Search,
  Building2,
  Award,
  Star,
  Phone,
  Mail,
  CheckCircle2,
  ChevronRight,
  Filter,
  Download,
  ShieldCheck,
  Briefcase,
  IndianRupee,
  X,
  Sparkles,
} from 'lucide-react';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'DR';
}

export default function HospitalDoctors() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState('');
  const [activeSpecialty, setActiveSpecialty] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const docs = await listHospitalDoctors();
      setDoctors(docs || []);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const specialties = useMemo(
    () => Array.from(new Set(doctors.map((d) => d.specialty).filter(Boolean))).sort(),
    [doctors]
  );

  const stats = useMemo(() => {
    const active = doctors.filter((d) => d.status === 'active').length;
    const verified = doctors.filter((d) => d.verified).length;
    const unverified = doctors.filter((d) => !d.verified).length;
    return {
      total: doctors.length,
      active,
      verified,
      unverified,
      specialties: specialties.length,
    };
  }, [doctors, specialties]);

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      const matchesSpecialty = activeSpecialty === 'all' || d.specialty === activeSpecialty;
      if (!matchesSpecialty) return false;

      const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
      if (!matchesStatus) return false;

      if (!q) return true;
      return (
        d.user?.name?.toLowerCase().includes(q) ||
        d.specialty?.toLowerCase().includes(q) ||
        d.clinicName?.toLowerCase().includes(q) ||
        d.qualification?.toLowerCase().includes(q)
      );
    });
  }, [doctors, search, activeSpecialty, statusFilter]);

  // AddDoctorModal already created a real doctor via createHospitalDoctor()
  // — refetch the real roster rather than fabricating a display row with
  // an invented email/phone/qualification/rating.
  const handleDoctorAdded = () => {
    load();
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> On Duty
          </span>
        );
      case 'away':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span> On Leave
          </span>
        );
      case 'inactive':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
            <Clock className="h-3 w-3 text-slate-400" /> Inactive
          </span>
        );
      default:
        return (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 capitalize">
            {status}
          </span>
        );
    }
  };

  return (
    <HospitalLayout activeTitle="Doctors">
      <div className="w-full space-y-6 pb-12">
        {/* Top Header & Quick Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Operations Management</span>
              <span>•</span>
              <span>Medical Staff Roster</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Hospital Doctors & Specialists
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage clinicians affiliated with your facility — duty shifts, specialties, credentials, and OPD rooms.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportToCsv(
                'doctors-roster.csv',
                ['Name', 'Email', 'Specialty', 'Experience (yrs)', 'Consultation Fee'],
                doctors.map((d) => [d.user?.name || '', d.user?.email || '', d.specialty || '', d.experienceYears || '', d.consultationFee || '']),
              )}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" /> Export Roster
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <Plus className="h-4 w-4" /> Add Doctor
            </button>
          </div>
        </div>

        {/* 4 Compact Operational Metric Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Clinicians
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
              <span className="text-[11px] text-slate-500">Active roster</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                On Duty Today
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <UserCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.active}</span>
              <span className="text-[11px] font-medium text-emerald-600">
                {stats.total ? Math.round((stats.active / stats.total) * 100) : 0}% available
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                Verified Credentials
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-purple-900">{stats.verified}</span>
              <span className="text-[11px] text-slate-500">
                {stats.unverified ? `${stats.unverified} in review` : 'All verified'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Specialty Coverage
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Stethoscope className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.specialties}</span>
              <span className="text-[11px] text-slate-500">Clinical departments</span>
            </div>
          </div>
        </div>

        {/* Master Doctor Console Card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Controls Toolbar: Specialty Tabs & Search Filters */}
          <div className="border-b border-slate-200 p-4 space-y-3 bg-slate-50/40">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Specialty Tab Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                <button
                  onClick={() => setActiveSpecialty('all')}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap shadow-2xs ${
                    activeSpecialty === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>All Specialists</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      activeSpecialty === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {doctors.length}
                  </span>
                </button>

                {specialties.map((spec) => {
                  const isActive = activeSpecialty === spec;
                  const count = doctors.filter((d) => d.specialty === spec).length;
                  return (
                    <button
                      key={spec}
                      onClick={() => setActiveSpecialty(spec)}
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all whitespace-nowrap shadow-2xs ${
                        isActive
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span>{spec}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Status Selector & Search Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-emerald-500 transition-colors shadow-2xs"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">On Duty Only</option>
                  <option value="away">On Leave</option>
                  <option value="inactive">Inactive</option>
                </select>

                <div className="relative min-w-[220px]">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    type="search"
                    placeholder="Search doctor, room, qualification…"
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

          {/* Doctors Grid / Cards View */}
          <div className="p-6">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="rounded-2xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-3.5 w-2/3" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="flex h-64 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 mb-3">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">Failed to load the medical staff directory</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">{loadError}</p>
                <button
                  onClick={load}
                  className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Retry
                </button>
              </div>
            ) : filteredDoctors.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
                  <Stethoscope className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">No doctors match this filter</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Try clearing your search query or switching to another department specialty.
                </p>
                <button
                  onClick={() => {
                    setSearch('');
                    setActiveSpecialty('all');
                    setStatusFilter('all');
                  }}
                  className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredDoctors.map((doctor) => {
                  const user = doctor.user || {};
                  return (
                    <div
                      key={doctor._id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-200 hover:shadow-sm transition-all group"
                    >
                      <div>
                        {/* Top Card Header: Avatar, Name, Status */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              {user.avatar ? (
                                <img
                                  src={user.avatar}
                                  alt={user.name}
                                  className="h-12 w-12 rounded-full object-cover border border-slate-200 shadow-2xs"
                                />
                              ) : (
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm border border-emerald-200">
                                  {initials(user.name)}
                                </div>
                              )}
                              {doctor.verified && (
                                <div
                                  className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white shadow-2xs"
                                  title="Verified Board Certification"
                                >
                                  <ShieldCheck className="h-2.5 w-2.5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                                {user.name}
                              </h3>
                              <p className="text-[11px] font-semibold text-emerald-600">
                                {doctor.specialty}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {doctor.experienceYears || 8} yrs exp
                              </p>
                            </div>
                          </div>
                          {getStatusBadge(doctor.status)}
                        </div>

                        {/* Qualifications & OPD Location */}
                        <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                          <p className="text-[11px] text-slate-500 font-medium line-clamp-1">
                            {doctor.qualification || 'MBBS, MD'}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-700">
                            <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold">{doctor.clinicName || 'Room OPD-101'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{doctor.workingHours || '09:00 AM - 03:00 PM'}</span>
                          </div>
                        </div>

                        {/* Bio snippet */}
                        {doctor.bio && (
                          <p className="mt-2.5 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                            {doctor.bio}
                          </p>
                        )}
                      </div>

                      {/* Card Footer: Fee & Action Buttons */}
                      <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                            Consult Fee
                          </span>
                          <p className="text-sm font-bold text-slate-900">
                            ₹{doctor.consultationFee || 800}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/hospital/doctors/${doctor._id}`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                          >
                            Profile <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer stats summary */}
          <div className="border-t border-slate-200 px-6 py-3 bg-slate-50/40 text-xs text-slate-500 flex items-center justify-between">
            <span>
              Showing <strong className="text-slate-700">{filteredDoctors.length}</strong> of{' '}
              <strong className="text-slate-700">{doctors.length}</strong> doctors on roster
            </span>
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Zoheaca Certified Medical Staff
            </span>
          </div>
        </div>
      </div>

      {/* Add Doctor Modal */}
      <AddDoctorModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onDoctorAdded={handleDoctorAdded}
      />
    </HospitalLayout>
  );
}
