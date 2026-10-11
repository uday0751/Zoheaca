import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo, { ZoheacaLogoMark } from '../../components/brand/ZoheacaLogo';
import { myAppointments, getAppointmentConsultation } from '../../api/appointments';
import { getDoctor } from '../../api/doctors';
import { listMyDocuments, viewDocumentFile } from '../../api/documents';
import { getMyPatientProfile } from '../../api/patients';
import { listMyLabBookings } from '../../api/labs';
import {
  Search,
  MapPin,
  ChevronDown,
  Star,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  Phone,
  X,
  Menu,
  ChevronRight,
  Stethoscope,
  Building2,
  FlaskConical,
  Award,
  Sparkles,
  Heart,
  ShieldCheck,
  Check,
  AlertCircle,
  Share2,
  SlidersHorizontal,
  ArrowRight,
  Filter,
  CheckCircle,
  ExternalLink,
  Info,
  Pill,
  HeartPulse,
  Microscope,
  FileText,
  Home,
  Download,
  QrCode,
  Sparkle,
  Plus,
  Users,
  Activity,
  CreditCard,
  CheckCheck,
  Printer,
  ChevronUp,
  HelpCircle,
  Bot,
  MessageSquare,
  UploadCloud,
  FileCheck,
  Eye,
  CalendarDays,
  FileSpreadsheet,
  BadgeCheck,
  FileImage,
  FolderOpen,
  History,
  Lock,
  Edit3,
  Trash2,
  Paperclip,
  CheckSquare
} from 'lucide-react';

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'PT';
}

const DOCTYPE_LABEL = {
  prescription: 'Prescription', report: 'Report', lab_result: 'Lab Result',
  scan: 'Scan', document: 'Document', other: 'Document',
};
const APPT_STATUS_LABEL = {
  pending: 'Pending Confirmation', assigned: 'Pending Confirmation', confirmed: 'Confirmed',
  completed: 'Completed', no_show: 'No-show', cancelled: 'Cancelled', rejected: 'Declined', blocked: 'Blocked',
};
const APPT_TYPE_LABEL = { clinic: 'In-Person', video: 'Video Consultation', home_visit: 'Home Visit' };

function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Maps a real appointment + its (optional) consultation + doctor-profile
// enrichment into the "doctor visit" shape this page's cards read.
// Fields with no real backing (vitals, a separate follow-up date) are
// left undefined — the JSX below already renders those defensively.
function mapVisit(appt, info, consultation) {
  return {
    id: appt.id,
    doctorName: appt.doctor?.name || 'Doctor',
    specialization: info?.specialty,
    hospitalName: info?.clinicName,
    visitDate: formatDisplayDate(appt.date),
    visitType: APPT_TYPE_LABEL[appt.type] || appt.type,
    reasonForVisit: appt.notes || 'No reason provided at booking.',
    diagnosis: consultation?.diagnosis || 'No diagnosis recorded yet',
    clinicalNotes: consultation?.summary,
    status: APPT_STATUS_LABEL[appt.status] || appt.status,
    type: APPT_TYPE_LABEL[appt.type] || appt.type,
  };
}

// A "prescription" only exists where a doctor has actually recorded a
// consultation with medicines on a real appointment — never fabricated.
function mapPrescription(appt, info, consultation) {
  return {
    id: consultation.id || appt.id,
    doctorName: appt.doctor?.name || 'Doctor',
    specialization: info?.specialty,
    hospitalName: info?.clinicName,
    prescriptionDate: formatDisplayDate(appt.date),
    diagnosis: consultation.diagnosis || 'Not specified',
    status: 'Recorded',
    medicines: consultation.medicines || [],
    dietAdvice: consultation.precautions,
    followUpDate: APPT_STATUS_LABEL[appt.status] || appt.status,
  };
}

const LAB_STATUS_LABEL = {
  pending: 'Pending',
  scheduled: 'Scheduled',
  collected: 'Sample Collected',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

// Only bookings with real results (resultAvailableAt set) are shown as
// "reports" here — a booking still pending/scheduled belongs in the
// LabTests booking tracker, not the patient's completed medical records.
function mapLabReport(booking) {
  const isCompleted = booking.status === 'completed' || !!booking.resultAvailableAt;
  return {
    id: booking.id,
    badgeColor: isCompleted
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : booking.status === 'cancelled'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : 'bg-amber-50 text-amber-700 border-amber-200',
    reportStatus: LAB_STATUS_LABEL[booking.status] || (isCompleted ? 'Completed' : 'Pending'),
    testName: booking.test?.name || 'Lab Test',
    labName: booking.organization?.name || 'Lab',
    testDate: formatDisplayDate((booking.resultAvailableAt || booking.createdAt)?.slice(0, 10)),
    overallFinding: booking.resultSummary || 'No summary provided',
    fileFormat: 'Digital Record',
    fileSize: '—',
    labAddress: '',
    doctorReferred: 'Self-booked',
    doctorNotes: booking.resultSummary || '',
    parameters: (booking.resultItems || []).map((p) => ({
      name: p.parameterName,
      result: `${p.value}${p.unit ? ` ${p.unit}` : ''}`,
      normal: p.referenceRange || '—',
      status: p.flag ? p.flag.charAt(0).toUpperCase() + p.flag.slice(1) : 'Normal',
    })),
  };
}

function mapDocument(doc) {
  return {
    id: doc.id,
    title: DOCTYPE_LABEL[doc.docType] || 'Document',
    documentType: DOCTYPE_LABEL[doc.docType] || 'Document',
    category: doc.docType,
    documentDate: formatDisplayDate(doc.createdAt?.slice(0, 10)),
    fileSize: doc.fileSize ? `${(doc.fileSize / 1024).toFixed(0)} KB` : undefined,
    fileFormat: doc.fileMime,
    _raw: doc,
  };
}

export default function HealthRecords({ defaultTab }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');

  const { user } = useSelector((state) => state.auth);

  // ── States ──
  // Active Main Tab: 'all' | 'lab' | 'prescriptions' | 'visits' | 'documents' | 'timeline'
  const [activeCategoryTab, setActiveCategoryTab] = useState(defaultTab || urlTab || 'all');

  useEffect(() => {
    if (defaultTab) {
      setActiveCategoryTab(defaultTab);
    } else if (urlTab) {
      setActiveCategoryTab(urlTab);
    }
  }, [defaultTab, urlTab]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');

  // Real data — fetched from the patient's own Postgres appointments,
  // consultations and documents. A genuinely empty category (nothing
  // recorded yet) is an honest outcome, never a reason to substitute
  // fabricated medical history.
  const [doctorVisits, setDoctorVisits] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [medicalDocuments, setMedicalDocuments] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [appointments, documents, profile, labBookings] = await Promise.all([
        myAppointments(),
        listMyDocuments(),
        getMyPatientProfile().catch(() => null),
        listMyLabBookings().catch(() => []),
      ]);
      setProfileData(profile);
      setMedicalDocuments(documents.map(mapDocument));
      setLabReports((labBookings || []).filter((b) => b.resultAvailableAt).map(mapLabReport));

      const uniqueDoctorIds = [...new Set(appointments.map((a) => a.doctor?.id).filter(Boolean))];
      const [doctorInfos, consultations] = await Promise.all([
        Promise.all(uniqueDoctorIds.map((id) => getDoctor(id).catch(() => null))),
        Promise.all(appointments.map((a) => getAppointmentConsultation(a.id).catch(() => null))),
      ]);
      const infoById = {};
      uniqueDoctorIds.forEach((id, i) => {
        const doc = doctorInfos[i];
        if (!doc) return;
        const primaryOrg = doc.organizations?.find((o) => o.isPrimary) || doc.organizations?.[0];
        infoById[id] = { specialty: doc.profile?.specialty, clinicName: primaryOrg?.clinicName };
      });

      const visits = [];
      const rx = [];
      appointments.forEach((appt, i) => {
        const info = infoById[appt.doctor?.id];
        const consultation = consultations[i];
        visits.push(mapVisit(appt, info, consultation));
        if (consultation?.medicines?.length > 0) rx.push(mapPrescription(appt, info, consultation));
      });
      setDoctorVisits(visits);
      setPrescriptions(rx);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setDoctorVisits([]);
      setPrescriptions([]);
      setMedicalDocuments([]);
      setLabReports([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // A real timeline composed from the same real sources above — not a
  // separately-fabricated event log.
  const timelineEvents = useMemo(() => {
    const events = [
      ...doctorVisits.map((v) => ({
        id: `visit-${v.id}`, date: v.visitDate, displayDate: v.visitDate, time: '',
        title: `${v.visitType} with ${v.doctorName}`, subtitle: v.hospitalName || v.specialization || '',
        badge: 'Doctor Visit', badgeColor: 'bg-blue-100 text-blue-700',
        description: v.diagnosis || v.reasonForVisit, icon: Stethoscope, _sortKey: v.id,
      })),
      ...prescriptions.map((rx) => ({
        id: `rx-${rx.id}`, date: rx.prescriptionDate, displayDate: rx.prescriptionDate, time: '',
        title: `Prescription from ${rx.doctorName}`, subtitle: rx.diagnosis,
        badge: 'Prescription', badgeColor: 'bg-purple-100 text-purple-700',
        description: `${rx.medicines.length} medicine(s) prescribed.`, icon: Pill, _sortKey: rx.id,
      })),
      ...medicalDocuments.map((d) => ({
        id: `doc-${d.id}`, date: d.documentDate, displayDate: d.documentDate, time: '',
        title: d.title, subtitle: d.documentType,
        badge: 'Document', badgeColor: 'bg-amber-100 text-amber-800',
        description: '', icon: FileText, _sortKey: d.id,
      })),
    ];
    return events.sort((a, b) => String(b._sortKey).localeCompare(String(a._sortKey)));
  }, [doctorVisits, prescriptions, medicalDocuments]);

  // Real patient identity — only fields the backend actually has
  // (dob/gender/bloodGroup/emergency contact are opt-in and may be null
  // if the patient never saved them; that's an honest "Not recorded",
  // never a fabricated value).
  const PATIENT_PROFILE = useMemo(() => {
    const profile = profileData?.profile;
    const dob = profile?.dob ? new Date(profile.dob) : null;
    const age = dob ? Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000)) : null;
    return {
      name: user?.name || 'Patient',
      age,
      gender: profile?.gender,
      dob: dob ? dob.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : null,
      bloodGroup: profile?.bloodGroup,
      emergencyContact: profile?.emergencyContactName
        ? { name: profile.emergencyContactName, phone: profile.emergencyContactPhone }
        : null,
    };
  }, [user, profileData]);

  // Modals
  const [showAddRecordModal, setShowAddRecordModal] = useState(false);
  const [addRecordType, setAddRecordType] = useState('lab'); // 'lab' | 'prescription' | 'visit' | 'document'
  const [addRecordNotice, setAddRecordNotice] = useState('');

  // These forms have no real backend to submit to (see the honest
  // handlers below) — the input state is kept only so the existing form
  // fields stay controlled inputs; nothing typed here is ever persisted
  // or shown as a real record.
  const [newLabForm, setNewLabForm] = useState({
    testName: '', labName: '', testDate: '', doctorReferred: '', finding: '', fileName: '',
  });
  const [newRxForm, setNewRxForm] = useState({
    doctorName: '', hospitalName: '', prescriptionDate: '', diagnosis: '', medicinesText: '',
  });
  const [newVisitForm, setNewVisitForm] = useState({
    doctorName: '', specialization: '', hospitalName: '', visitDate: '', visitType: '',
    reasonForVisit: '', diagnosis: '', clinicalNotes: '',
  });
  const [newDocForm, setNewDocForm] = useState({
    title: '', documentType: '', category: '', issuingFacility: '', documentDate: '', summary: '',
  });

  // Dedicated Detail View Modals
  const [viewingLabReport, setViewingLabReport] = useState(null);
  const [viewingPrescription, setViewingPrescription] = useState(null);
  const [viewingDoctorVisit, setViewingDoctorVisit] = useState(null);
  const [viewingDocument, setViewingDocument] = useState(null);

  // Success Notification Toast
  const [toastMessage, setToastMessage] = useState('');
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // ── FILTERED DATA LOGIC ──
  const filteredLabReports = labReports;

  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter((rx) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        rx.doctorName.toLowerCase().includes(q) ||
        (rx.hospitalName || '').toLowerCase().includes(q) ||
        (rx.diagnosis || '').toLowerCase().includes(q) ||
        rx.medicines.some((m) => m.name.toLowerCase().includes(q))
      );
    });
  }, [prescriptions, searchQuery]);

  const filteredDoctorVisits = useMemo(() => {
    return doctorVisits.filter((v) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        v.doctorName.toLowerCase().includes(q) ||
        (v.hospitalName || '').toLowerCase().includes(q) ||
        (v.reasonForVisit || '').toLowerCase().includes(q) ||
        (v.diagnosis || '').toLowerCase().includes(q)
      );
    });
  }, [doctorVisits, searchQuery]);

  const filteredMedicalDocuments = useMemo(() => {
    return medicalDocuments.filter((d) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return d.title.toLowerCase().includes(q) || d.documentType.toLowerCase().includes(q);
    });
  }, [medicalDocuments, searchQuery]);

  const totalRecordCount =
    filteredLabReports.length +
    filteredPrescriptions.length +
    filteredDoctorVisits.length +
    filteredMedicalDocuments.length;

  // ── ADD-RECORD HANDLERS ──
  // A patient cannot author their own lab report, prescription, doctor
  // visit, or clinical document — every one of these must come from a
  // real clinical encounter (a doctor's consultation, an uploaded real
  // file). There is no backend endpoint for a patient to fabricate one
  // of these directly, so — per the same rule this whole page now
  // follows — the "Add Record" flow is honest about that instead of
  // faking a locally-added entry.
  const handleAddLabSubmit = (e) => {
    e.preventDefault();
    setAddRecordNotice('Lab test booking isn’t connected yet — check back soon.');
  };
  const handleAddRxSubmit = (e) => {
    e.preventDefault();
    setAddRecordNotice('Prescriptions can only be added by your doctor during a real consultation.');
  };
  const handleAddVisitSubmit = (e) => {
    e.preventDefault();
    setAddRecordNotice('Visit records are created automatically from your real appointments — book one from Find Doctors.');
  };
  const handleAddDocSubmit = (e) => {
    e.preventDefault();
    setAddRecordNotice('Document upload from this page isn’t connected yet.');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col antialiased">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Unified PatientNavbar)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="health-records" theme="green" />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. PATIENT PROFILE SUMMARY (Clean Modern Top Card)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white border-b border-[#E5EAF0] pt-7 pb-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto text-left">
          
          {/* Top Banner Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            
            {/* Patient Identity & Badges */}
            <div className="flex items-start sm:items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-gradient-to-br from-[#0C8F68] to-[#0FA87A] text-white flex items-center justify-center text-xl sm:text-2xl font-black shadow-md">
                  {initials(PATIENT_PROFILE.name)}
                </div>
                <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center text-white" title="Active Patient Profile">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B2854] tracking-tight">
                    {PATIENT_PROFILE.name}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
                    <Lock className="w-3 h-3" /> 256-Bit Encrypted Record
                  </span>
                </div>

                {/* Profile Core Demographics — real fields from the patient's saved profile, honestly blank if never set */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                  <span><strong>Age:</strong> {PATIENT_PROFILE.age != null ? `${PATIENT_PROFILE.age} Yrs` : 'Not recorded'}</span>
                  <span className="text-slate-300">•</span>
                  <span><strong>Gender:</strong> {PATIENT_PROFILE.gender || 'Not recorded'}</span>
                  <span className="text-slate-300">•</span>
                  <span><strong>DOB:</strong> {PATIENT_PROFILE.dob || 'Not recorded'}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-800 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    🩸 Blood: {PATIENT_PROFILE.bloodGroup || 'Not recorded'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-slate-400 mt-1">
                  <span>Emergency Contact: <strong className="text-slate-700">
                    {PATIENT_PROFILE.emergencyContact ? `${PATIENT_PROFILE.emergencyContact.name} (${PATIENT_PROFILE.emergencyContact.phone})` : 'Not added'}
                  </strong></span>
                </div>
              </div>
            </div>

            {/* Action Buttons: Add Record Dropdown */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  setShowAddRecordModal(true);
                  setAddRecordType('lab');
                }}
                className="px-4 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-95 cursor-pointer flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Record</span>
              </button>

              <button
                onClick={() => window.print()}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Export Summary</span>
              </button>
            </div>

          </div>

          {/* Vitals/allergy tracking isn't a real capability yet (no such
              model exists in the backend) — this used to show fabricated
              BP/pulse/SpO2 numbers. Replaced with only what's real. */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-400 block uppercase font-semibold">Blood Group</span>
              <span className="font-bold text-[#0B2854] text-sm">{PATIENT_PROFILE.bloodGroup || 'Not recorded'}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-400 block uppercase font-semibold">Gender</span>
              <span className="font-bold text-[#0B2854] text-sm">{PATIENT_PROFILE.gender || 'Not recorded'}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center">
              <span className="text-[11px] text-slate-400">Vitals &amp; allergy tracking isn't available yet.</span>
            </div>
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. MAIN CONTENT: RECORD CATEGORIES, SEARCH, FILTER & TIMELINE
      ───────────────────────────────────────────────────────────── */}
      <main className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 text-left">
        
        {/* Navigation Tabs Bar across Records */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 mb-6">
          
          {/* Main Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 lg:pb-0 scrollbar-none text-xs font-bold">
            {[
              { id: 'all', label: 'All Records', count: totalRecordCount, icon: FolderOpen },
              { id: 'lab', label: 'Lab Reports', count: filteredLabReports.length, icon: FlaskConical },
              { id: 'prescriptions', label: 'Prescriptions', count: filteredPrescriptions.length, icon: Pill },
              { id: 'visits', label: 'Doctor Visits', count: filteredDoctorVisits.length, icon: Stethoscope },
              { id: 'documents', label: 'Medical Documents', count: filteredMedicalDocuments.length, icon: FileText },
              { id: 'timeline', label: 'Health Timeline', count: timelineEvents.length, icon: History }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategoryTab(tab.id)}
                  className={`px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                    activeCategoryTab === tab.id
                      ? 'bg-[#0FA87A] text-white shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    activeCategoryTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search input */}
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search test, doctor, medicine..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0FA87A] shadow-xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>

          </div>

        </div>

        {/* ═════════════════════════════════════════════════════════════
            VIEW 1: HEALTH TIMELINE (Chronological Stream)
        ═════════════════════════════════════════════════════════════ */}
        {activeCategoryTab === 'timeline' && (
          <div className="space-y-6 max-w-4xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0B2854]">
                  Patient Health Timeline
                </h2>
                <p className="text-xs text-slate-500">
                  Comprehensive chronological trail of clinical consultations, diagnostic tests, and uploaded records.
                </p>
              </div>
            </div>

            {/* Timeline Stream */}
            <div className="relative pl-6 border-l-2 border-emerald-200 space-y-6 ml-3">
              {timelineEvents.map((event) => {
                const Icon = event.icon;
                return (
                  <div key={event.id} className="relative group">
                    {/* Node Dot */}
                    <div className="absolute -left-[33px] top-1.5 w-6 h-6 rounded-full bg-[#0FA87A] text-white border-4 border-white flex items-center justify-center shadow-xs">
                      <Icon className="w-3 h-3 text-white" />
                    </div>

                    {/* Timeline Event Card */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs hover:shadow-md transition-shadow">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${event.badgeColor}`}>
                            {event.badge}
                          </span>
                          <span className="text-xs font-bold text-slate-400">
                            {event.displayDate} • {event.time}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-[#0B2854]">
                        {event.title}
                      </h3>
                      
                      <p className="text-xs text-[#0FA87A] font-semibold mt-0.5">
                        {event.subtitle}
                      </p>

                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                        {event.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════
            VIEW 2: LAB REPORTS SECTION (Section 1 in Requirements)
        ═════════════════════════════════════════════════════════════ */}
        {(activeCategoryTab === 'all' || activeCategoryTab === 'lab') && (
          <div className="space-y-4 mb-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <FlaskConical className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0B2854]">
                    1. Lab Reports ({filteredLabReports.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Diagnostic test results, parameter values, and digital laboratory summaries
                  </p>
                </div>
              </div>
            </div>

            {/* Lab Reports Cards Grid */}
            {filteredLabReports.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                Online lab test booking &amp; digital reports aren't available yet — check back soon.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLabReports.map((report) => (
                <div
                  key={report.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#0FA87A]/40 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-[#0FA87A] bg-emerald-50 px-2 py-0.5 rounded">
                        {report.id}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${report.badgeColor}`}>
                        ✓ {report.reportStatus}
                      </span>
                    </div>

                    <h3
                      onClick={() => setViewingLabReport(report)}
                      className="text-base font-bold text-[#0B2854] hover:text-[#0FA87A] cursor-pointer transition-colors"
                    >
                      {report.testName}
                    </h3>

                    <div className="text-xs text-slate-500 space-y-1 bg-slate-50 p-3 rounded-xl">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Laboratory:</span>
                        <span className="font-semibold text-slate-800">{report.labName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Test Date:</span>
                        <span className="font-semibold text-slate-800">{report.testDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Overall Finding:</span>
                        <span className="font-bold text-emerald-700">{report.overallFinding}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-3">
                    <span className="text-[11px] text-slate-400">
                      {report.fileFormat} • {report.fileSize}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => window.print()}
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
                        title="Download PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setViewingLabReport(report)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Report</span>
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════
            VIEW 3: PRESCRIPTIONS SECTION (Section 2 in Requirements)
        ═════════════════════════════════════════════════════════════ */}
        {(activeCategoryTab === 'all' || activeCategoryTab === 'prescriptions') && (
          <div className="space-y-4 mb-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0B2854]">
                    2. Prescriptions ({filteredPrescriptions.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Active medications, doctor dosages, schedules, and clinical instructions
                  </p>
                </div>
              </div>
            </div>

            {/* Prescription Cards Grid */}
            {filteredPrescriptions.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No prescriptions recorded yet — these appear here once a doctor records one during a consultation.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPrescriptions.map((rx) => (
                <div
                  key={rx.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#0FA87A]/40 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                        {rx.id}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rx.status.includes('Active')
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {rx.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#0B2854]">
                        {rx.doctorName}
                      </h3>
                      <p className="text-xs text-slate-500">{rx.specialization}</p>
                      <p className="text-[11px] text-[#0FA87A] font-semibold">{rx.hospitalName}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Diagnosis:</span>
                        <span className="font-bold text-slate-800">{rx.diagnosis}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Prescription Date:</span>
                        <span className="font-semibold text-slate-700">{rx.prescriptionDate}</span>
                      </div>
                      <div className="pt-1 border-t border-slate-200 text-[11px] text-slate-600">
                        <span><strong>{rx.medicines.length} Medicines:</strong> {rx.medicines.map((m) => m.name.split(' ')[1] || m.name).join(', ')}</span>
                      </div>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="pt-3 border-t border-slate-100 flex justify-end mt-3">
                    <button
                      onClick={() => setViewingPrescription(rx)}
                      className="w-full py-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>View Prescription</span>
                    </button>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════
            VIEW 4: DOCTOR VISITS SECTION (Section 3 in Requirements)
        ═════════════════════════════════════════════════════════════ */}
        {(activeCategoryTab === 'all' || activeCategoryTab === 'visits') && (
          <div className="space-y-4 mb-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-[#0FA87A] flex items-center justify-center">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0B2854]">
                    3. Doctor Visits ({filteredDoctorVisits.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Clinical consultations, specialist diagnosis notes, vitals recordings, and follow-up schedules
                  </p>
                </div>
              </div>
            </div>

            {/* Doctor Visits Grid */}
            {filteredDoctorVisits.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No appointments yet — book one from Find Doctors to see it here.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDoctorVisits.map((visit) => (
                <div
                  key={visit.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#0FA87A]/40 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                        {visit.visitType}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {visit.visitDate}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#0B2854]">
                        {visit.doctorName}
                      </h3>
                      <p className="text-xs text-slate-500">{visit.specialization}</p>
                      <p className="text-[11px] text-[#0FA87A] font-semibold">{visit.hospitalName}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Reason for Visit:</span>
                        <span className="font-semibold text-slate-800 line-clamp-1">{visit.reasonForVisit}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Clinical Diagnosis:</span>
                        <span className="font-bold text-emerald-700 line-clamp-1">{visit.diagnosis}</span>
                      </div>
                      <div className="pt-1 border-t border-slate-200 flex justify-between text-[11px] text-slate-500">
                        <span>{visit.status}</span>
                        <span>{visit.type}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-end mt-3">
                    <button
                      onClick={() => setViewingDoctorVisit(visit)}
                      className="w-full py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0FA87A] text-xs font-bold transition-colors cursor-pointer"
                    >
                      View Visit Details
                    </button>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════
            VIEW 5: MEDICAL DOCUMENTS & SCANS (Section 4 in Requirements)
        ═════════════════════════════════════════════════════════════ */}
        {(activeCategoryTab === 'all' || activeCategoryTab === 'documents') && (
          <div className="space-y-4 mb-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0B2854]">
                    4. Medical Documents & Imaging ({filteredMedicalDocuments.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    X-Rays, MRI Scans, CT Scans, Ultrasound reports, and Inpatient Discharge Summaries
                  </p>
                </div>
              </div>
            </div>

            {/* Medical Documents Grid */}
            {filteredMedicalDocuments.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No documents uploaded yet.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMedicalDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#0FA87A]/40 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        {doc.documentType}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {doc.documentDate}
                      </span>
                    </div>

                    <h3
                      onClick={() => setViewingDocument(doc)}
                      className="text-base font-bold text-[#0B2854] hover:text-[#0FA87A] cursor-pointer transition-colors"
                    >
                      {doc.title}
                    </h3>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Uploaded:</span>
                        <span className="font-semibold text-slate-800">{doc.documentDate}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-3">
                    <span className="text-[11px] text-slate-400 font-mono">
                      {doc.fileFormat} • {doc.fileSize}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => window.print()}
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                        title="Download Document"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setViewingDocument(doc)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Document</span>
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: ADD HEALTH RECORD (4-in-1 Unified Modal)
      ───────────────────────────────────────────────────────────── */}
      {showAddRecordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">
            
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white rounded-t-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">
                  Secure Patient Health Upload
                </span>
                <h3 className="text-base font-bold text-white">
                  Add New Health Record
                </h3>
              </div>
              <button
                onClick={() => setShowAddRecordModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Record Type Switcher Tabs */}
            <div className="grid grid-cols-4 p-2 bg-slate-100 border-b border-slate-200 text-xs font-bold">
              {[
                { id: 'lab', label: 'Lab Report', icon: FlaskConical },
                { id: 'prescription', label: 'Prescription', icon: Pill },
                { id: 'visit', label: 'Doctor Visit', icon: Stethoscope },
                { id: 'document', label: 'Document / Scan', icon: FileText }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setAddRecordType(tab.id)}
                    className={`py-2 px-1 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      addRecordType === tab.id
                        ? 'bg-white text-[#0B2854] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-[11px] truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {addRecordNotice && (
              <div className="mx-5 mt-4 flex items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                <span>{addRecordNotice}</span>
                <button onClick={() => setAddRecordNotice('')} className="text-amber-600 hover:text-amber-800 shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* ── 1. Upload Lab Report Form ── */}
            {addRecordType === 'lab' && (
              <form onSubmit={handleAddLabSubmit} className="p-6 space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Test Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lipid Profile, Complete Blood Count, Liver Function"
                    value={newLabForm.testName}
                    onChange={(e) => setNewLabForm({ ...newLabForm, testName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Diagnostic Laboratory</label>
                    <input
                      type="text"
                      value={newLabForm.labName}
                      onChange={(e) => setNewLabForm({ ...newLabForm, labName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Test Date</label>
                    <input
                      type="date"
                      value={newLabForm.testDate}
                      onChange={(e) => setNewLabForm({ ...newLabForm, testDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Doctor Referred / Ordering Physician</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Kunal Verma"
                    value={newLabForm.doctorReferred}
                    onChange={(e) => setNewLabForm({ ...newLabForm, doctorReferred: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Primary Finding / Summary</label>
                  <input
                    type="text"
                    placeholder="e.g. Normal values, Mild Cholesterol Elevation"
                    value={newLabForm.finding}
                    onChange={(e) => setNewLabForm({ ...newLabForm, finding: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
                  />
                </div>

                {/* File Upload Box */}
                <div className="p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center space-y-1.5">
                  <UploadCloud className="w-6 h-6 text-[#0FA87A] mx-auto" />
                  <p className="font-bold text-slate-700">Attach Lab Report File (PDF / Images)</p>
                  <p className="text-[10px] text-slate-400">Supports PDF, JPG, PNG up to 25 MB</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddRecordModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold transition-colors shadow-xs"
                  >
                    Save Lab Report
                  </button>
                </div>
              </form>
            )}

            {/* ── 2. Add Prescription Form ── */}
            {addRecordType === 'prescription' && (
              <form onSubmit={handleAddRxSubmit} className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Doctor Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Rajesh Passey"
                      value={newRxForm.doctorName}
                      onChange={(e) => setNewRxForm({ ...newRxForm, doctorName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Hospital / Clinic</label>
                    <input
                      type="text"
                      value={newRxForm.hospitalName}
                      onChange={(e) => setNewRxForm({ ...newRxForm, hospitalName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Diagnosis / Condition *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hypertension, Seasonal Flu, Acid Reflux"
                    value={newRxForm.diagnosis}
                    onChange={(e) => setNewRxForm({ ...newRxForm, diagnosis: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Prescribed Medicines & Schedules</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Tab. Telmisartan 40mg (1-0-0, 30 Days)"
                    value={newRxForm.medicinesText}
                    onChange={(e) => setNewRxForm({ ...newRxForm, medicinesText: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-mono text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddRecordModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold transition-colors shadow-xs"
                  >
                    Save Prescription
                  </button>
                </div>
              </form>
            )}

            {/* ── 3. Add Doctor Visit Form ── */}
            {addRecordType === 'visit' && (
              <form onSubmit={handleAddVisitSubmit} className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Consulting Doctor *</label>
                    <input
                      type="text"
                      required
                      value={newVisitForm.doctorName}
                      onChange={(e) => setNewVisitForm({ ...newVisitForm, doctorName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-[#0FA87A] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Hospital / Clinic</label>
                    <input
                      type="text"
                      value={newVisitForm.hospitalName}
                      onChange={(e) => setNewVisitForm({ ...newVisitForm, hospitalName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-[#0FA87A] focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Reason for Visit *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual health checkup, Chest discomfort evaluation"
                    value={newVisitForm.reasonForVisit}
                    onChange={(e) => setNewVisitForm({ ...newVisitForm, reasonForVisit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-[#0FA87A] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Clinical Notes / Recommendations</label>
                  <textarea
                    rows={2}
                    value={newVisitForm.clinicalNotes}
                    onChange={(e) => setNewVisitForm({ ...newVisitForm, clinicalNotes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-[#0FA87A] focus:outline-hidden"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddRecordModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold transition-colors shadow-xs"
                  >
                    Save Doctor Visit
                  </button>
                </div>
              </form>
            )}

            {/* ── 4. Upload Medical Document Form ── */}
            {addRecordType === 'document' && (
              <form onSubmit={handleAddDocSubmit} className="p-6 space-y-4 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Document Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Abdominal Ultrasound, Knee X-Ray, Discharge Summary"
                    value={newDocForm.title}
                    onChange={(e) => setNewDocForm({ ...newDocForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Document Category</label>
                    <select
                      value={newDocForm.documentType}
                      onChange={(e) => setNewDocForm({ ...newDocForm, documentType: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                    >
                      <option value="X-Ray Scan">X-Ray Scan</option>
                      <option value="MRI Scan 1.5T / 3T">MRI Scan</option>
                      <option value="CT Scan">CT Scan</option>
                      <option value="Ultrasound Scan">Ultrasound Scan</option>
                      <option value="Discharge Summary">Discharge Summary</option>
                      <option value="Immunization Certificate">Immunization Certificate</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Issuing Facility</label>
                    <input
                      type="text"
                      value={newDocForm.issuingFacility}
                      onChange={(e) => setNewDocForm({ ...newDocForm, issuingFacility: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Summary / Radiologist Remarks</label>
                  <textarea
                    rows={2}
                    value={newDocForm.summary}
                    onChange={(e) => setNewDocForm({ ...newDocForm, summary: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddRecordModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold transition-colors shadow-xs"
                  >
                    Upload Document
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: VIEW LAB REPORT DETAIL VIEWER
      ───────────────────────────────────────────────────────────── */}
      {viewingLabReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">
            
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white rounded-t-2xl flex items-center justify-between sticky top-0 z-10">
              <div>
                <span className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">
                  Verified Diagnostic Record • {viewingLabReport.id}
                </span>
                <h3 className="text-base font-bold text-white">
                  {viewingLabReport.testName}
                </h3>
              </div>
              <button
                onClick={() => setViewingLabReport(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Document Content */}
            <div className="p-6 sm:p-8 space-y-6 text-xs sm:text-sm bg-white">
              
              {/* Lab Header */}
              <div className="flex justify-between items-start pb-4 border-b-2 border-slate-800">
                <div>
                  <h2 className="text-lg font-black text-slate-900 uppercase">
                    {viewingLabReport.labName}
                  </h2>
                  <p className="text-xs text-slate-500">{viewingLabReport.labAddress}</p>
                  <p className="text-[11px] text-[#0FA87A] font-bold">NABL Accredited Reference Laboratory</p>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                  ✓ Authorized Digital Report
                </span>
              </div>

              {/* Patient Meta */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Patient</span>
                  <span className="font-bold text-slate-800">{PATIENT_PROFILE.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Age / Gender</span>
                  <span className="font-semibold text-slate-700">{PATIENT_PROFILE.age != null ? `${PATIENT_PROFILE.age} Yrs` : '—'} / {PATIENT_PROFILE.gender || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Test Date</span>
                  <span className="font-semibold text-slate-700">{viewingLabReport.testDate}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Referred By</span>
                  <span className="font-semibold text-slate-700">{viewingLabReport.doctorReferred}</span>
                </div>
              </div>

              {/* Parameter Table */}
              <div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-200 text-[11px] font-bold text-slate-400 uppercase">
                      <th className="py-2 px-3">Parameter Name</th>
                      <th className="py-2 px-3">Observed Value</th>
                      <th className="py-2 px-3">Biological Normal Range</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {viewingLabReport.parameters.map((p) => (
                      <tr key={p.name} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{p.name}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{p.result}</td>
                        <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">{p.normal}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'Normal' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700 font-extrabold'
                          }`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Doctor Notes */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <p className="font-bold text-slate-700 uppercase text-[10px]">Pathologist Interpretation:</p>
                <p className="text-slate-600 mt-1 italic">{viewingLabReport.doctorNotes}</p>
              </div>

            </div>

            {/* Modal Bottom Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center rounded-b-2xl">
              <span className="text-[11px] text-slate-400">Stored in Zoheaca Health Vault</span>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={() => setViewingLabReport(null)}
                  className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold cursor-pointer transition-colors shadow-xs"
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 3: VIEW PRESCRIPTION DETAIL VIEWER
      ───────────────────────────────────────────────────────────── */}
      {viewingPrescription && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">
            
            <div className="p-5 bg-purple-900 text-white rounded-t-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-purple-200 uppercase tracking-wider font-semibold">
                  Official Digital Prescription • {viewingPrescription.id}
                </span>
                <h3 className="text-base font-bold text-white">
                  Rx from {viewingPrescription.doctorName}
                </h3>
              </div>
              <button
                onClick={() => setViewingPrescription(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6 text-xs sm:text-sm bg-white">
              
              {/* Doctor Clinic Header */}
              <div className="flex justify-between items-start pb-4 border-b-2 border-purple-900">
                <div>
                  <h2 className="text-lg font-black text-purple-950">
                    {viewingPrescription.doctorName}
                  </h2>
                  <p className="text-xs text-slate-600">{viewingPrescription.specialization}</p>
                  <p className="text-xs text-[#0FA87A] font-bold">{viewingPrescription.hospitalName}</p>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <p>Date: <strong>{viewingPrescription.prescriptionDate}</strong></p>
                  <p>Reg No: <strong>MP-MED-84910</strong></p>
                </div>
              </div>

              {/* Patient & Diagnosis Banner */}
              <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-100 flex flex-col sm:flex-row justify-between gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-purple-800 uppercase block font-bold">Patient Name:</span>
                  <span className="font-bold text-slate-900">{PATIENT_PROFILE.name} ({PATIENT_PROFILE.age != null ? `${PATIENT_PROFILE.age} Yrs` : 'Age not recorded'}{PATIENT_PROFILE.gender ? ` / ${PATIENT_PROFILE.gender}` : ''})</span>
                </div>
                <div>
                  <span className="text-[10px] text-purple-800 uppercase block font-bold">Diagnosis:</span>
                  <span className="font-bold text-purple-950">{viewingPrescription.diagnosis}</span>
                </div>
              </div>

              {/* Rx Symbol & Medication Table */}
              <div>
                <div className="text-2xl font-serif font-black text-purple-900 mb-2">Rx</div>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden text-xs">
                  {viewingPrescription.medicines.map((m, idx) => (
                    <div key={m.name} className="p-3.5 bg-white hover:bg-slate-50 space-y-1">
                      <div className="flex justify-between items-center font-bold text-slate-900">
                        <span>{idx + 1}. {m.name}</span>
                        <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded text-[11px] font-semibold">{m.duration}</span>
                      </div>
                      <div className="text-slate-600 flex flex-wrap gap-x-4 text-[11px]">
                        <span>Dosage: <strong>{m.dosage}</strong></span>
                        <span>Schedule: <strong>{m.frequency}</strong></span>
                      </div>
                      {m.instructions && <p className="text-[11px] text-slate-500 italic">Instructions: {m.instructions}</p>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Diet & Follow-up */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Precautions:</span>
                  <p className="text-slate-700 mt-1">{viewingPrescription.dietAdvice || 'None recorded'}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Appointment Status:</span>
                  <p className="font-bold text-[#0FA87A] mt-1">{viewingPrescription.followUpDate || '—'}</p>
                </div>
              </div>

            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 rounded-b-2xl">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Rx</span>
              </button>
              <button
                onClick={() => setViewingPrescription(null)}
                className="px-5 py-2 rounded-xl bg-purple-900 hover:bg-purple-950 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 4: VIEW DOCTOR VISIT DETAIL VIEWER
      ───────────────────────────────────────────────────────────── */}
      {viewingDoctorVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">
            
            <div className="p-5 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white rounded-t-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">
                  Consultation Summary • {viewingDoctorVisit.visitDate}
                </span>
                <h3 className="text-base font-bold text-white">
                  Visit with {viewingDoctorVisit.doctorName}
                </h3>
              </div>
              <button
                onClick={() => setViewingDoctorVisit(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <p className="font-bold text-slate-900 text-base">{viewingDoctorVisit.doctorName}</p>
                <p className="text-xs text-slate-600">{viewingDoctorVisit.specialization} • {viewingDoctorVisit.hospitalName}</p>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Reason for Visit:</span>
                <p className="text-slate-800 font-semibold mt-0.5">{viewingDoctorVisit.reasonForVisit}</p>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Diagnosis:</span>
                <p className="text-emerald-700 font-bold mt-0.5">{viewingDoctorVisit.diagnosis}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">Clinical Notes:</span>
                <p className="text-slate-700 leading-relaxed">{viewingDoctorVisit.clinicalNotes || 'No consultation notes recorded for this visit yet.'}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 rounded-b-2xl">
              <button
                onClick={() => setViewingDoctorVisit(null)}
                className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold cursor-pointer transition-colors shadow-xs"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 5: VIEW MEDICAL DOCUMENT / IMAGING DETAIL VIEWER
      ───────────────────────────────────────────────────────────── */}
      {viewingDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">
            
            <div className="p-5 bg-amber-950 text-white rounded-t-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-amber-200 uppercase tracking-wider font-semibold">
                  Medical Document Vault • {viewingDocument.id}
                </span>
                <h3 className="text-base font-bold text-white">
                  {viewingDocument.title}
                </h3>
              </div>
              <button
                onClick={() => setViewingDocument(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs sm:text-sm">
              
              {/* Document Metadata */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Document Category</span>
                  <span className="font-bold text-slate-800">{viewingDocument.documentType}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Uploaded</span>
                  <span className="font-semibold text-slate-700">{viewingDocument.documentDate}</span>
                </div>
              </div>

              {/* File Attachment Card */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
                    {(viewingDocument.fileFormat || '').includes('image') ? 'IMG' : 'DOC'}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-xs sm:text-sm">{viewingDocument.title}</p>
                    <p className="text-[11px] text-slate-400">{viewingDocument.fileFormat} • {viewingDocument.fileSize}</p>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    try {
                      const url = await viewDocumentFile(viewingDocument._raw.id);
                      window.open(url, '_blank', 'noopener,noreferrer');
                    } catch {
                      showToast('Could not open this document.');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open File</span>
                </button>
              </div>

            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 rounded-b-2xl">
              <button
                onClick={() => setViewingDocument(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          FOOTER (Exact Match to Zoheaca Brand Footer)
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white/80 py-10 px-4 sm:px-6 lg:px-8 mt-auto border-t border-slate-800">
        <div className="max-w-[1360px] mx-auto text-left grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 text-xs sm:text-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <ZoheacaLogoMark size="sm" />
              <span className="font-bold text-white text-base">Zoheaca Health Records</span>
            </div>
            <p className="text-white/70 text-xs leading-relaxed">
              Your centralized electronic health locker. Securely view your appointments, prescriptions, and medical documents in one place.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Record Categories
            </h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><button onClick={() => setActiveCategoryTab('lab')} className="hover:text-emerald-400 text-left transition-colors">Verified Lab Reports</button></li>
              <li><button onClick={() => setActiveCategoryTab('prescriptions')} className="hover:text-emerald-400 text-left transition-colors">Active Prescriptions</button></li>
              <li><button onClick={() => setActiveCategoryTab('visits')} className="hover:text-emerald-400 text-left transition-colors">Doctor Visit Notes</button></li>
              <li><button onClick={() => setActiveCategoryTab('documents')} className="hover:text-emerald-400 text-left transition-colors">MRI, X-Ray & Scans</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Find Care
            </h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><Link to="/hospitals" className="hover:text-emerald-400 transition-colors">Browse Hospitals</Link></li>
              <li><Link to="/find-doctors" className="hover:text-emerald-400 transition-colors">Find a Doctor</Link></li>
              <li><Link to="/lab-tests" className="hover:text-emerald-400 transition-colors">Lab Tests</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Privacy & Encryption
            </h4>
            <p className="text-xs text-white/70 mb-3">
              Your records are stored under your Zoheaca account and only shown to you and the clinicians you've booked with.
            </p>
            <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
              ● 256-Bit Vault Active
            </span>
          </div>
        </div>

        <div className="max-w-[1360px] mx-auto pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/60">
          <p>© 2026 Zoheaca Health Technologies Inc. All rights reserved.</p>
          <div className="flex gap-4 mt-2 sm:mt-0">
            <Link to="/" className="hover:text-emerald-400 transition-colors">Privacy Policy</Link>
            <Link to="/" className="hover:text-emerald-400 transition-colors">Terms of Service</Link>
            <Link to="/" className="hover:text-emerald-400 transition-colors">Data Access Policy</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
