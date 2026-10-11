import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PatientLayout from './PatientLayout';
import {
  myAppointments,
  getAppointmentConsultation,
} from '../../api/appointments';
import { getDoctor } from '../../api/doctors';
import { listMyDocuments, viewDocumentFile } from '../../api/documents';
import { getMyPatientProfile } from '../../api/patients';
import { listMyLabBookings } from '../../api/labs';
import {
  Calendar,
  Clock,
  Stethoscope,
  Pill,
  FlaskConical,
  FolderHeart,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Eye,
  Download,
  ExternalLink,
  Plus,
  Building2,
  User,
  Phone,
  ShieldCheck,
  Activity,
  HeartPulse,
  X,
  ChevronRight,
  Sparkles,
  Info,
  BadgeAlert,
} from 'lucide-react';

const DOCTYPE_LABEL = {
  prescription: 'Prescription',
  report: 'Diagnostic Report',
  lab_result: 'Lab Result',
  scan: 'Medical Scan',
  document: 'Medical Document',
  other: 'Clinical Document',
};

const APPT_STATUS_LABEL = {
  pending: 'Pending Confirmation',
  assigned: 'Pending Confirmation',
  confirmed: 'Confirmed',
  completed: 'Completed',
  no_show: 'No-show',
  cancelled: 'Cancelled',
  rejected: 'Declined',
  blocked: 'Blocked',
};

const APPT_TYPE_LABEL = {
  clinic: 'In-Person Consultation',
  video: 'Video Consultation',
  home_visit: 'Home Visit',
};

const LAB_STATUS_LABEL = {
  pending: 'Pending',
  scheduled: 'Scheduled',
  collected: 'Sample Collected',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function Dashboard() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  // ── Real Data States (Direct from PostgreSQL APIs via session token) ──
  const [appointments, setAppointments] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Health Records Tab: 'all' | 'consultations' | 'prescriptions' | 'lab' | 'documents'
  const [activeRecordsTab, setActiveRecordsTab] = useState('all');

  // Detail Modal States
  const [activeConsultationModal, setActiveConsultationModal] = useState(null);
  const [activePrescriptionModal, setActivePrescriptionModal] = useState(null);
  const [activeLabReportModal, setActiveLabReportModal] = useState(null);
  const [documentLoadingId, setDocumentLoadingId] = useState(null);

  // Load authenticated patient's real medical records
  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // Every query strictly derives the patient identity on the backend
      // from req.user.id — no patientId is accepted from frontend authority.
      const [apptsRes, docsRes, profileRes, labBookingsRes] = await Promise.all([
        myAppointments().catch(() => []),
        listMyDocuments().catch(() => []),
        getMyPatientProfile().catch(() => null),
        listMyLabBookings().catch(() => []),
      ]);

      const rawAppointments = apptsRes || [];
      setAppointments(rawAppointments);
      setDocuments(docsRes || []);
      setPatientProfile(profileRes?.profile || null);

      // Lab Reports derived from real bookings
      const mappedLabs = (labBookingsRes || []).map((booking) => ({
        id: booking.id,
        testName: booking.test?.name || 'Diagnostic Lab Test',
        labName: booking.organization?.name || 'Certified Lab',
        status: LAB_STATUS_LABEL[booking.status] || (booking.resultAvailableAt ? 'Completed' : 'Pending'),
        rawStatus: booking.status,
        resultAvailableAt: booking.resultAvailableAt,
        date: formatDisplayDate((booking.resultAvailableAt || booking.createdAt)?.slice(0, 10)),
        summary: booking.resultSummary || 'No summary recorded yet',
        items: booking.resultItems || [],
      }));
      setLabReports(mappedLabs);

      // Fetch doctor info & consultations for real appointments
      const uniqueDoctorIds = [...new Set(rawAppointments.map((a) => a.doctor?.id).filter(Boolean))];
      const [doctorInfos, consultsRes] = await Promise.all([
        Promise.all(uniqueDoctorIds.map((id) => getDoctor(id).catch(() => null))),
        Promise.all(rawAppointments.map((a) => getAppointmentConsultation(a.id).catch(() => null))),
      ]);

      const doctorMap = {};
      uniqueDoctorIds.forEach((id, idx) => {
        const doc = doctorInfos[idx];
        if (doc) {
          const primaryOrg = doc.organizations?.find((o) => o.isPrimary) || doc.organizations?.[0];
          doctorMap[id] = {
            specialty: doc.profile?.specialty || 'General Practitioner',
            clinicName: primaryOrg?.clinicName || 'Zoheaca Medical Center',
          };
        }
      });

      const visitsList = [];
      const rxList = [];

      rawAppointments.forEach((appt, idx) => {
        const docInfo = doctorMap[appt.doctor?.id] || {
          specialty: 'Specialist',
          clinicName: 'Medical Facility',
        };
        const consult = consultsRes[idx];

        // Completed or consultation-recorded visit
        if (consult || appt.status === 'completed') {
          visitsList.push({
            appointmentId: appt.id,
            doctorName: appt.doctor?.name ? (appt.doctor.name.startsWith('Dr.') ? appt.doctor.name : `Dr. ${appt.doctor.name}`) : 'Doctor',
            specialty: docInfo.specialty,
            clinicName: docInfo.clinicName,
            date: formatDisplayDate(appt.date),
            rawDate: appt.date,
            time: appt.timeSlot || '—',
            type: APPT_TYPE_LABEL[appt.type] || appt.type,
            status: APPT_STATUS_LABEL[appt.status] || appt.status,
            diagnosis: consult?.diagnosis || 'No diagnosis recorded',
            summary: consult?.summary || appt.notes || 'Routine consultation',
            precautions: consult?.precautions || '',
            medicines: consult?.medicines || [],
          });
        }

        // Real Prescriptions: only where doctor recorded actual medicines
        if (consult && Array.isArray(consult.medicines) && consult.medicines.length > 0) {
          rxList.push({
            id: consult.id || `rx-${appt.id}`,
            appointmentId: appt.id,
            doctorName: appt.doctor?.name ? (appt.doctor.name.startsWith('Dr.') ? appt.doctor.name : `Dr. ${appt.doctor.name}`) : 'Doctor',
            specialty: docInfo.specialty,
            clinicName: docInfo.clinicName,
            date: formatDisplayDate(appt.date),
            diagnosis: consult.diagnosis || 'Prescribed treatment',
            medicines: consult.medicines,
            precautions: consult.precautions,
          });
        }
      });

      setConsultations(visitsList);
      setPrescriptions(rxList);
    } catch (err) {
      setLoadError('Unable to load your medical records. Please verify your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Securely view document with authenticated blob
  const handleViewDocument = async (docId) => {
    try {
      setDocumentLoadingId(docId);
      const blobUrl = await viewDocumentFile(docId);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      alert('Unable to securely decrypt and view this medical document. Please try again.');
    } finally {
      setDocumentLoadingId(null);
    }
  };

  // ── Metrics Calculation (Strictly Real Data, No Double-Counting) ──
  const todayStr = new Date().toISOString().slice(0, 10);

  // Upcoming Appointments: pending, assigned, or confirmed where date >= today
  const upcomingAppointments = useMemo(() => {
    return appointments
      .filter((a) => ['pending', 'assigned', 'confirmed'].includes(a.status) && a.date >= todayStr)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [appointments, todayStr]);

  const nextAppointment = upcomingAppointments[0] || null;

  // Unique completed health records
  const totalHealthRecordsCount = consultations.length + documents.length;

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <PatientLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-700 p-6 sm:p-8 text-white shadow-lg">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-emerald-100 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="h-4 w-4 text-emerald-300" />
                <span>Patient Health Portal • {todayFormatted}</span>
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Welcome back, {user?.name || 'Patient'}
              </h1>
              <p className="mt-1 text-sm text-emerald-100 max-w-2xl leading-relaxed">
                Your centralized digital health records, active prescriptions, and upcoming consultations — securely connected to your healthcare providers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/patient/doctors"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 shadow-sm transition-all hover:bg-emerald-50 active:scale-98"
              >
                <Plus className="h-4 w-4 text-emerald-700" />
                Book Consultation
              </Link>
              <Link
                to="/patient/health-records"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-800/60 border border-emerald-400/30 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-800/80 active:scale-98"
              >
                <FolderHeart className="h-4 w-4" />
                All Records
              </Link>
            </div>
          </div>
        </div>

        {/* Load Error Alert if any */}
        {loadError && (
          <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-4 border border-amber-200 text-amber-800">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm font-medium">{loadError}</p>
          </div>
        )}

        {/* Summary Metric Cards (Real PostgreSQL Data — 0 when empty) */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Upcoming Appointments */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Upcoming Visits</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {loading ? '—' : upcomingAppointments.length}
              </span>
              <p className="mt-1 text-xs text-slate-500">
                {upcomingAppointments.length === 1 ? '1 appointment scheduled' : `${upcomingAppointments.length} appointments scheduled`}
              </p>
            </div>
          </div>

          {/* 2. Health Records */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Health Records</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <FolderHeart className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {loading ? '—' : totalHealthRecordsCount}
              </span>
              <p className="mt-1 text-xs text-slate-500">
                {consultations.length} visits • {documents.length} documents
              </p>
            </div>
          </div>

          {/* 3. Prescriptions */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Prescriptions</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Pill className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {loading ? '—' : prescriptions.length}
              </span>
              <p className="mt-1 text-xs text-slate-500">
                {prescriptions.length === 0 ? 'No active prescriptions' : `${prescriptions.length} recorded regimens`}
              </p>
            </div>
          </div>

          {/* 4. Lab Reports */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lab Reports</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <FlaskConical className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {loading ? '—' : labReports.length}
              </span>
              <p className="mt-1 text-xs text-slate-500">
                {labReports.length === 0 ? 'No lab orders recorded' : `${labReports.length} test bookings`}
              </p>
            </div>
          </div>
        </div>

        {/* Two-Column Section: Upcoming Appointment & Medical Profile */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Next Scheduled Appointment (2 cols) */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Calendar className="h-4 w-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900">Next Upcoming Appointment</h2>
              </div>
              <Link
                to="/patient/appointments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
              >
                View All Appointments
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-sm text-slate-400">Loading appointment schedule...</div>
            ) : nextAppointment ? (
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5 rounded-xl bg-emerald-50/40 border border-emerald-100/80 p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white font-bold shadow-xs">
                    <Stethoscope className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {nextAppointment.doctor?.name ? (nextAppointment.doctor.name.startsWith('Dr.') ? nextAppointment.doctor.name : `Dr. ${nextAppointment.doctor.name}`) : 'Doctor Specialist'}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {APPT_TYPE_LABEL[nextAppointment.type] || nextAppointment.type}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1 font-medium text-slate-800">
                        <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                        {formatDisplayDate(nextAppointment.date)}
                      </span>
                      <span className="flex items-center gap-1 font-medium text-slate-800">
                        <Clock className="h-3.5 w-3.5 text-emerald-600" />
                        {nextAppointment.timeSlot || 'Scheduled Time'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    {APPT_STATUS_LABEL[nextAppointment.status] || nextAppointment.status}
                  </span>
                  <Link
                    to="/patient/appointments"
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-400">
                  <Calendar className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">No upcoming appointments scheduled</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Need clinical care? Connect with top specialists and book an instant consultation.
                </p>
                <Link
                  to="/patient/doctors"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Find a Doctor
                </Link>
              </div>
            )}
          </div>

          {/* Patient Health Profile Card (1 col) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <Activity className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">Patient Medical Profile</h2>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                  <span className="text-xs font-medium text-slate-500">Blood Group</span>
                  <span className="text-xs font-bold text-slate-800">
                    {patientProfile?.bloodGroup || 'Not Specified'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                  <span className="text-xs font-medium text-slate-500">Gender</span>
                  <span className="text-xs font-bold text-slate-800 capitalize">
                    {patientProfile?.gender || 'Not Specified'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                  <span className="text-xs font-medium text-slate-500">Emergency Contact</span>
                  <span className="text-xs font-bold text-slate-800">
                    {patientProfile?.emergencyContactName || 'None Listed'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link
                to="/patient/settings"
                className="flex items-center justify-between text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <span>Update Clinical Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* ── HEALTH RECORDS CENTRAL HUB (MAIN FEATURE) ── */}
        <div className="rounded-3xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
          {/* Section Header */}
          <div className="border-b border-slate-100 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <FolderHeart className="h-4 w-4" />
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">Health Records</h2>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Your complete healthcare history in one place — consultations, diagnoses, doctor prescriptions, and lab test results.
                </p>
              </div>
              <Link
                to="/patient/health-records"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 border border-emerald-200/60 hover:bg-emerald-100 transition-colors"
              >
                <span>Open Full Records Hub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Category Filter Tabs */}
            <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-100 pb-1">
              {[
                { key: 'all', label: 'All Records', count: consultations.length + prescriptions.length + labReports.length + documents.length },
                { key: 'consultations', label: 'Consultations & Visits', count: consultations.length },
                { key: 'prescriptions', label: 'Prescriptions', count: prescriptions.length },
                { key: 'lab', label: 'Lab Reports', count: labReports.length },
                { key: 'documents', label: 'Medical Documents', count: documents.length },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveRecordsTab(tab.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeRecordsTab === tab.key
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      activeRecordsTab === tab.key
                        ? 'bg-emerald-700 text-emerald-100'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {loading ? '…' : tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Records Content Area */}
          <div className="p-6 sm:p-8">
            {loading ? (
              <div className="py-16 text-center text-sm text-slate-400">Loading your medical records...</div>
            ) : (
              <div className="space-y-8">
                {/* 1. Consultations / Visits Section */}
                {(activeRecordsTab === 'all' || activeRecordsTab === 'consultations') && (
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <Stethoscope className="h-4 w-4 text-emerald-600" />
                        Recent Consultations & Clinical Visits
                      </h3>
                      <span className="text-xs text-slate-400">{consultations.length} records</span>
                    </div>

                    {consultations.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                        <Stethoscope className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-2 text-sm font-semibold text-slate-700">No records available yet</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Doctor consultations and clinical notes will appear here once recorded.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200/80">
                            <tr>
                              <th className="px-4 py-3">Doctor & Specialty</th>
                              <th className="px-4 py-3">Date</th>
                              <th className="px-4 py-3">Diagnosis</th>
                              <th className="px-4 py-3">Prescription</th>
                              <th className="px-4 py-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {consultations.slice(0, 5).map((visit) => (
                              <tr key={visit.appointmentId} className="hover:bg-slate-50/70 transition-colors">
                                <td className="px-4 py-3.5">
                                  <p className="font-bold text-slate-900">{visit.doctorName}</p>
                                  <p className="text-[11px] text-slate-500">{visit.specialty} • {visit.clinicName}</p>
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                                  {visit.date}
                                </td>
                                <td className="px-4 py-3.5">
                                  <span className="font-medium text-slate-800">{visit.diagnosis}</span>
                                </td>
                                <td className="px-4 py-3.5">
                                  {visit.medicines?.length > 0 ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                      <Pill className="h-3 w-3" />
                                      {visit.medicines.length} Medicine(s)
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">None</span>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setActiveConsultationModal(visit)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Prescriptions Section */}
                {(activeRecordsTab === 'all' || activeRecordsTab === 'prescriptions') && (
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <Pill className="h-4 w-4 text-emerald-600" />
                        Doctor Prescriptions
                      </h3>
                      <span className="text-xs text-slate-400">{prescriptions.length} records</span>
                    </div>

                    {prescriptions.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                        <Pill className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-2 text-sm font-semibold text-slate-700">No records available yet</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Prescribed medicines from verified consultations will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {prescriptions.slice(0, 4).map((rx) => (
                          <div
                            key={rx.id}
                            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-emerald-200 hover:shadow-sm"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="text-sm font-bold text-slate-900">{rx.doctorName}</h4>
                                <p className="text-xs text-slate-500">{rx.specialty} • {rx.date}</p>
                              </div>
                              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                Active Rx
                              </span>
                            </div>

                            <p className="mt-3 text-xs text-slate-700">
                              <span className="font-semibold text-slate-900">Diagnosis:</span> {rx.diagnosis}
                            </p>

                            {/* Medicines List Preview */}
                            <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                              {rx.medicines.slice(0, 3).map((med, idx) => (
                                <div key={idx} className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-slate-800">{med.name}</span>
                                  <span className="text-slate-500 text-[11px]">{med.dosage} ({med.frequency})</span>
                                </div>
                              ))}
                              {rx.medicines.length > 3 && (
                                <p className="text-[11px] text-slate-400 italic">
                                  +{rx.medicines.length - 3} more medicine(s)
                                </p>
                              )}
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() => setActivePrescriptionModal(rx)}
                                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                              >
                                View Prescription Details
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Lab Reports Section */}
                {(activeRecordsTab === 'all' || activeRecordsTab === 'lab') && (
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <FlaskConical className="h-4 w-4 text-emerald-600" />
                        Diagnostic Lab Reports
                      </h3>
                      <span className="text-xs text-slate-400">{labReports.length} records</span>
                    </div>

                    {labReports.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                        <FlaskConical className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-2 text-sm font-semibold text-slate-700">No records available yet</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Ordered lab tests and verified digital results will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200/80">
                            <tr>
                              <th className="px-4 py-3">Test Name & Lab</th>
                              <th className="px-4 py-3">Test Date</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3">Summary / Finding</th>
                              <th className="px-4 py-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {labReports.slice(0, 5).map((lab) => (
                              <tr key={lab.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="px-4 py-3.5">
                                  <p className="font-bold text-slate-900">{lab.testName}</p>
                                  <p className="text-[11px] text-slate-500">{lab.labName}</p>
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                                  {lab.date}
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                      lab.rawStatus === 'completed' || !!lab.resultAvailableAt
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : lab.rawStatus === 'cancelled'
                                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {lab.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 max-w-xs truncate text-slate-700">
                                  {lab.summary}
                                </td>
                                <td className="px-4 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setActiveLabReportModal(lab)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View Report
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Uploaded Medical Documents Section */}
                {(activeRecordsTab === 'all' || activeRecordsTab === 'documents') && (
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <FileText className="h-4 w-4 text-emerald-600" />
                        Medical Documents & Clinical Uploads
                      </h3>
                      <span className="text-xs text-slate-400">{documents.length} records</span>
                    </div>

                    {documents.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                        <FileText className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-2 text-sm font-semibold text-slate-700">No records available yet</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Uploaded discharge summaries, medical scans, and reports will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {documents.slice(0, 6).map((doc) => (
                          <div
                            key={doc.id}
                            className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-emerald-200 hover:shadow-sm transition-all"
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <FileText className="h-5 w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="truncate text-xs font-bold text-slate-900">
                                  {DOCTYPE_LABEL[doc.docType] || 'Medical Document'}
                                </h4>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {formatDisplayDate(doc.createdAt?.slice(0, 10))}
                                </p>
                                <span className="mt-1 inline-block text-[10px] font-medium text-slate-400">
                                  {doc.fileSize ? `${(doc.fileSize / 1024).toFixed(0)} KB` : 'Secured Document'}
                                </span>
                              </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                              <button
                                type="button"
                                disabled={documentLoadingId === doc.id}
                                onClick={() => handleViewDocument(doc.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
                              >
                                {documentLoadingId === doc.id ? (
                                  <span>Decrypting...</span>
                                ) : (
                                  <>
                                    <Download className="h-3.5 w-3.5" />
                                    View / Download
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MODAL 1: CONSULTATION DETAIL VIEWER ── */}
      {activeConsultationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Consultation Details</h3>
                  <p className="text-xs text-slate-500">
                    {activeConsultationModal.doctorName} • {activeConsultationModal.specialty}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveConsultationModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 text-xs">
                <div>
                  <span className="text-slate-500">Consultation Date</span>
                  <p className="font-bold text-slate-800 mt-0.5">{activeConsultationModal.date}</p>
                </div>
                <div>
                  <span className="text-slate-500">Facility / Clinic</span>
                  <p className="font-bold text-slate-800 mt-0.5">{activeConsultationModal.clinicName}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Clinical Diagnosis</h4>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                  {activeConsultationModal.diagnosis}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Doctor's Clinical Notes</h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl leading-relaxed">
                  {activeConsultationModal.summary}
                </p>
              </div>

              {activeConsultationModal.precautions && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Precautions & Advice</h4>
                  <p className="mt-1.5 text-xs text-slate-700 bg-amber-50/60 p-3 rounded-xl border border-amber-200/60">
                    {activeConsultationModal.precautions}
                  </p>
                </div>
              )}

              {activeConsultationModal.medicines?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Prescribed Medicines</h4>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden text-xs">
                    {activeConsultationModal.medicines.map((m, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-white">
                        <div>
                          <p className="font-bold text-slate-900">{m.name}</p>
                          <p className="text-[11px] text-slate-500">{m.dosage} • {m.frequency}</p>
                        </div>
                        <span className="text-xs text-slate-600">{m.duration}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setActiveConsultationModal(null)}
                className="rounded-xl bg-slate-100 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: PRESCRIPTION DETAIL VIEWER ── */}
      {activePrescriptionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Pill className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Prescription Details</h3>
                  <p className="text-xs text-slate-500">
                    {activePrescriptionModal.doctorName} • {activePrescriptionModal.date}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePrescriptionModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div className="rounded-xl bg-emerald-50/50 p-3.5 border border-emerald-100 text-xs">
                <span className="font-semibold text-emerald-900">Diagnosis:</span>
                <span className="ml-1 text-emerald-800">{activePrescriptionModal.diagnosis}</span>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Medication Schedule</h4>
                <div className="overflow-hidden rounded-xl border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 font-semibold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-2.5">Medicine Name</th>
                        <th className="px-3.5 py-2.5">Dosage</th>
                        <th className="px-3.5 py-2.5">Frequency</th>
                        <th className="px-3.5 py-2.5">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activePrescriptionModal.medicines.map((m, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="px-3.5 py-2.5 font-bold text-slate-900">{m.name}</td>
                          <td className="px-3.5 py-2.5 text-slate-600">{m.dosage}</td>
                          <td className="px-3.5 py-2.5 text-slate-600">{m.frequency}</td>
                          <td className="px-3.5 py-2.5 text-slate-600">{m.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {activePrescriptionModal.precautions && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Diet & Precautions</h4>
                  <p className="mt-1.5 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl leading-relaxed">
                    {activePrescriptionModal.precautions}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setActivePrescriptionModal(null)}
                className="rounded-xl bg-slate-100 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: LAB REPORT DETAIL VIEWER ── */}
      {activeLabReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <FlaskConical className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{activeLabReportModal.testName}</h3>
                  <p className="text-xs text-slate-500">{activeLabReportModal.labName} • {activeLabReportModal.date}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveLabReportModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 text-xs">
                <span className="text-slate-500 font-medium">Diagnostic Status</span>
                <span
                  className={`font-semibold rounded-full px-2.5 py-0.5 ${
                    activeLabReportModal.rawStatus === 'completed' || activeLabReportModal.resultAvailableAt
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {activeLabReportModal.status}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Summary / Findings</h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-800 bg-emerald-50/40 p-3 rounded-xl border border-emerald-100/80 leading-relaxed">
                  {activeLabReportModal.summary}
                </p>
              </div>

              {activeLabReportModal.items?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Test Parameters</h4>
                  <div className="overflow-hidden rounded-xl border border-slate-200/80">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 font-semibold text-slate-700 border-b border-slate-200">
                        <tr>
                          <th className="px-3.5 py-2.5">Parameter</th>
                          <th className="px-3.5 py-2.5">Result</th>
                          <th className="px-3.5 py-2.5">Reference Range</th>
                          <th className="px-3.5 py-2.5">Flag</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeLabReportModal.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-3.5 py-2.5 font-bold text-slate-900">{item.parameterName}</td>
                            <td className="px-3.5 py-2.5 font-semibold text-slate-800">
                              {item.value} {item.unit || ''}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-500">{item.referenceRange || '—'}</td>
                            <td className="px-3.5 py-2.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  !item.flag || item.flag.toLowerCase() === 'normal'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {item.flag || 'Normal'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setActiveLabReportModal(null)}
                className="rounded-xl bg-slate-100 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </PatientLayout>
  );
}
