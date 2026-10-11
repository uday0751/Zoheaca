import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import {
  Calendar,
  Users,
  Stethoscope,
  Bed,
  Building2,
  IndianRupee,
  UserPlus,
  CalendarPlus,
  ClipboardCheck,
  Receipt,
  ArrowRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Activity,
  HeartPulse,
  Filter,
  Phone,
  ArrowUpRight,
  ShieldAlert,
  ChevronRight,
  ExternalLink,
  SlidersHorizontal,
  FileText,
} from 'lucide-react';

import {
  getHospitalDashboardSummary, listHospitalAppointmentsPage, listHospitalAvailability,
  listHospitalPatients, getHospitalActivity, getMyHospitalOrganization,
  acceptAppointment, rejectAppointment, listHospitalDoctors,
} from '../../api/hospital';

// Interactive Modals & Drawers
import RegisterPatientModal from './components/RegisterPatientModal';
import BookAppointmentModal from './components/BookAppointmentModal';
import AddDoctorModal from './components/AddDoctorModal';
import AdmitPatientModal from './components/AdmitPatientModal';
import AllocateBedModal from './components/AllocateBedModal';
import CreateBillModal from './components/CreateBillModal';
import AppointmentDetailDrawer from './components/AppointmentDetailDrawer';
import PatientDetailDrawer from './components/PatientDetailDrawer';
import EmptyState from './components/ui/EmptyState';
import { CardSkeletonRow, Skeleton } from './components/ui/Skeleton';

// Real Appointment status (pending/assigned/confirmed/completed/
// cancelled/rejected/blocked) mapped to this page's existing display
// vocabulary (Confirmed/Waiting/Completed/Cancelled).
function displayStatus(status) {
  if (status === 'confirmed') return 'Confirmed';
  if (status === 'completed') return 'Completed';
  if (['pending', 'assigned'].includes(status)) return 'Waiting';
  return 'Cancelled';
}

// Maps a real Appointment row (already _id-aliased, patient/doctor
// joined) into this page's existing field names. Age/gender/MRN/avatar/
// room have no real backing on Appointment itself — represented
// honestly rather than invented.
function toDisplayAppointment(a) {
  return {
    id: a._id,
    time: a.timeSlot,
    tokenNumber: a._id.slice(0, 8).toUpperCase(),
    patient: {
      name: a.patient?.name || 'Unknown patient',
      age: '—',
      gender: '—',
      mrn: a.patient?.id ? a.patient.id.slice(0, 8).toUpperCase() : 'N/A',
      avatar: null,
    },
    doctor: { name: a.doctor?.name || 'Unassigned' },
    room: 'Not tracked',
    department: 'General',
    type: a.type === 'video' ? 'Video' : a.type === 'home_visit' ? 'Home Visit' : 'In-person',
    status: displayStatus(a.status),
    _rawStatus: a.status,
  };
}

export default function HospitalDashboard() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  // Real data state
  const [org, setOrg] = useState(null);
  const [summary, setSummary] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [appointmentFilter, setAppointmentFilter] = useState('All');
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);

  // Quick Action Modal States
  const [registerPatientOpen, setRegisterPatientOpen] = useState(false);
  const [bookAppointmentOpen, setBookAppointmentOpen] = useState(false);
  const [addDoctorOpen, setAddDoctorOpen] = useState(false);
  const [admitPatientOpen, setAdmitPatientOpen] = useState(false);
  const [allocateBedOpen, setAllocateBedOpen] = useState(false);
  const [createBillOpen, setCreateBillOpen] = useState(false);

  const todayKey = new Date().toISOString().slice(0, 10);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [orgRes, summaryRes, apptRes, availRes, doctorsRes, patientsRes, activityRes] = await Promise.all([
        getMyHospitalOrganization(),
        getHospitalDashboardSummary(),
        listHospitalAppointmentsPage({ limit: 200 }),
        listHospitalAvailability(),
        listHospitalDoctors(),
        listHospitalPatients(),
        getHospitalActivity(),
      ]);
      setOrg(orgRes);
      setSummary(summaryRes);
      setAppointments(
        (apptRes.appointments || [])
          .filter((a) => a.date === todayKey)
          .map(toDisplayAppointment),
      );
      setAvailability(availRes || []);
      setDoctors(doctorsRes || []);
      setPatients(patientsRes || []);
      setActivity((activityRes || []).slice(0, 5));
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real specialty grouping derived from the actual doctor roster — there
  // is no separate Department model in the schema (specialty is free
  // text on DoctorProfile), so this replaces the old fabricated
  // department table (fake head-of-dept, occupancy %, waiting queue).
  const doctorsBySpecialty = useMemo(() => {
    const byKey = new Map();
    for (const d of doctors) {
      const key = d.specialty || 'General';
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(d);
    }
    return [...byKey.entries()].map(([specialty, list]) => ({ specialty, count: list.length }));
  }, [doctors]);

  const kpis = useMemo(() => {
    const s = summary || { appointmentsByStatus: {}, todayByStatus: {}, totalDoctors: 0, totalStaff: 0, totalPatients: 0, billing: { paidTotal: 0 } };
    return [
      { id: 'today', label: "Today's Appointments", icon: 'Calendar', value: appointments.length, hint: 'Scheduled today', hintType: 'neutral' },
      { id: 'patients', label: 'Total Patients', icon: 'Users', value: s.totalPatients, hint: 'With a real appointment on file', hintType: 'positive' },
      { id: 'doctors', label: 'Active Doctors', icon: 'Stethoscope', value: s.totalDoctors, hint: 'Affiliated with this org', hintType: 'neutral' },
      { id: 'staff', label: 'Staff Members', icon: 'Building2', value: s.totalStaff, hint: 'Organization members', hintType: 'neutral' },
      { id: 'revenue', label: 'Verified Collected', icon: 'IndianRupee', value: `₹${Number(s.billing?.paidTotal || 0).toLocaleString('en-IN')}`, hint: 'Confirmed by Razorpay', hintType: 'positive' },
      { id: 'pending', label: 'Pending Appointments', icon: 'Bed', value: s.appointmentsByStatus?.pending || 0, hint: 'Awaiting confirmation', hintType: 'attention' },
    ];
  }, [summary, appointments]);

  // Icon mapping for KPIs
  const renderKpiIcon = (iconName) => {
    switch (iconName) {
      case 'Calendar':
        return <Calendar className="h-4 w-4 text-emerald-600" />;
      case 'Users':
        return <Users className="h-4 w-4 text-emerald-600" />;
      case 'Stethoscope':
        return <Stethoscope className="h-4 w-4 text-emerald-600" />;
      case 'Bed':
        return <Bed className="h-4 w-4 text-cyan-600" />;
      case 'Building2':
        return <Building2 className="h-4 w-4 text-amber-600" />;
      case 'IndianRupee':
        return <IndianRupee className="h-4 w-4 text-emerald-600" />;
      default:
        return <Activity className="h-4 w-4 text-slate-600" />;
    }
  };

  // Appointment status badges
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Confirmed
          </span>
        );
      case 'Waiting':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span> Waiting
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200">
            Completed
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 border border-red-200">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            {status}
          </span>
        );
    }
  };

  // Filter appointments list
  const filteredAppointments = appointmentFilter === 'All'
    ? appointments
    : appointments.filter((a) => a.status === appointmentFilter);

  // Real status transitions only support accept/reject (see
  // HospitalAppointments.jsx for the full triage flow) — this drawer can
  // trigger the same two real actions rather than faking any status.
  const handleUpdateAppointmentStatus = async (id, newStatus) => {
    setActionError(null);
    try {
      if (newStatus === 'Confirmed') await acceptAppointment(id);
      else if (newStatus === 'Cancelled') await rejectAppointment(id);
      await load();
      setSelectedAppointment(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update this appointment.');
    }
  };

  if (loading) {
    return (
      <HospitalLayout activeTitle="Dashboard">
        <div className="space-y-5 max-w-[1400px] mx-auto">
          <div className="flex items-center justify-between pb-1 border-b border-slate-200/80">
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-3.5 w-64" />
            </div>
          </div>
          <CardSkeletonRow count={6} />
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </HospitalLayout>
    );
  }
  if (loadError) {
    return (
      <HospitalLayout activeTitle="Dashboard">
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
          <EmptyState
            icon={AlertTriangle}
            tone="error"
            title="Unable to load hospital data"
            description={loadError}
            action={(
              <button onClick={load} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Retry
              </button>
            )}
          />
        </div>
      </HospitalLayout>
    );
  }

  return (
    <HospitalLayout activeTitle="Dashboard">
      <div className="space-y-5 max-w-[1400px] mx-auto">
        {actionError && (
          <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} className="text-rose-500 hover:text-rose-700">✕</button>
          </div>
        )}
        {/* =========================================================================
            1. GREETING & DATE HEADER
        ========================================================================= */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-200/80">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-sans">
              {user?.name ? `Welcome, ${user.name}` : 'Welcome'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Here&apos;s what&apos;s happening at {org?.name || 'your facility'} today.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-xs font-medium">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
            <button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors">
              Today
            </button>
          </div>
        </div>

        {/* =========================================================================
            2. HOSPITAL OPERATIONAL STATUS BANNER
        ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:px-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className={`relative flex h-2.5 w-2.5`}>
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${org?.verified ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Organization Status:
              </span>
              <span className={`rounded-md px-2 py-0.5 text-xs font-bold border ${org?.verified ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                {org?.verified ? 'Verified' : 'Pending Verification'}
              </span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. SUMMARY STATISTICS (6 COMPACT CARDS)
        ========================================================================= */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-slate-300 transition-all group"
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-[11px] font-semibold text-slate-500 truncate leading-tight">
                  {kpi.label}
                </p>
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-slate-50 border border-slate-100 group-hover:bg-emerald-50 transition-colors">
                  {renderKpiIcon(kpi.icon)}
                </div>
              </div>
              <div className="mt-2.5">
                <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-sans">
                  {kpi.value}
                </p>
                <p
                  className={`mt-1 text-[11px] font-medium leading-tight truncate ${
                    kpi.hintType === 'positive'
                      ? 'text-emerald-600'
                      : kpi.hintType === 'attention'
                      ? 'text-amber-600'
                      : 'text-slate-500'
                  }`}
                >
                  {kpi.hint}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* =========================================================================
            4. QUICK ACTIONS SECTION
        ========================================================================= */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Actions
            </h2>
            <span className="text-[11px] text-slate-400 hidden sm:inline">Frequent clinical &amp; administrative workflows</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
            <button
              onClick={() => setRegisterPatientOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all shadow-2xs"
            >
              <UserPlus className="h-3.5 w-3.5 text-emerald-600" />
              <span>+ Register Patient</span>
            </button>
            <button
              onClick={() => setBookAppointmentOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all shadow-2xs"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-emerald-600" />
              <span>+ Book Appointment</span>
            </button>
            <button
              onClick={() => setAddDoctorOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all shadow-2xs"
            >
              <Stethoscope className="h-3.5 w-3.5 text-emerald-600" />
              <span>+ Add Doctor</span>
            </button>
            <button
              onClick={() => setAdmitPatientOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all shadow-2xs"
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-amber-600" />
              <span>+ Admit Patient</span>
            </button>
            <button
              onClick={() => setAllocateBedOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all shadow-2xs"
            >
              <Bed className="h-3.5 w-3.5 text-cyan-600" />
              <span>+ Allocate Bed</span>
            </button>
            <button
              onClick={() => setCreateBillOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-all shadow-2xs"
            >
              <Receipt className="h-3.5 w-3.5 text-emerald-600" />
              <span>+ Create Bill</span>
            </button>
          </div>
        </div>

        {/* =========================================================================
            5. MAIN SPLIT: TODAY'S APPOINTMENTS (LEFT) & HOSPITAL OVERVIEW (RIGHT)
        ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Today's Appointments Table (8 cols on lg) */}
          <div className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            {/* Table Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-200 px-5 py-4 bg-slate-50/50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Today&apos;s Appointments</h3>
                <p className="text-[11px] text-slate-500">Scheduled appointments across departments</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate('/hospital/appointments')}
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
                >
                  View all appointments <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 border-b border-slate-100 px-5 py-2 overflow-x-auto text-xs bg-white">
              {['All', 'Confirmed', 'Waiting', 'Completed', 'Cancelled'].map((tab) => {
                const count =
                  tab === 'All'
                    ? appointments.length
                    : appointments.filter((a) => a.status === tab).length;
                return (
                  <button
                    key={tab}
                    onClick={() => setAppointmentFilter(tab)}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      appointmentFilter === tab
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span>{tab}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        appointmentFilter === tab ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-4">Time</th>
                    <th className="py-2.5 px-4">Patient</th>
                    <th className="py-2.5 px-4">Doctor</th>
                    <th className="py-2.5 px-4">Department</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <EmptyState
                          icon={Calendar}
                          title={appointments.length === 0 ? 'No appointments today' : 'No appointments in this category'}
                          description={appointments.length === 0 ? 'Appointments scheduled for today will appear here.' : 'Try a different status filter.'}
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredAppointments.map((apt) => (
                      <tr
                        key={apt.id}
                        className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                        onClick={() => setSelectedAppointment(apt)}
                      >
                        {/* Time */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-semibold text-slate-900">{apt.time}</span>
                          <span className="block text-[10px] text-slate-400">{apt.tokenNumber}</span>
                        </td>

                        {/* Patient */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                              {(apt.patient.name || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate leading-tight">
                                {apt.patient.name}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                {apt.patient.age} • {apt.patient.gender} • {apt.patient.mrn}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Doctor */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-medium text-slate-800">{apt.doctor.name}</span>
                          <span className="block text-[10px] text-slate-400">{apt.room}</span>
                        </td>

                        {/* Department */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="text-slate-600">{apt.department}</span>
                        </td>

                        {/* Type */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                            {apt.type}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {renderStatusBadge(apt.status)}
                        </td>

                        {/* Action */}
                        <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedAppointment(apt)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Hospital Overview (4 cols on lg) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Overview Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="border-b border-slate-100 pb-3 mb-3.5">
                <h3 className="text-sm font-bold text-slate-900">Hospital Overview</h3>
                <p className="text-[11px] text-slate-500">Today&apos;s operational capacity</p>
              </div>

              {/* Real appointment status breakdown */}
              <div className="space-y-2 pb-4 border-b border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Confirmed (All-Time)</span>
                  <span className="font-bold text-blue-700 text-sm">{summary?.appointmentsByStatus?.confirmed || 0}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Completed: <strong className="text-slate-800">{summary?.appointmentsByStatus?.completed || 0}</strong></span>
                  <span>Pending: <strong className="text-slate-800">{summary?.appointmentsByStatus?.pending || 0}</strong></span>
                  <span>Cancelled: <strong className="text-slate-800">{summary?.appointmentsByStatus?.cancelled || 0}</strong></span>
                </div>
              </div>

              {/* OPD Queue — real today's pending count */}
              <div className="py-3 border-b border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-emerald-600" /> Today&apos;s Queue
                  </span>
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <p className="text-base font-bold text-slate-900">
                    {(summary?.todayByStatus?.pending || 0) + (summary?.todayByStatus?.assigned || 0)} patients waiting
                  </p>
                </div>
              </div>

              {/* Bed occupancy — real, derived live from Ward/Bed/Admission */}
              <div className="pt-3 space-y-1.5">
                {summary?.bedOccupancy?.totalBeds ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <Bed className="h-3.5 w-3.5 text-cyan-600" /> Bed Occupancy
                      </span>
                      <span className="text-[11px] text-slate-500">{summary.activeAdmissions || 0} active admissions</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-cyan-600"
                        style={{ width: `${Math.round((summary.bedOccupancy.occupied / summary.bedOccupancy.totalBeds) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {summary.bedOccupancy.occupied} occupied • {summary.bedOccupancy.available} available • {summary.bedOccupancy.maintenance} maintenance
                    </p>
                  </>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Bed className="h-3.5 w-3.5 text-slate-400" />
                    <span>No wards/beds created yet — see the Beds console to set them up.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            6. DOCTORS BY SPECIALTY (real, derived from the actual roster —
               there is no Department model in the schema)
        ========================================================================= */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-slate-50/50">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Doctors by Specialty</h3>
              <p className="text-[11px] text-slate-500">Real roster breakdown — department-level occupancy/queues aren&apos;t tracked yet</p>
            </div>
            <button
              onClick={() => navigate('/hospital/doctors')}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
            >
              View all doctors <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="p-4 flex flex-wrap gap-2.5">
            {doctorsBySpecialty.length === 0 ? (
              <EmptyState icon={Stethoscope} title="No doctors affiliated yet" description="Doctors you add to your organization will appear here, grouped by specialty." />
            ) : (
              doctorsBySpecialty.map((s) => (
                <div key={s.specialty} className="rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
                  <p className="text-sm font-bold text-slate-900">{s.count}</p>
                  <p className="text-[11px] text-slate-500">{s.specialty}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* =========================================================================
            7. DOCTOR AVAILABILITY (beds/wards removed — no real model exists yet)
        ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Doctor Availability */}
          <div className="lg:col-span-12 flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Doctor Availability</h3>
                <p className="text-[11px] text-slate-500">Current shift deployment &amp; status</p>
              </div>
              <button
                onClick={() => navigate('/hospital/availability')}
                className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
              >
                Manage <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {/* Quick KPI Count Chips — real, from actual DoctorAvailability rows */}
            <div className="grid grid-cols-2 gap-2 mb-3 text-center">
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-2">
                <span className="text-[10px] uppercase font-bold text-emerald-700">Schedule On File</span>
                <p className="text-base font-bold text-emerald-800">
                  {availability.filter((d) => d.availability.length > 0).length}
                </p>
              </div>
              <div className="rounded-lg bg-amber-50/70 border border-amber-100 p-2">
                <span className="text-[10px] uppercase font-bold text-amber-700">No Schedule Set</span>
                <p className="text-base font-bold text-amber-800">
                  {availability.filter((d) => d.availability.length === 0).length}
                </p>
              </div>
            </div>

            {/* Clinicians Roster List — real weekly hours, no fabricated live status */}
            <div className="space-y-2 overflow-y-auto max-h-56 pr-1 divide-y divide-slate-100 text-xs">
              {availability.slice(0, 4).map((doc) => {
                const hasSchedule = doc.availability.length > 0;
                return (
                  <div key={doc.doctorId} className="pt-2 first:pt-0 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-100">
                        {(doc.name || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate leading-tight">{doc.name}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{doc.clinicName || 'Not on file'}</p>
                      </div>
                    </div>
                    <span
                      className={`flex-shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                        hasSchedule ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${hasSchedule ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      {doc.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* =========================================================================
            8. RECENT PATIENTS (LEFT) + NEEDS ATTENTION (RIGHT)
        ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Recent Patients (6 cols) */}
          <div className="lg:col-span-6 flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Recent Patients</h3>
                <p className="text-[11px] text-slate-500">Recently registered and active OPD consults</p>
              </div>
              <button
                onClick={() => navigate('/hospital/patients')}
                className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
              >
                View all patients <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {patients.length === 0 ? (
                <EmptyState icon={Users} title="No patients yet" description="Patients with an appointment on file will appear here." />
              ) : (
                [...patients]
                  .sort((a, b) => (b.lastVisit || '').localeCompare(a.lastVisit || ''))
                  .slice(0, 5)
                  .map((pat) => (
                    <div
                      key={pat._id}
                      onClick={() => setSelectedPatient(pat)}
                      className="flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200">
                          {(pat.name || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate leading-tight">{pat.name}</p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {pat.totalAppointments} appointment{pat.totalAppointments === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-[11px] font-medium text-slate-500">{pat.lastVisit || '—'}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-emerald-600 transition-colors" />
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>

          {/* Right: Needs Attention (6 cols) — real, derived action items */}
          <div className="lg:col-span-6 flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Needs Attention</h3>
                <p className="text-[11px] text-slate-500">Real items derived from your organization&apos;s own data</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              {(() => {
                const items = [];
                const pendingCount = (summary?.appointmentsByStatus?.pending || 0) + (summary?.appointmentsByStatus?.assigned || 0);
                if (pendingCount > 0) {
                  items.push({ key: 'pending', title: `${pendingCount} appointment${pendingCount === 1 ? '' : 's'} awaiting a decision`, description: 'Accept, reject, or block these patient requests.', route: '/hospital/appointments', action: 'Review' });
                }
                const noSchedule = availability.filter((d) => d.availability.length === 0).length;
                if (noSchedule > 0) {
                  items.push({ key: 'schedule', title: `${noSchedule} doctor${noSchedule === 1 ? '' : 's'} with no weekly hours set`, description: 'Patients cannot book real slots until availability is configured.', route: '/hospital/availability', action: 'Fix' });
                }
                if (items.length === 0) {
                  return <p className="text-slate-400 py-4">Nothing needs attention right now.</p>;
                }
                return items.map((item) => (
                  <div key={item.key} className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg mt-0.5 bg-amber-100 text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 leading-tight truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">{item.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => navigate(item.route)}
                      className="flex-shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shadow-2xs"
                    >
                      {item.action}
                    </button>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>

        {/* =========================================================================
            9. RECENT OPERATIONAL ACTIVITY (TIMELINE)
        ========================================================================= */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Activity</h3>
              <p className="text-[11px] text-slate-500">Live operational log and staff audit events</p>
            </div>
            <button
              onClick={() => navigate('/hospital/activity-logs')}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
            >
              View Full Audit Log <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            {activity.length === 0 ? (
              <div className="col-span-full">
                <EmptyState icon={Activity} title="No activity recorded yet" description="Staff actions like accepting appointments or adding doctors will show up here." />
              </div>
            ) : (
              activity.map((act) => (
                <div
                  key={act._id}
                  className="flex flex-col justify-between rounded-lg border border-slate-100 bg-slate-50/50 p-3 hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5">
                      <span className="font-bold text-slate-700 bg-white px-1.5 py-0.2 rounded border border-slate-200">
                        {act.createdAt ? new Date(act.createdAt).toLocaleString('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </span>
                      <span className="truncate">{act.actorName}</span>
                    </div>
                    <p className="font-bold text-slate-900 text-xs leading-snug capitalize">{act.action?.replace(/_/g, ' ')}</p>
                    <p className="text-[11px] text-slate-600 leading-relaxed mt-1">{act.description}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          MODALS & DRAWERS
      ========================================================================= */}
      <RegisterPatientModal
        isOpen={registerPatientOpen}
        onClose={() => setRegisterPatientOpen(false)}
      />

      <BookAppointmentModal
        isOpen={bookAppointmentOpen}
        onClose={() => setBookAppointmentOpen(false)}
      />

      <AddDoctorModal
        isOpen={addDoctorOpen}
        onClose={() => setAddDoctorOpen(false)}
        onDoctorAdded={() => load()}
      />

      <AdmitPatientModal
        isOpen={admitPatientOpen}
        onClose={() => setAdmitPatientOpen(false)}
      />

      <AllocateBedModal
        isOpen={allocateBedOpen}
        onClose={() => setAllocateBedOpen(false)}
      />

      <CreateBillModal
        isOpen={createBillOpen}
        onClose={() => setCreateBillOpen(false)}
      />

      <AppointmentDetailDrawer
        appointment={selectedAppointment}
        isOpen={Boolean(selectedAppointment)}
        onClose={() => setSelectedAppointment(null)}
        onUpdateStatus={handleUpdateAppointmentStatus}
      />

      <PatientDetailDrawer
        patient={selectedPatient}
        isOpen={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
      />
    </HospitalLayout>
  );
}
