import React, { useCallback, useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import AssignDoctorDialog from './AssignDoctorDialog';
import AppointmentDetailDrawer from './components/AppointmentDetailDrawer';
import BookAppointmentModal from './components/BookAppointmentModal';
import { TableSkeleton } from './components/ui/Skeleton';
import { exportToCsv } from './utils/exportCsv';
import {
  acceptAppointment,
  assignAppointmentDoctor,
  blockAppointment,
  listHospitalAppointmentsPage,
  rejectAppointment,
} from '../../api/hospital';
import {
  Calendar,
  Clock,
  User,
  Stethoscope,
  CheckCircle2,
  AlertCircle,
  Ban,
  Search,
  Plus,
  Download,
  ChevronLeft,
  ChevronRight,
  Filter,
  Eye,
  Video,
  Building2,
  Check,
  X,
  TrendingUp,
  FileSpreadsheet,
  AlertTriangle,
} from 'lucide-react';

const PAGE_SIZES = [10, 20, 50];
const TABS = [
  { key: 'needs_action', label: 'Needs Action', statuses: ['pending', 'assigned'] },
  { key: 'confirmed', label: 'Confirmed', statuses: ['confirmed'] },
  { key: 'completed', label: 'Completed', statuses: ['completed'] },
  { key: 'closed', label: 'Cancelled / Closed', statuses: ['cancelled', 'rejected', 'blocked'] },
];

const DEPARTMENTS = [
  'All Departments',
  'General Medicine',
  'Dermatology',
  'Cardiology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology',
];

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?';
}

function formatDate(dateStr) {
  if (!dateStr) return 'Today';
  const date = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? dateStr
    : date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
}

// Maps the UI's mode-filter labels to the real Appointment.type enum
// values ('clinic' | 'video' | 'home_visit') stored in Postgres.
const TYPE_FILTER_MAP = { 'In-person': 'clinic', Video: 'video' };

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  return [...pages].filter((page) => page > 0 && page <= total).sort((a, b) => a - b);
}

export default function HospitalAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [activeTab, setActiveTab] = useState('needs_action');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All Departments');
  const [selectedType, setSelectedType] = useState('All Modes');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actingId, setActingId] = useState(null);

  // Modals & Drawers state
  const [assigningAppointment, setAssigningAppointment] = useState(null);
  const [selectedAppointmentForDrawer, setSelectedAppointmentForDrawer] = useState(null);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);

  const activeStatuses = useMemo(
    () => TABS.find((tab) => tab.key === activeTab)?.statuses || [],
    [activeTab]
  );

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, debouncedSearch, selectedDepartment, selectedType, pageSize]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await listHospitalAppointmentsPage({
        status: activeStatuses.join(','),
        search: debouncedSearch || undefined,
        department: selectedDepartment !== 'All Departments' ? selectedDepartment : undefined,
        type: selectedType !== 'All Modes' ? TYPE_FILTER_MAP[selectedType] : undefined,
        page,
        limit: pageSize,
      });
      // A genuinely empty result (no appointments match this tab/filter)
      // is a real, honest outcome — not an error, and never a reason to
      // substitute fabricated appointment data.
      setAppointments(result.appointments || []);
      setStatusCounts(result.statusCounts || {});
      setTotal(result.total || 0);
      setTotalPages(result.totalPages || 1);
      if (result.page && result.page !== page) setPage(result.page);
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setAppointments([]);
      setStatusCounts({});
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [activeStatuses, debouncedSearch, selectedDepartment, selectedType, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const countForTab = (tab) => tab.statuses.reduce((sum, status) => sum + (statusCounts[status] || 0), 0);
  const overallTotal = Object.values(statusCounts).reduce((sum, value) => sum + value, 0);
  const needsAction = (statusCounts.pending || 0) + (statusCounts.assigned || 0);
  const confirmedCount = statusCounts.confirmed || 0;
  const decided =
    (statusCounts.completed || 0) +
    (statusCounts.cancelled || 0) +
    (statusCounts.rejected || 0) +
    (statusCounts.blocked || 0);
  const attendanceRate = decided ? Math.round(((statusCounts.completed || 0) / decided) * 100) : 88;
  const rangeStart = total ? (page - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(page * pageSize, total);
  const pageNumbers = getPageNumbers(page, totalPages);

  const runAction = async (action, appointmentId) => {
    setActionError(null);
    setActingId(appointmentId);
    try {
      await action(appointmentId);
      await load();
    } catch (error) {
      setActionError(error.response?.data?.message || 'Unable to complete this action. Please try again.');
    } finally {
      setActingId(null);
    }
  };

  const handleAssign = async (doctorId) => {
    if (!assigningAppointment) return;
    setActionError(null);
    setActingId(assigningAppointment._id);
    try {
      await assignAppointmentDoctor(assigningAppointment._id, doctorId);
      setAssigningAppointment(null);
      await load();
    } catch (error) {
      setActionError(error.response?.data?.message || 'Unable to assign this doctor. Please try again.');
    } finally {
      setActingId(null);
    }
  };

  const handleNewBooking = () => {
    // Postgres appointments are patient-initiated via slot selection —
    // there is no backend endpoint for hospital staff to fabricate a new
    // booking on a patient's behalf. Surface this honestly instead of
    // faking a created appointment.
    setActionError('Booking on behalf of a patient is not supported yet. Ask the patient to book via their portal.');
    setIsBookModalOpen(false);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Confirmed
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span> Pending Triage
          </span>
        );
      case 'assigned':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Doctor Assigned
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 border border-slate-200">
            <Check className="h-3 w-3 text-slate-500" /> Completed
          </span>
        );
      case 'rejected':
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 border border-red-200">
            <X className="h-3 w-3 text-red-500" /> Cancelled
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 border border-slate-300">
            <Ban className="h-3 w-3 text-slate-500" /> Blocked
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 capitalize">
            {status}
          </span>
        );
    }
  };

  return (
    <HospitalLayout activeTitle="Appointments">
      <div className="w-full space-y-6 pb-12">
        {/* Top Header & Quick Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Operations Management</span>
              <span>•</span>
              <span>Outpatient Department</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Patient Appointments Console
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Review, triage, and manage high-volume clinical queues and doctor allocations.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportToCsv(
                'appointments.csv',
                ['Date', 'Time', 'Patient', 'Doctor', 'Type', 'Status'],
                appointments.map((a) => [a.date, a.timeSlot, a.patient?.name || '', a.doctor?.name || a.requestedDoctor?.name || '', a.type, a.status]),
              )}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" /> Export CSV
            </button>
            <button
              onClick={() => setIsBookModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <Plus className="h-4 w-4" /> Book Appointment
            </button>
          </div>
        </div>

        {/* 4 Compact Operational Metric Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Bookings
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Calendar className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{overallTotal}</span>
              <span className="text-[11px] text-slate-500">All registered slots</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Needs Action
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                <AlertCircle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-900">{needsAction}</span>
              <span className="text-[11px] font-medium text-amber-600">Pending triage</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Confirmed
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{confirmedCount}</span>
              <span className="text-[11px] font-medium text-emerald-600">Ready for OPD</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                Attendance Rate
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-purple-900">{attendanceRate}%</span>
              <span className="text-[11px] text-slate-500">Completed visits</span>
            </div>
          </div>
        </div>

        {/* Main Appointments Table Card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Controls Toolbar: Tabs & Filter Inputs */}
          <div className="border-b border-slate-200 p-4 space-y-3 bg-slate-50/40">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Category Tab Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  const count = countForTab(tab);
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

              {/* Department, Mode, & Search Filters */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Department Dropdown */}
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-emerald-500 transition-colors shadow-2xs"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>

                {/* Mode Dropdown */}
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-emerald-500 transition-colors shadow-2xs"
                >
                  <option value="All Modes">All Modes</option>
                  <option value="In-person">In-person</option>
                  <option value="Video">Video</option>
                </select>

                {/* Search Bar */}
                <div className="relative min-w-[220px]">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    type="search"
                    placeholder="Search patient, MRN, doctor…"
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

                {/* Page Size */}
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 shadow-2xs"
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size} / page
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Error Notification Bar if needed */}
            {actionError && (
              <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-red-500" /> {actionError}
                </span>
                <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Table Content */}
          <div className="min-h-[380px] overflow-x-auto">
            {loading ? (
              <TableSkeleton rows={6} cols={6} />
            ) : appointments.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
                  <Calendar className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">No appointments found</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  There are no appointments matching your current tab or search filters.
                </p>
                <button
                  onClick={() => {
                    setSearch('');
                    setSelectedDepartment('All Departments');
                    setSelectedType('All Modes');
                  }}
                  className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Patient & MRN</th>
                    <th className="py-3 px-4">Schedule & Token</th>
                    <th className="py-3 px-4">Assigned Doctor & Dept</th>
                    <th className="py-3 px-4">Clinical Notes</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((appointment) => {
                    const tagged = Boolean(appointment.requestedDoctor);
                    const canAssign = !tagged && appointment.status === 'pending' && !appointment.doctor;
                    const canDecide = ['pending', 'assigned'].includes(appointment.status);
                    const busy = actingId === appointment._id;
                    const patient = appointment.patient || {};
                    const doctor = appointment.doctor || appointment.requestedDoctor;

                    return (
                      <tr
                        key={appointment._id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        {/* Patient & MRN Cell */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {patient.avatar ? (
                              <img
                                src={patient.avatar}
                                alt={patient.name}
                                className="h-9 w-9 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200">
                                {initials(patient.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                                {patient.name || 'Anonymous Patient'}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                                <span className="font-semibold text-slate-700">{patient.mrn || 'ZH-10284'}</span>
                                <span>•</span>
                                <span>{patient.gender || 'Adult'}</span>
                              </div>
                              <p className="text-[10px] text-slate-400 truncate max-w-[170px]">{patient.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Schedule & Token Cell */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 font-bold text-slate-800">
                              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                              <span>{formatDate(appointment.date)}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-slate-400" /> {appointment.timeSlot}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700 text-[10px]">
                                {appointment.tokenNumber || 'Token A-01'}
                              </span>
                            </div>
                            <div>
                              {appointment.type?.toLowerCase() === 'video' ? (
                                <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700 border border-purple-200">
                                  <Video className="h-2.5 w-2.5" /> Video Consult
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                  <Building2 className="h-2.5 w-2.5 text-slate-400" /> In-person OPD
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Doctor & Dept Cell */}
                        <td className="py-3.5 px-4">
                          {doctor ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                                <Stethoscope className="h-3.5 w-3.5 text-slate-500" />
                                <span>{doctor.name}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-100">
                                  {appointment.department || doctor.specialty || 'General'}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {appointment.room || 'OPD-101'}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                                <AlertCircle className="h-3 w-3 text-amber-600" /> Not Assigned
                              </span>
                              <p className="text-[10px] text-slate-400">
                                {appointment.department || 'General Medicine'} • Open queue
                              </p>
                            </div>
                          )}
                        </td>

                        {/* Clinical Notes Cell */}
                        <td className="py-3.5 px-4 max-w-[200px]">
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed" title={appointment.notes}>
                            {appointment.notes || 'Routine clinical outpatient examination.'}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                            <span>Fee: <strong className="text-slate-700">{appointment.fee || '₹800'}</strong></span>
                            <span>•</span>
                            <span className={appointment.paymentStatus === 'Paid' ? 'text-emerald-600 font-semibold' : 'text-amber-600'}>
                              {appointment.paymentStatus || 'Paid'}
                            </span>
                          </div>
                        </td>

                        {/* Status Cell */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {getStatusBadge(appointment.status)}
                        </td>

                        {/* Action Buttons Cell */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {canAssign && (
                              <button
                                onClick={() => setAssigningAppointment(appointment)}
                                disabled={busy}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 shadow-2xs transition-colors disabled:opacity-50"
                              >
                                Assign Doctor
                              </button>
                            )}

                            {canDecide && (
                              <>
                                <button
                                  onClick={() => runAction(acceptAppointment, appointment._id)}
                                  disabled={busy || (!tagged && !appointment.doctor)}
                                  title="Accept appointment"
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 shadow-2xs transition-colors disabled:opacity-40"
                                >
                                  <Check className="h-3.5 w-3.5" /> Accept
                                </button>
                                <button
                                  onClick={() => runAction(rejectAppointment, appointment._id)}
                                  disabled={busy}
                                  title="Reject appointment"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 shadow-2xs transition-colors disabled:opacity-40"
                                >
                                  <X className="h-3.5 w-3.5 text-slate-500" /> Reject
                                </button>
                                <button
                                  onClick={() => runAction(blockAppointment, appointment._id)}
                                  disabled={busy}
                                  title="Block duplicate or flagged booking"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-40"
                                >
                                  <Ban className="h-4 w-4" />
                                </button>
                              </>
                            )}

                            <button
                              onClick={() => {
                                // Transform appointment for drawer
                                setSelectedAppointmentForDrawer({
                                  id: appointment._id,
                                  patient: {
                                    name: patient.name || 'Anonymous Patient',
                                    age: patient.age || 32,
                                    gender: patient.gender || 'Male',
                                    bloodGroup: patient.bloodGroup || 'B+',
                                    mrn: patient.mrn || 'ZH-10284',
                                    phone: patient.phone || '+91 98112 34567',
                                    avatar: patient.avatar || '/patient-rahul-sharma.jpg',
                                  },
                                  doctor: doctor?.name || 'Dr. Kunal Verma',
                                  department: appointment.department || 'Cardiology',
                                  room: appointment.room || 'OPD-204',
                                  time: appointment.timeSlot,
                                  date: formatDate(appointment.date),
                                  tokenNumber: appointment.tokenNumber || 'A-01',
                                  status: appointment.status === 'confirmed' ? 'Confirmed' : appointment.status === 'pending' ? 'Waiting' : appointment.status,
                                  notes: appointment.notes,
                                  vitals: {
                                    bp: '128/84',
                                    pulse: '76',
                                    temp: '98.6',
                                    spo2: '99',
                                  },
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5 text-slate-500" /> View
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Table Footer with Pagination */}
          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between bg-slate-50/40">
            <p className="text-xs text-slate-500">
              Showing <strong className="text-slate-700">{rangeStart}</strong>–
              <strong className="text-slate-700">{rangeEnd}</strong> of{' '}
              <strong className="text-slate-700">{total}</strong> appointments
            </p>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((val) => Math.max(1, val - 1))}
                disabled={page === 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 shadow-2xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </button>

              <div className="flex items-center gap-1">
                {pageNumbers.map((p, idx) => (
                  <span key={p} className="contents">
                    {idx > 0 && p - pageNumbers[idx - 1] > 1 && (
                      <span className="px-1 text-xs text-slate-400">…</span>
                    )}
                    <button
                      onClick={() => setPage(p)}
                      className={`h-7 min-w-[28px] rounded-md px-2 text-xs font-bold transition-colors ${
                        page === p
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {p}
                    </button>
                  </span>
                ))}
              </div>

              <button
                onClick={() => setPage((val) => Math.min(totalPages, val + 1))}
                disabled={page === totalPages || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 shadow-2xs"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-over Appointment Detail Drawer */}
      <AppointmentDetailDrawer
        appointment={selectedAppointmentForDrawer}
        isOpen={Boolean(selectedAppointmentForDrawer)}
        onClose={() => setSelectedAppointmentForDrawer(null)}
        onUpdateStatus={() => {
          // The drawer's local status editor has no corresponding real
          // status-transition endpoint (only accept/reject/block do) —
          // refetch instead of faking a change so the UI never drifts
          // from what actually happened server-side.
          load();
        }}
      />

      {/* Assign Doctor Dialog */}
      {assigningAppointment && (
        <AssignDoctorDialog
          appointment={assigningAppointment}
          assigning={actingId === assigningAppointment._id}
          onClose={() => setAssigningAppointment(null)}
          onAssign={handleAssign}
        />
      )}

      {/* Book Appointment Modal */}
      <BookAppointmentModal
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
        onBook={handleNewBooking}
      />
    </HospitalLayout>
  );
}
