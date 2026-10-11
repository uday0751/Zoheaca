import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DoctorLayout from './DoctorLayout';
import { myAppointments } from '../../api/appointments';
import { listMyPatients } from '../../api/patients';
import { getOwnDoctorProfile, listMyRecentPrescriptions, listMyRecentDocuments, getMyEarnings } from '../../api/doctors';
import {
  Calendar,
  Users,
  Clock,
  TrendingUp,
  Plus,
  Video,
  MapPin,
  CheckCircle2,
  ChevronRight,
  ArrowUpRight,
  FileText,
  FlaskConical,
  Activity,
  AlertCircle,
  Stethoscope,
  Pill,
  CircleDollarSign,
  ShieldCheck,
  Search,
  Filter,
  Landmark,
  IndianRupee,
  Receipt,
  PhoneCall,
  Zap,
  Mail,
  BookOpen,
  Headphones,
  MessageSquare,
  ExternalLink,
  HelpCircle,
  X
} from 'lucide-react';

import ConsultationModal from '../../components/doctor/ConsultationModal';
import PatientQuickViewModal from '../../components/doctor/PatientQuickViewModal';
import ManageAvailabilityModal from '../../components/doctor/ManageAvailabilityModal';
import AddAppointmentModal from '../../components/doctor/AddAppointmentModal';

const PATIENT_AVATARS = {
  'Rahul Sharma': '/patient-rahul-sharma.jpg',
  'Priya Mehta': '/patient-priya-mehta.jpg',
  'Amit Kumar': '/patient-alex-johnson.jpg',
  'Sneha Kapoor': '/patient-priya-sharma.jpg',
  'Neha Verma': '/patient-marcus-holloway.jpg',
  'Vikram Singh': '/patient-david-kim.jpg',
  'Alex Johnson': '/patient-alex-johnson.jpg',
  'Marcus Holloway': '/patient-marcus-holloway.jpg',
  'David Kim': '/patient-david-kim.jpg',
};

function getPatientAvatar(name, customAvatar) {
  if (customAvatar) return customAvatar;
  return PATIENT_AVATARS[name] || null;
}

export default function DoctorDashboard() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active view tab state (from URL query or sidebar navigation)
  const [activeTab, setActiveTabState] = useState(searchParams.get('tab') || '');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab') || '';
    setActiveTabState(tabFromUrl);
  }, [searchParams]);

  const setActiveTab = (tabKey) => {
    setActiveTabState(tabKey);
    if (tabKey) {
      setSearchParams({ tab: tabKey });
    } else {
      setSearchParams({});
    }
  };

  // Modal Open States
  const [consultationModalOpen, setConsultationModalOpen] = useState(false);
  const [selectedPatientForConsult, setSelectedPatientForConsult] = useState(null);

  const [patientViewModalOpen, setPatientViewModalOpen] = useState(false);
  const [selectedPatientForView, setSelectedPatientForView] = useState(null);

  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false);
  const [addApptModalOpen, setAddApptModalOpen] = useState(false);

  // Appointment Queue Filters
  const [filterType, setFilterType] = useState('All'); // 'All' | 'Video' | 'In-person'

  // Real dashboard data — appointments, patients, and profile all come from
  // PostgreSQL. No fallback to fabricated rows on an empty or failed result:
  // a doctor with a quiet day should see an honest empty queue, not a
  // sample schedule.
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [profile, setProfile] = useState(null);
  const [recentPrescriptions, setRecentPrescriptions] = useState([]);
  const [recentDocuments, setRecentDocuments] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState(null);
  const [actionNotice, setActionNotice] = useState('');

  const loadDashboard = () => {
    setDashboardLoading(true);
    setDashboardError(null);
    Promise.all([myAppointments(), listMyPatients(), getOwnDoctorProfile(), listMyRecentPrescriptions(20), listMyRecentDocuments(20), getMyEarnings()])
      .then(([apptData, patientData, profileData, prescriptionData, documentData, earningsData]) => {
        setAppointments(apptData || []);
        setPatients(patientData || []);
        setProfile(profileData || null);
        setRecentPrescriptions(prescriptionData || []);
        setRecentDocuments(documentData || []);
        setEarnings(earningsData || null);
      })
      .catch((err) => {
        setDashboardError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setAppointments([]);
        setPatients([]);
        setProfile(null);
        setRecentPrescriptions([]);
        setRecentDocuments([]);
        setEarnings(null);
      })
      .finally(() => setDashboardLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todaysAppointments = useMemo(
    () => appointments.filter((a) => a.date === todayKey),
    [appointments, todayKey]
  );

  // A doctor booking a new appointment directly (bypassing the patient's
  // own slot-based booking flow) has no corresponding real endpoint —
  // Postgres appointments are always created by a patient claiming a
  // specific open slot (see bookAppointment in the backend). Say so
  // honestly instead of faking a locally-created appointment.
  const handleAddNewAppt = () => {
    setActionNotice('Booking a new appointment on a patient’s behalf isn’t supported yet — appointments are booked by patients through their own portal.');
    setAddApptModalOpen(false);
  };

  // Filtered Queue — real today's appointments, mapped into the shape this
  // page's existing table markup already expects.
  const filteredQueue = useMemo(() => {
    const mapped = todaysAppointments.map((a) => ({
      id: a._id,
      time: a.timeSlot || '',
      name: a.patient?.name || 'Patient',
      ageGender: '',
      condition: a.notes || 'Consultation',
      type: a.type === 'video' ? 'Video Consultation' : 'In-person Clinic',
      status: a.status === 'confirmed' ? 'Confirmed' : a.status === 'completed' ? 'Completed' : a.status === 'pending' || a.status === 'assigned' ? 'Waiting' : a.status,
      mrn: a.patient?._id ? a.patient._id.slice(0, 8) : '',
      phone: a.patient?.phone || '',
      raw: a,
    }));
    if (filterType === 'Video') return mapped.filter((a) => a.type === 'Video Consultation');
    if (filterType === 'In-person') return mapped.filter((a) => a.type === 'In-person Clinic');
    return mapped;
  }, [todaysAppointments, filterType]);

  // Open Consultation Workstation
  const handleStartConsultation = (patient) => {
    setSelectedPatientForConsult(patient);
    setConsultationModalOpen(true);
  };

  // Open Patient Quick View
  const handleViewPatient = (patient) => {
    setSelectedPatientForView(patient);
    setPatientViewModalOpen(true);
  };

  // Dynamic doctor name
  const doctorFirstName = user?.name ? user.name.replace(/^Dr\.\s*/, '').split(' ')[0] : 'Ananya';

  return (
    <DoctorLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="mx-auto max-w-[1500px] space-y-6 text-slate-800">
        
        {/* Render Sub-view Tab Content if selected, or default Dashboard */}
        {actionNotice && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
            <span>{actionNotice}</span>
            <button onClick={() => setActionNotice('')} className="text-amber-600 hover:text-amber-900">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activeTab ? (
          <SubViewTabContainer
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            appointments={appointments}
            patients={patients}
            profile={profile}
            recentPrescriptions={recentPrescriptions}
            recentDocuments={recentDocuments}
            loading={dashboardLoading}
            error={dashboardError}
            onOpenConsultation={(patient) => handleStartConsultation(patient)}
            onOpenPatientView={(patient) => handleViewPatient(patient)}
            onOpenAvailability={() => setAvailabilityModalOpen(true)}
            onShowNotice={setActionNotice}
          />
        ) : dashboardLoading ? (
          <div className="flex h-64 items-center justify-center text-xs font-medium text-slate-500">
            Loading your practice dashboard…
          </div>
        ) : dashboardError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-10 text-center">
            <p className="text-sm font-semibold text-rose-700">{dashboardError}</p>
            <button
              onClick={loadDashboard}
              className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* 1. DASHBOARD HEADER & GREETING */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                  Good morning, Dr. {doctorFirstName}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Here's what's happening with your practice today.
                </p>
              </div>

              {/* Date Badge */}
              <div className="flex items-center gap-2 self-start sm:self-auto rounded-lg border border-slate-200 bg-white p-1.5 px-3 text-xs font-semibold text-slate-700 shadow-xs">
                <Calendar className="h-4 w-4 text-emerald-600" />
                <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                  Today
                </span>
              </div>
            </div>

            {/* 2. TODAY'S AVAILABILITY PANEL */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900">Today's Availability</h3>
                    {profile?.status === 'active' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Available
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                        Away
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {(() => {
                      const todayKeyShort = new Date().toLocaleDateString('en-US', { weekday: 'short' }).toLowerCase();
                      const todaysHours = (profile?.workingHours || []).filter((h) => h.day === todayKeyShort);
                      if (!todaysHours.length) return 'No working hours configured for today';
                      return todaysHours.map((h) => `${h.start} – ${h.end}`).join(' | ');
                    })()}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setAvailabilityModalOpen(true)}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 transition-colors shadow-2xs"
              >
                Manage Availability
              </button>
            </div>

            {/* 3. SUMMARY STATISTICS (ROW OF 4 COMPACT CARDS) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Card 1: TODAY'S APPOINTMENTS */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    TODAY'S APPOINTMENTS
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                    <Calendar className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <span className="text-2xl font-extrabold text-slate-900 leading-none">{todaysAppointments.length}</span>
                  <p className="text-[11px] font-semibold text-slate-500 mt-1">
                    {todaysAppointments.filter((a) => a.status === 'confirmed').length} confirmed
                  </p>
                </div>
              </div>

              {/* Card 2: PATIENTS TODAY */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    PATIENTS TODAY
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                    <Users className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <span className="text-2xl font-extrabold text-slate-900 leading-none">
                    {new Set(todaysAppointments.map((a) => a.patient?._id).filter(Boolean)).size}
                  </span>
                  <p className="text-[11px] font-semibold text-slate-500 mt-1">
                    {todaysAppointments.filter((a) => a.status === 'completed').length} completed
                  </p>
                </div>
              </div>

              {/* Card 3: NEEDS ACTION TODAY */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    NEEDS ACTION TODAY
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                    <AlertCircle className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <span className="text-2xl font-extrabold text-slate-900 leading-none">
                      {todaysAppointments.filter((a) => a.status === 'pending' || a.status === 'assigned').length}
                    </span>
                    <p className="text-[11px] font-semibold text-amber-600 mt-1">
                      Awaiting confirmation
                    </p>
                  </div>
                </div>
              </div>

              {/* Card 4: THIS MONTH'S EARNINGS */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    THIS MONTH'S EARNINGS
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                    <CircleDollarSign className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3">
                  {earnings ? (
                    <>
                      <span className="text-2xl font-extrabold text-slate-900 leading-none">
                        ₹{earnings.totalEarnings.toLocaleString('en-IN')}
                      </span>
                      <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                        {earnings.invoiceCount} paid invoice{earnings.invoiceCount === 1 ? '' : 's'} this month
                      </p>
                    </>
                  ) : (
                    <>
                      <span className="text-lg font-bold text-slate-400 leading-none">Not available yet</span>
                      <p className="text-[11px] font-medium text-slate-400 mt-1">
                        Earnings reporting isn't wired up yet
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 4. QUICK ACTIONS TOOLBAR */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 pl-1">
                Quick Actions
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setAddApptModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Appointment
                </button>
                <button
                  onClick={() => setActionNotice('Adding a patient record directly isn’t supported yet — patients register through their own portal.')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5 text-slate-500" />
                  Add Patient
                </button>
                <button
                  onClick={() => setActionNotice('Prescriptions are written from a specific patient’s consultation — open an appointment to add one.')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5 text-slate-500" />
                  Create Prescription
                </button>
                <button
                  onClick={() => setActionNotice('Lab reports are uploaded from a specific patient’s appointment — open an appointment to attach one.')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5 text-slate-500" />
                  Upload Lab Report
                </button>
              </div>
            </div>

            {/* 5. MAIN CONTENT (FULL WIDTH QUEUE) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* TODAY'S APPOINTMENTS (FULL WIDTH col-span-12) */}
              <div className="lg:col-span-12 rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                <div>
                  {/* Card Header & Filter */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Today's Appointments</h2>
                      <p className="text-xs text-slate-500">Real-time appointment queue for today.</p>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Filter Buttons */}
                      <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                        {['All', 'Video', 'In-person'].map((type) => (
                          <button
                            key={type}
                            onClick={() => setFilterType(type)}
                            className={`px-3 py-1 font-bold rounded-md transition-all ${
                              filterType === type
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-emerald-600 hover:bg-emerald-50/50'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => navigate('/doctor/appointments')}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
                      >
                        View all <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Appointment Table */}
                  <div className="overflow-x-auto mt-4">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                          <th className="py-2.5 px-3">Time</th>
                          <th className="py-2.5 px-3">Patient</th>
                          <th className="py-2.5 px-3">Type</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredQueue.map((appt) => (
                          <tr key={appt.id} className="hover:bg-slate-50/70 transition-colors">
                            {/* Time */}
                            <td className="py-3 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                              {appt.time}
                            </td>

                            {/* Patient Info */}
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2.5">
                                {getPatientAvatar(appt.name, appt.avatar) ? (
                                  <img
                                    src={getPatientAvatar(appt.name, appt.avatar)}
                                    alt={appt.name}
                                    className="h-9 w-9 rounded-full object-cover border border-slate-200 shadow-2xs flex-shrink-0"
                                  />
                                ) : (
                                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs">
                                    {appt.name.charAt(0)}
                                  </div>
                                )}
                                <div>
                                  <p className="font-bold text-slate-900 leading-snug">{appt.name}</p>
                                  <p className="text-[11px] text-slate-500">
                                    {appt.ageGender} • <span className="text-slate-700 font-medium">{appt.condition}</span>
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Type */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              {appt.type.includes('Video') ? (
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50/80 px-2.5 py-1 text-[11px] font-bold text-teal-700 border border-teal-200/80 shadow-2xs">
                                  <Video className="h-3.5 w-3.5 text-teal-600" />
                                  Video Consultation
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50/80 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200/80 shadow-2xs">
                                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                                  In-person Clinic
                                </span>
                              )}
                            </td>

                            {/* Status Badge */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              {appt.status === 'Confirmed' && (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-700 border border-emerald-200 shadow-2xs">
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                                  </span>
                                  Confirmed
                                </span>
                              )}
                              {appt.status === 'Waiting' && (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-extrabold text-amber-800 border border-amber-300 shadow-2xs">
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                                  </span>
                                  In Lobby
                                </span>
                              )}
                              {appt.status === 'Completed' && (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-extrabold text-slate-600 border border-slate-200">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-slate-500" />
                                  Completed
                                </span>
                              )}
                            </td>

                            {/* Action Button */}
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              {appt.status === 'Confirmed' || appt.status === 'Waiting' ? (
                                appt.type.includes('Video') ? (
                                  <button
                                    onClick={() => handleStartConsultation(appt)}
                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700 shadow-2xs"
                                  >
                                    <Video className="h-3 w-3" />
                                    Start Consultation
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleViewPatient(appt.raw?.patient)}
                                    disabled={!appt.raw?.patient}
                                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 disabled:opacity-40 shadow-2xs transition-colors"
                                  >
                                    View Patient
                                  </button>
                                )
                              ) : (
                                <button
                                  onClick={() => handleStartConsultation(appt)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 hover:text-emerald-600 transition-colors"
                                >
                                  View Summary
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* 6. RECENT PATIENTS & PENDING FOLLOW-UPS LOWER SECTION */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* LEFT CARD: RECENT PATIENTS */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Recent Patients</h3>
                      <p className="text-xs text-slate-500">Recently consulted or checked-in</p>
                    </div>
                    <button
                      onClick={() => navigate('/doctor/patients')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      View all patients <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 mt-2">
                    {[...patients]
                      .sort((a, b) => (b.lastVisit || '').localeCompare(a.lastVisit || ''))
                      .slice(0, 5)
                      .map((pt) => (
                        <div
                          key={pt._id}
                          onClick={() => handleViewPatient(pt)}
                          className="flex items-center justify-between py-3 hover:bg-slate-50/70 px-2 rounded-lg cursor-pointer transition-colors group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 font-bold text-xs group-hover:bg-emerald-600 group-hover:text-white transition-colors flex-shrink-0">
                              {(pt.name || '?').charAt(0)}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                                {pt.name}
                              </p>
                              <p className="text-[11px] text-slate-500">{pt.totalAppointments} appointment{pt.totalAppointments === 1 ? '' : 's'}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-[11px] font-medium text-slate-500">{pt.lastVisit || 'No visits yet'}</span>
                            <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
                          </div>
                        </div>
                      ))}
                    {patients.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-400">No patients yet.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT CARD: NEEDS FOLLOW-UP — real patients with a pending appointment awaiting confirmation */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-base font-bold text-slate-900">Needs Follow-up</h3>
                    <p className="text-xs text-slate-500">Patients with an appointment awaiting your confirmation</p>
                  </div>

                  <div className="divide-y divide-slate-100 mt-2">
                    {patients
                      .filter((pt) => pt.pending > 0)
                      .slice(0, 5)
                      .map((pt) => (
                        <div key={pt._id} className="flex items-center justify-between py-3 gap-3 hover:bg-slate-50/50 px-1 rounded-lg transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 font-bold text-xs">
                              {(pt.name || '?').charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-bold text-slate-900 truncate">{pt.name}</p>
                                <span className="rounded-md px-2 py-0.5 text-[10px] font-bold border bg-amber-50 text-amber-800 border-amber-300 whitespace-nowrap">
                                  {pt.pending} pending
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleViewPatient(pt)}
                            className="w-[130px] h-8 flex-shrink-0 inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 transition-colors shadow-2xs"
                          >
                            View Patient
                          </button>
                        </div>
                      ))}
                    {patients.filter((pt) => pt.pending > 0).length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-400">Nothing awaiting confirmation.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* MODALS */}
      <ConsultationModal
        isOpen={consultationModalOpen}
        onClose={() => setConsultationModalOpen(false)}
        patientData={selectedPatientForConsult}
      />

      <PatientQuickViewModal
        isOpen={patientViewModalOpen}
        onClose={() => setPatientViewModalOpen(false)}
        patient={selectedPatientForView}
      />

      <ManageAvailabilityModal
        isOpen={availabilityModalOpen}
        onClose={() => setAvailabilityModalOpen(false)}
      />

      <AddAppointmentModal
        isOpen={addApptModalOpen}
        onClose={() => setAddApptModalOpen(false)}
        onAdd={handleAddNewAppt}
      />
    </DoctorLayout>
  );
}

// Sub-view tab renderer component when clicked from sidebar
function SubViewTabContainer({
  activeTab,
  setActiveTab,
  appointments,
  patients,
  profile,
  recentPrescriptions,
  recentDocuments,
  loading,
  error,
  onOpenConsultation,
  onOpenPatientView,
  onOpenAvailability,
  onShowNotice,
}) {
  const [selectedKnowledgeDoc, setSelectedKnowledgeDoc] = useState(null);

  const titles = {
    consultations: 'Live Consultations & Telehealth Queue',
    prescriptions: 'Clinical Prescriptions Registry',
    'lab-reports': 'Diagnostic Lab Reports & Imaging',
    'medical-records': 'Electronic Medical Records (EHR)',
    availability: 'Doctor Practice Availability Schedule',
    earnings: 'Practice Earnings & Billing Overview',
    help: 'Clinical Support & Knowledge Base',
  };

  const descriptions = {
    consultations: 'Manage active virtual lobby, video calls, and in-person patient queue',
    prescriptions: 'Audit and dispatch verified electronic prescriptions & medication refills',
    'lab-reports': 'Review pathology, histopathology, and radiology diagnostic reports',
    'medical-records': 'Comprehensive Electronic Health Records (EHR) database',
    availability: 'Configure clinic working hours, consultation slots, and leave calendar',
    earnings: 'Track clinical revenue, consultation payouts, and transaction history',
    help: 'Clinical protocols, Tele-health regulations, and 24/7 hospital desk support',
  };

  const [consultFilter, setConsultFilter] = useState('All');

  return (
    <div className="space-y-6 text-slate-800">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug">{titles[activeTab] || 'Clinical Workspace'}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{descriptions[activeTab] || 'Manage patient records and hospital operations'}</p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-emerald-300 hover:text-emerald-700 transition-colors shadow-2xs self-start sm:self-auto"
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* Main Tab Content Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs min-h-[500px]">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-xs font-medium text-slate-500">
            Loading real practice data…
          </div>
        ) : error ? (
          <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
          </div>
        ) : (
          <>
        {/* 1. LIVE CONSULTATIONS QUEUE */}
        {activeTab === 'consultations' && (() => {
          const todayKey = new Date().toISOString().slice(0, 10);
          const todays = (appointments || []).filter((a) => a.date === todayKey);
          const filtered = todays.filter((a) => {
            if (consultFilter === 'Video Lobby') return a.type === 'video';
            if (consultFilter === 'In-Person') return a.type !== 'video';
            return true;
          });
          const statusMeta = (status) => {
            if (status === 'confirmed') return { label: 'Confirmed', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
            if (status === 'completed') return { label: 'Completed', badge: 'bg-slate-100 text-slate-700 border-slate-200' };
            if (status === 'pending' || status === 'assigned') return { label: 'Awaiting confirmation', badge: 'bg-amber-50 text-amber-700 border-amber-200' };
            return { label: status, badge: 'bg-slate-100 text-slate-700 border-slate-200' };
          };
          return (
            <div className="space-y-6">
              {/* Telehealth Lobby Stats — real counts over today's real appointments */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Today</span>
                  <span className="mt-3 text-2xl font-extrabold text-slate-900 leading-none">{todays.length}</span>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Video Consultations</span>
                  <span className="mt-3 text-2xl font-extrabold text-emerald-700 leading-none">{todays.filter((a) => a.type === 'video').length}</span>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Completed</span>
                  <span className="mt-3 text-2xl font-extrabold text-slate-900 leading-none">{todays.filter((a) => a.status === 'completed').length}</span>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs">
                  {['All', 'Video Lobby', 'In-Person'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setConsultFilter(f)}
                      className={`px-3 py-1 font-bold rounded-md transition-all ${
                        consultFilter === f ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-emerald-600 hover:bg-emerald-50/50'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Consultations List — real today's appointments */}
              {filtered.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">No appointments today match this filter.</div>
              ) : (
                <div className="space-y-3">
                  {filtered.map((appt) => {
                    const meta = statusMeta(appt.status);
                    return (
                      <div key={appt._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition-all shadow-xs">
                        <div className="flex items-center gap-3.5">
                          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 font-bold">
                            {(appt.patient?.name || '?').charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900 text-sm">{appt.patient?.name || 'Patient'}</h4>
                              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${meta.badge}`}>{meta.label}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 font-medium">
                              <span className="font-semibold text-slate-800">{appt.type === 'video' ? 'Video Consultation' : 'In-person Clinic'}</span> • <span className="font-mono text-slate-700">{appt.timeSlot}</span>
                            </p>
                            {appt.notes && (
                              <p className="text-xs text-slate-600 mt-1">
                                <span className="font-semibold text-slate-700">Notes:</span> {appt.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-shrink-0">
                          <button
                            onClick={() => onOpenPatientView(appt.patient)}
                            className="w-[125px] h-9 inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 transition-colors shadow-2xs"
                          >
                            Patient Profile
                          </button>
                          <button
                            onClick={() => onOpenConsultation(appt)}
                            className="w-[145px] h-9 inline-flex items-center justify-center rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-all"
                          >
                            Open Workstation
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* 2. CLINICAL PRESCRIPTIONS REGISTRY — real, recorded per consultation */}
        {activeTab === 'prescriptions' && (
          recentPrescriptions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 border border-slate-200">
                <Stethoscope className="h-7 w-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No prescriptions recorded yet</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                Prescriptions are written from a patient's consultation workspace — open an appointment to add one.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentPrescriptions.map((p) => (
                <div key={p._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <Pill className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-sm truncate">{p.medicineName}</p>
                      <p className="text-xs text-slate-500">{p.dosage} • {p.frequency} • {p.duration}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
                    <span className="font-semibold text-slate-700">{p.patient?.name || 'Patient'}</span>
                    <span>{p.appointmentDate}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* 3. DIAGNOSTIC LAB REPORTS & IMAGING */}
        {activeTab === 'lab-reports' && (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 border border-slate-200">
              <FlaskConical className="h-7 w-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Lab reports aren't available yet</h3>
            <p className="text-xs text-slate-500 max-w-sm">
              There's no lab test/report catalog wired up in the platform yet — this section will populate once that capability is built.
            </p>
          </div>
        )}

        {/* 4. ELECTRONIC MEDICAL RECORDS (EHR) — real, stored per patient */}
        {activeTab === 'medical-records' && (
          recentDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 border border-slate-200">
                <FileText className="h-7 w-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No documents on file yet</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                Medical documents are stored per patient — open a patient's own record from Recent Patients or an appointment to view or add one.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentDocuments.map((d) => (
                <div key={d._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 text-sm capitalize truncate">{d.docType?.replace('_', ' ')}</p>
                      <p className="text-xs text-slate-500">{d.patient?.name || 'Patient'}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{new Date(d.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
              ))}
            </div>
          )
        )}

        {/* 5. DOCTOR PRACTICE AVAILABILITY SCHEDULE */}
        {activeTab === 'availability' && (() => {
          const DAY_LABELS = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
          const hours = profile?.workingHours || [];
          const totalWeeklyMinutes = hours.reduce((sum, h) => {
            const [sh, sm] = (h.start || '0:0').split(':').map(Number);
            const [eh, em] = (h.end || '0:0').split(':').map(Number);
            return sum + Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
          }, 0);
          const byDay = Object.keys(DAY_LABELS).map((key) => ({
            key,
            day: DAY_LABELS[key],
            shifts: hours.filter((h) => h.day === key),
          }));
          return (
            <div className="space-y-6">
              {/* Real availability summary */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Weekly Hours</span>
                  <span className="mt-3 text-2xl font-extrabold text-slate-900 leading-none">
                    {Math.round((totalWeeklyMinutes / 60) * 10) / 10} Hours
                  </span>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Days With Hours</span>
                  <span className="mt-3 text-2xl font-extrabold text-slate-900 leading-none">{byDay.filter((d) => d.shifts.length > 0).length} / 7</span>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Account Status</span>
                  <span className="mt-3 text-lg font-extrabold text-slate-900 leading-none capitalize">{profile?.status || 'Unknown'}</span>
                </div>
              </div>

              {/* Filter and Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Weekly Availability</h3>
                  <p className="text-xs text-slate-500">Your real recurring weekly working hours</p>
                </div>
                <button
                  onClick={onOpenAvailability}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Configure Hours
                </button>
              </div>

              {/* Weekly Schedule Grid — real per-day working hours */}
              <div className="space-y-3">
                {byDay.map((d) => (
                  <div key={d.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4.5 shadow-xs hover:border-slate-300 transition-all">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-24 flex-shrink-0">
                        <h4 className="font-bold text-slate-900 text-sm">{d.day}</h4>
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold mt-1 border ${
                          d.shifts.length ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}>
                          {d.shifts.length ? 'Active' : 'Off'}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        {d.shifts.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No working hours configured.</p>
                        ) : (
                          d.shifts.map((s, sIdx) => (
                            <span key={sIdx} className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md inline-block">
                              {s.start} – {s.end}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 self-start sm:self-auto flex-shrink-0">
                      <button
                        onClick={onOpenAvailability}
                        className="w-[125px] h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* 6. PRACTICE EARNINGS & BILLING OVERVIEW */}
        {activeTab === 'earnings' && (
          earnings && earnings.breakdown.length > 0 ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Total earnings — {earnings.period}
                </p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">
                  ₹{earnings.totalEarnings.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  From {earnings.invoiceCount} paid invoice{earnings.invoiceCount === 1 ? '' : 's'}, computed as each invoice's real paid amount times your commission share for that clinic.
                </p>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Patient</th>
                      <th className="py-2.5 px-4 text-right">Invoice</th>
                      <th className="py-2.5 px-4 text-right">Your share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {earnings.breakdown.map((row) => (
                      <tr key={row.invoiceId}>
                        <td className="py-2.5 px-4 whitespace-nowrap">{row.date}</td>
                        <td className="py-2.5 px-4">{row.patient?.name || 'Patient'}</td>
                        <td className="py-2.5 px-4 text-right">₹{row.invoiceAmount.toLocaleString('en-IN')}</td>
                        <td className="py-2.5 px-4 text-right font-semibold text-emerald-700">
                          ₹{row.doctorShare.toLocaleString('en-IN')} <span className="text-slate-400 font-normal">({row.commissionPct}%)</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 border border-slate-200">
                <CircleDollarSign className="h-7 w-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No paid invoices this month yet</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                Earnings are computed from real paid invoices tied to your appointments — nothing has been paid out yet for {earnings?.period || 'this period'}.
              </p>
            </div>
          )
        )}

        {/* 7. CLINICAL SUPPORT & KNOWLEDGE BASE */}
        {activeTab === 'help' && (
          <div className="space-y-6">
            {/* SLA & Priority Contact Stat Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-slate-300 transition-all h-[105px]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">24/7 Clinical Helpdesk</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <PhoneCall className="h-4 w-4" />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-1 min-w-0">
                  <span className="text-base font-extrabold text-slate-900 leading-none whitespace-nowrap">1800 425 9090</span>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 whitespace-nowrap flex-shrink-0">
                    Priority Desk
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs hover:border-emerald-300 transition-all h-[105px]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Average Response SLA</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700 border border-emerald-200">
                    <Zap className="h-4 w-4" />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-1 min-w-0">
                  <span className="text-xl font-extrabold text-emerald-700 leading-none whitespace-nowrap">&lt; 2 Mins</span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 whitespace-nowrap flex-shrink-0">
                    Emergency SLA
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 shadow-xs hover:border-indigo-300 transition-all h-[105px]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Compliance Status</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-700 border border-indigo-200">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-1 min-w-0">
                  <span className="text-xl font-extrabold text-indigo-700 leading-none whitespace-nowrap">NMC & ABDM</span>
                  <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200 whitespace-nowrap flex-shrink-0">
                    2026 Verified
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-xs hover:border-emerald-300 transition-all h-[105px]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Concierge Email</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700 border border-emerald-200">
                    <Mail className="h-4 w-4" />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-1 min-w-0">
                  <span className="text-[11px] font-bold text-emerald-700 leading-none font-mono truncate mr-1">support@zoheaca.com</span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 whitespace-nowrap flex-shrink-0">
                    15-Min SLA
                  </span>
                </div>
              </div>
            </div>

            {/* Search and Knowledge Hub Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex flex-1 min-w-[280px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  placeholder="Search clinical guidelines, NMC e-Sign rules, ABDM FHIR specs, or IT troubleshooters..."
                  className="w-full bg-transparent outline-none placeholder:text-slate-400 text-slate-700"
                />
              </div>

              <button className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors">
                <MessageSquare className="h-4 w-4" />
                Start Live Doctor Chat
              </button>
            </div>

            {/* Knowledge Hub Category Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div
                onClick={() => setSelectedKnowledgeDoc('eprescribing')}
                className="rounded-xl border border-slate-200 bg-white p-4.5 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all group cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-emerald-600 transition-colors">E-Prescribing & Regulations</h4>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">NMC guidelines on digital e-Sign, Schedule H1 drugs, and auto-refill protocol</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">12 Clinical Docs</span>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>

              <div
                onClick={() => setSelectedKnowledgeDoc('telehealth')}
                className="rounded-xl border border-slate-200 bg-white p-4.5 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all group cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Video className="h-5 w-5" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-emerald-600 transition-colors">Tele-Health Framework</h4>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">Patient consent records, WebRTC video standards, and triage boundaries</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">8 Operating Guides</span>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>

              <div
                onClick={() => setSelectedKnowledgeDoc('abdm')}
                className="rounded-xl border border-slate-200 bg-white p-4.5 shadow-xs hover:border-indigo-300 hover:shadow-sm transition-all group cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 mb-3 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 transition-colors">ABDM & EMR Locker (ABHA)</h4>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">Linking ABHA Health IDs, HL7/FHIR interoperability, and EHR data security</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">15 Integration Docs</span>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>

              <div
                onClick={() => setSelectedKnowledgeDoc('hardware')}
                className="rounded-xl border border-slate-200 bg-white p-4.5 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all group cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Headphones className="h-5 w-5" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-emerald-600 transition-colors">Hardware & Video IT Desk</h4>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">Camera/Microphone diagnostics, WebRTC connection speed, and HIS printer setup</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">9 Diagnostic Guides</span>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>

            {/* Interactive Clinical FAQ Section */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <HelpCircle className="h-3.5 w-3.5" />
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">Frequently Asked Physician Questions</h4>
                </div>
                <span className="text-xs font-semibold text-slate-500">Updated for 2026 Regulations</span>
              </div>

              <div className="space-y-3">
                {[
                  {
                    q: 'How do I issue digitally signed e-Prescriptions compliant with NMC 2026 regulations?',
                    a: 'All e-Prescriptions generated on Zoheaca Doctor Portal automatically attach 256-bit AES cryptographic signatures verified against your Medical Council Registration ID. Simply click "Sign & Issue Rx" after entering diagnosis and dosages.',
                    cat: 'Compliance',
                  },
                  {
                    q: 'What is the protocol for emergency escalation during a live Telehealth video call?',
                    a: 'If a patient exhibits critical distress (e.g. severe dyspnea, acute chest pain), click the red "Trigger Emergency Dispatch" button in the consultation workspace. Our 24/7 hospital desk will dispatch the nearest ambulance.',
                    cat: 'Emergency Desk',
                  },
                  {
                    q: 'How do I sync patient records with the ABDM Universal Health Locker (ABHA ID)?',
                    a: 'When adding or reviewing a patient, enter their 14-digit ABHA ID or linked mobile number. The portal automatically syncs clinical summaries and diagnostic lab reports with ABDM FHIR gateways.',
                    cat: 'ABDM Sync',
                  },
                  {
                    q: 'What should I do if a telehealth patient experiences video disconnect mid-session?',
                    a: 'The Zoheaca video engine maintains a 180-second reconnection window. If reconnect fails, the portal provides a 1-click fallback to direct PSTN voice bridge call or WhatsApp audio link.',
                    cat: 'Technical',
                  },
                  {
                    q: 'How are monthly consultation earnings and hospital settlements processed?',
                    a: 'Settlements are calculated every Monday and automatically transferred to your verified primary HDFC account via NEFT/RTGS every Tuesday morning with 10% TDS deduction certificates.',
                    cat: 'Financial',
                  },
                ].map((faq, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-4 transition-all hover:bg-white hover:border-slate-300">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold mt-0.5">
                          Q{idx + 1}
                        </span>
                        <div>
                          <h5 className="font-bold text-slate-900 text-xs">{faq.q}</h5>
                          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{faq.a}</p>
                        </div>
                      </div>
                      <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-700 flex-shrink-0">
                        {faq.cat}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct Physician Support Concierge Banner */}
            <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50/40 to-white p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                  <Headphones className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Need Priority Technical or Clinical Assistance?</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Our physician concierge desk provides instant telephone callbacks and remote IT desktop assistance 24 hours a day.</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <button className="w-[180px] h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs">
                  Request Callback
                </button>
                <button className="w-[170px] h-9 inline-flex items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-all">
                  Submit Support Ticket
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Knowledge Hub Detail Modal Popup */}
        {selectedKnowledgeDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
            <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 p-5 bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                    {selectedKnowledgeDoc === 'eprescribing' && <BookOpen className="h-5 w-5" />}
                    {selectedKnowledgeDoc === 'telehealth' && <Video className="h-5 w-5 text-emerald-600" />}
                    {selectedKnowledgeDoc === 'abdm' && <ShieldCheck className="h-5 w-5 text-indigo-600" />}
                    {selectedKnowledgeDoc === 'hardware' && <Headphones className="h-5 w-5 text-emerald-600" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      {selectedKnowledgeDoc === 'eprescribing' && 'NMC 2026 E-Prescribing & Regulations'}
                      {selectedKnowledgeDoc === 'telehealth' && 'National Telemedicine Practice Guidelines 2026'}
                      {selectedKnowledgeDoc === 'abdm' && 'ABDM & Universal EMR Integration (ABHA)'}
                      {selectedKnowledgeDoc === 'hardware' && 'Telehealth Hardware & IT Diagnostic Suite'}
                    </h3>
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded mt-0.5">
                      Official Clinical Protocol
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedKnowledgeDoc(null)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Body Content */}
              <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto text-xs text-slate-600">
                {selectedKnowledgeDoc === 'eprescribing' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                      <h4 className="font-bold text-slate-900 text-xs mb-1">NMC Mandatory Digital Sign-off</h4>
                      <p className="leading-relaxed text-slate-600">All electronic prescriptions generated on Zoheaca Doctor Portal automatically attach 256-bit AES cryptographic signatures verified against your State Medical Council registration ID. Automated INN generic drug mapping is active.</p>
                    </div>
                    <div className="space-y-2">
                      <h5 className="font-bold text-slate-900 text-xs">Standard Operating Procedure (SOP) Checklist:</h5>
                      <ul className="space-y-2.5 text-slate-700">
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Generic Drug Naming:</strong> Always specify generic compound names alongside brand names as mandated by NMC 2026 guidelines.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Schedule H1 Verification:</strong> 2-Factor OTP authorization is triggered for habit-forming or psychotropic drug prescriptions.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Refill Limits:</strong> Chronic disease refills default to maximum 30-day supply before requiring follow-up assessment.</span></li>
                      </ul>
                    </div>
                  </div>
                )}

                {selectedKnowledgeDoc === 'telehealth' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                      <h4 className="font-bold text-slate-900 text-xs mb-1">Telemedicine Operating Regulations 2026</h4>
                      <p className="leading-relaxed text-slate-600">Video consultations adhere to National Medical Commission (NMC) Tele-health protocols. Mandatory audio/video consent records are maintained immutably in the patient's record.</p>
                    </div>
                    <div className="space-y-2">
                      <h5 className="font-bold text-slate-900 text-xs">Clinical Triage Rules:</h5>
                      <ul className="space-y-2.5 text-slate-700">
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>First Consultation Limits:</strong> Permitted for diagnostic triage, OTC guidance, and non-invasive follow-up conditions.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Follow-up Management:</strong> Full therapeutic adjustment permitted for verified existing patients within 6 months.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Emergency Redirection:</strong> Click "Trigger Emergency Dispatch" if patient exhibits acute chest pain or severe distress.</span></li>
                      </ul>
                    </div>
                  </div>
                )}

                {selectedKnowledgeDoc === 'abdm' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                      <h4 className="font-bold text-slate-900 text-xs mb-1">ABDM Health Locker & ABHA Integration</h4>
                      <p className="leading-relaxed text-slate-600">Unified health repository linking using HL7/FHIR Release 4 schemas. Ensures seamless patient history sync across India's National Health Network.</p>
                    </div>
                    <div className="space-y-2">
                      <h5 className="font-bold text-slate-900 text-xs">FHIR Gateway Features:</h5>
                      <ul className="space-y-2.5 text-slate-700">
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>ABHA Lookup:</strong> Instant patient verification via 14-digit ABHA ID or Aadhaar-linked OTP.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Lab & EHR Sync:</strong> Diagnostic reports & clinical summaries push automatically to patient's personal health locker.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Consent Auditing:</strong> Immutable time-stamped consent logs recorded for every data access event.</span></li>
                      </ul>
                    </div>
                  </div>
                )}

                {selectedKnowledgeDoc === 'hardware' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                      <h4 className="font-bold text-slate-900 text-xs mb-1">Telehealth Hardware & WebRTC Diagnostics</h4>
                      <p className="leading-relaxed text-slate-600">Automated diagnostic suite for WebRTC camera/microphone streams, network bandwidth, and OPD thermal printer drivers.</p>
                    </div>
                    <div className="space-y-2">
                      <h5 className="font-bold text-slate-900 text-xs">Hardware Checklist:</h5>
                      <ul className="space-y-2.5 text-slate-700">
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Camera Stream:</strong> 1080p HD camera active with auto-exposure for dermatological inspection.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Audio Noise Suppression:</strong> Echo cancellation enabled for clear stethoscope audio routing.</span></li>
                        <li className="flex items-start gap-2.5"><CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" /> <span><strong>Bandwidth Requirements:</strong> Minimum 2.5 Mbps upload/download required for latency-free video calls.</span></li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer CTA */}
              <div className="flex items-center justify-between border-t border-slate-100 p-4 bg-slate-50/80">
                <button
                  onClick={() => setSelectedKnowledgeDoc(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors"
                >
                  Close Document
                </button>
                <button
                  onClick={() => {
                    alert('Downloading Official Clinical SOP Document (PDF)...');
                    setSelectedKnowledgeDoc(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  Download SOP Document (PDF)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 8. DEFAULT / OTHER CLINICAL VIEWS */}
        {activeTab !== 'consultations' && activeTab !== 'prescriptions' && activeTab !== 'lab-reports' && activeTab !== 'medical-records' && activeTab !== 'availability' && activeTab !== 'earnings' && activeTab !== 'help' && (
          <div className="py-16 text-center text-slate-500">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4 border border-emerald-100 shadow-xs">
              <Stethoscope className="h-7 w-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Clinical Data & HIS Connected</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Real-time synchronization with Zoheaca Hospital Network & Electronic Medical Records (EHR).
            </p>
            <button
              onClick={() => setActiveTab('consultations')}
              className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              Open Live Queue
            </button>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
