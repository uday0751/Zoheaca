import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import PatientDetailDrawer from './components/PatientDetailDrawer';
import RegisterPatientModal from './components/RegisterPatientModal';
import AdmitPatientModal from './components/AdmitPatientModal';
import { TableSkeleton } from './components/ui/Skeleton';
import EmptyState from './components/ui/EmptyState';
import { exportToCsv } from './utils/exportCsv';
import { listHospitalPatients } from '../../api/hospital';
import {
  Users,
  UserPlus,
  Search,
  Download,
  Filter,
  Eye,
  Phone,
  Mail,
  Calendar,
  Bed,
  Stethoscope,
  Activity,
  Heart,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Building2,
  X,
  FileSpreadsheet,
} from 'lucide-react';

const TABS = [
  { key: 'all', label: 'All Patients' },
  { key: 'opd', label: 'Active OPD', statuses: ['Active OPD', 'In Consultation'] },
  { key: 'inpatient', label: 'Inpatient (Admitted)', statuses: ['Inpatient (Admitted)'] },
  { key: 'emergency', label: 'Emergency / Triage', statuses: ['Emergency Triage'] },
  { key: 'discharged', label: 'Discharged', statuses: ['Discharged'] },
];

const DEPARTMENTS = [
  'All Departments',
  'General Medicine',
  'Dermatology',
  'Cardiology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology',
  'Emergency Medicine',
];

const BLOOD_GROUPS = ['All Blood Groups', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?';
}

// listHospitalPatients derives real patients from this org's own real
// appointments — {id, name, email, phone, totalAppointments, pending,
// confirmed, completed, lastVisit}. There is no admission/ward/bed/
// diagnosis/vitals/blood-group/attending-doctor concept anywhere in the
// schema (that's genuinely net-new Phase 2 territory), so the OPD/
// Inpatient/Emergency/Discharged tabs and the "Admit" workflow below
// have nothing real to filter on — they honestly show empty rather than
// fabricate a ward assignment.
function toPatientRow(p) {
  return {
    ...p,
    mrn: p.id.slice(0, 8).toUpperCase(),
    age: '—',
    gender: '—',
    bloodGroup: 'Not on file',
    department: null,
    attendingDoctor: null,
    diagnosis: null,
    vitals: undefined,
    wardBed: null,
    admissionDate: null,
    status: null,
  };
}

export default function HospitalPatients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [selectedBlood, setSelectedBlood] = useState('All Blood Groups');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Drawer and Modal states
  const [selectedPatientForDrawer, setSelectedPatientForDrawer] = useState(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isAdmitModalOpen, setIsAdmitModalOpen] = useState(false);
  const [patientToAdmit, setPatientToAdmit] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listHospitalPatients()
      .then((rows) => { if (!cancelled) setPatients(rows.map(toPatientRow)); })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setPatients([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // Real KPI numbers derived from the actual patient/appointment data —
  // no Bed/Ward/Admission/Triage model exists, so the "Inpatient Wards"
  // and "Pending Triage" cards are repurposed to real, derivable figures
  // (confirmed and pending appointment counts) rather than a fabricated
  // bed-occupancy or triage-queue number.
  const kpis = useMemo(() => {
    return {
      total: patients.length,
      withActiveVisit: patients.filter((p) => (p.pending || 0) + (p.confirmed || 0) > 0).length,
      confirmedAppointments: patients.reduce((sum, p) => sum + (p.confirmed || 0), 0),
      pendingAppointments: patients.reduce((sum, p) => sum + (p.pending || 0), 0),
    };
  }, [patients]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      all: patients.length,
      opd: patients.filter((p) => ['Active OPD', 'In Consultation'].includes(p.status)).length,
      inpatient: patients.filter((p) => p.status === 'Inpatient (Admitted)').length,
      emergency: patients.filter((p) => p.status === 'Emergency Triage').length,
      discharged: patients.filter((p) => p.status === 'Discharged').length,
    };
  }, [patients]);

  // Filtered patients
  const filteredPatients = useMemo(() => {
    return patients.filter((patient) => {
      // Tab filter
      if (activeTab !== 'all') {
        const targetStatuses = TABS.find((t) => t.key === activeTab)?.statuses || [];
        if (!targetStatuses.includes(patient.status)) return false;
      }

      // Department filter
      if (selectedDept !== 'All Departments' && patient.department !== selectedDept) {
        return false;
      }

      // Blood Group filter
      if (selectedBlood !== 'All Blood Groups' && patient.bloodGroup !== selectedBlood) {
        return false;
      }

      // Search query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = patient.name.toLowerCase().includes(q);
        const matchesMRN = patient.mrn.toLowerCase().includes(q);
        const matchesPhone = patient.phone?.toLowerCase().includes(q);
        const matchesDoc = patient.attendingDoctor?.toLowerCase().includes(q);
        const matchesDiag = patient.diagnosis?.toLowerCase().includes(q);
        if (!matchesName && !matchesMRN && !matchesPhone && !matchesDoc && !matchesDiag) {
          return false;
        }
      }

      return true;
    });
  }, [patients, activeTab, selectedDept, selectedBlood, search]);

  const totalPages = Math.max(1, Math.ceil(filteredPatients.length / pageSize));
  const paginatedPatients = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredPatients.slice(start, start + pageSize);
  }, [filteredPatients, page, pageSize]);

  const handlePatientRegistered = (newPatient) => {
    setPatients((prev) => [newPatient, ...prev]);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active OPD':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500"></span> Active OPD
          </span>
        );
      case 'In Consultation':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span> In Consultation
          </span>
        );
      case 'Inpatient (Admitted)':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 border border-purple-200">
            <Bed className="h-3 w-3 text-purple-600" /> Admitted Inpatient
          </span>
        );
      case 'Emergency Triage':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping"></span> Emergency Triage
          </span>
        );
      case 'Discharged':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200">
            <CheckCircle2 className="h-3 w-3 text-slate-500" /> Discharged
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <HospitalLayout activeTitle="Patients">
      <div className="w-full space-y-6 pb-12">
        {/* Top Header & Direct Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Operations Management</span>
              <span>•</span>
              <span>Electronic Health Records</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Patients Directory & EHR Registry
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Master clinical index of outpatients, active inpatients, emergency arrivals, and medical records.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportToCsv(
                'patients.csv',
                ['Name', 'Email', 'Phone', 'Status', 'Total Visits'],
                patients.map((p) => [p.name || '', p.email || '', p.phone || '', p.status || '', p.totalVisits ?? '']),
              )}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" /> Export CSV
            </button>
            <button
              onClick={() => setIsRegisterModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <UserPlus className="h-4 w-4" /> Register Patient
            </button>
          </div>
        </div>

        {/* 4 KPI Metric Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Registered Patients
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{kpis.total}</span>
              <span className="text-[11px] font-medium text-slate-500">With a real appointment on file</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Active Patients
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Activity className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{kpis.withActiveVisit}</span>
              <span className="text-[11px] text-slate-500">Pending or confirmed visit</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                Confirmed Appointments
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
                <Bed className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-purple-900">{kpis.confirmedAppointments}</span>
              <span className="text-[11px] text-slate-500">Across all patients</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Pending Appointments
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                <AlertCircle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-900">{kpis.pendingAppointments}</span>
              <span className="text-[11px] font-medium text-amber-600">Awaiting confirmation</span>
            </div>
          </div>
        </div>

        {/* Master Patient Table Card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Controls Toolbar */}
          <div className="border-b border-slate-200 p-4 space-y-3 bg-slate-50/40">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Category Tab Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  const count = tabCounts[tab.key] || 0;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => {
                        setActiveTab(tab.key);
                        setPage(1);
                      }}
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

              {/* Department, Blood Group, and Search Filters */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Department Dropdown */}
                <select
                  value={selectedDept}
                  onChange={(e) => {
                    setSelectedDept(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-emerald-500 transition-colors shadow-2xs"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>

                {/* Blood Group Filter */}
                <select
                  value={selectedBlood}
                  onChange={(e) => {
                    setSelectedBlood(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-emerald-500 transition-colors shadow-2xs"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>

                {/* Search Bar */}
                <div className="relative min-w-[220px]">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    type="search"
                    placeholder="Search name, MRN, diagnosis, doc…"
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

          {/* Table Container */}
          <div className="overflow-x-auto min-h-[380px]">
            {loading ? (
              <TableSkeleton rows={6} cols={5} />
            ) : loadError ? (
              <EmptyState icon={Users} tone="error" title="Unable to load patients" description={loadError} />
            ) : paginatedPatients.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
                  <Users className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">No patients found</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  There are no patient records matching your current category or search criteria.
                </p>
                <button
                  onClick={() => {
                    setSearch('');
                    setSelectedDept('All Departments');
                    setSelectedBlood('All Blood Groups');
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
                    <th className="py-3 px-4">Demographics</th>
                    <th className="py-3 px-4">Dept & Attending Doctor</th>
                    <th className="py-3 px-4">Location / Ward Bed</th>
                    <th className="py-3 px-4">Diagnosis & Vitals</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedPatients.map((patient) => {
                    return (
                      <tr
                        key={patient.id}
                        className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                        onClick={() => setSelectedPatientForDrawer(patient)}
                      >
                        {/* Patient & MRN Cell */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {patient.avatar ? (
                              <img
                                src={patient.avatar}
                                alt={patient.name}
                                className="h-10 w-10 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200">
                                {initials(patient.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                                {patient.name}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                                <span className="font-mono font-semibold text-slate-700">{patient.mrn}</span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Phone className="h-3 w-3 text-slate-400" /> {patient.phone}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 truncate max-w-[170px]">{patient.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Demographics & Blood Group Cell */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 font-medium text-slate-800">
                              <span>{patient.age} yrs</span>
                              <span>•</span>
                              <span>{patient.gender}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-100">
                                Blood: {patient.bloodGroup}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {patient.totalVisits || 1} visits
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Department & Doctor Cell */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-100">
                              {patient.department || 'General Medicine'}
                            </span>
                            <div className="flex items-center gap-1 text-slate-700 font-medium text-[11px]">
                              <Stethoscope className="h-3.5 w-3.5 text-slate-400" />
                              <span>{patient.attendingDoctor || 'Doctor not assigned'}</span>
                            </div>
                          </div>
                        </td>

                        {/* Location / Ward Bed Cell */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 font-bold text-slate-800">
                              <Building2 className="h-3.5 w-3.5 text-slate-500" />
                              <span>{patient.wardBed || 'Outpatient Triage'}</span>
                            </div>
                            {patient.admissionDate && patient.admissionDate !== 'N/A' && (
                              <p className="text-[10px] text-slate-400">
                                Adm: {patient.admissionDate}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Diagnosis & Vitals Cell */}
                        <td className="py-3.5 px-4 max-w-[200px]">
                          <p className="text-xs text-slate-700 line-clamp-1 font-medium" title={patient.diagnosis}>
                            {patient.diagnosis || 'Routine clinical follow-up.'}
                          </p>
                          {patient.vitals && (
                            <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                              <span>BP: <strong className="text-slate-700">{patient.vitals.bp?.split(' ')[0]}</strong></span>
                              <span>•</span>
                              <span>SpO2: <strong className="text-slate-700">{patient.vitals.spo2}</strong></span>
                            </div>
                          )}
                        </td>

                        {/* Status Cell */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {getStatusBadge(patient.status)}
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {patient.status === 'Active OPD' && (
                              <button
                                onClick={() => {
                                  setPatientToAdmit(patient);
                                  setIsAdmitModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-purple-50 border border-purple-200 px-2.5 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-100 shadow-2xs transition-colors"
                              >
                                <Bed className="h-3 w-3" /> Admit
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedPatientForDrawer(patient)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
                            >
                              <Eye className="h-3.5 w-3.5 text-slate-500" /> EHR Profile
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
              Showing <strong className="text-slate-700">{paginatedPatients.length}</strong> of{' '}
              <strong className="text-slate-700">{filteredPatients.length}</strong> filtered patients
            </p>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((val) => Math.max(1, val - 1))}
                disabled={page === 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 shadow-2xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`h-7 min-w-[28px] rounded-md px-2 text-xs font-bold transition-colors ${
                      page === p
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setPage((val) => Math.min(totalPages, val + 1))}
                disabled={page === totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 shadow-2xs"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Patient Detail EHR Drawer */}
      <PatientDetailDrawer
        patient={selectedPatientForDrawer}
        isOpen={Boolean(selectedPatientForDrawer)}
        onClose={() => setSelectedPatientForDrawer(null)}
      />

      {/* Register Patient Modal */}
      <RegisterPatientModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onPatientRegistered={handlePatientRegistered}
      />

      {/* Admit Patient Modal */}
      <AdmitPatientModal
        isOpen={isAdmitModalOpen}
        onClose={() => {
          setIsAdmitModalOpen(false);
          setPatientToAdmit(null);
        }}
        onAdmit={(admitData) => {
          setPatients((prev) =>
            prev.map((p) =>
              p.id === patientToAdmit?.id
                ? {
                    ...p,
                    status: 'Inpatient (Admitted)',
                    wardBed: `${admitData.ward} · Bed ${admitData.bedNumber}`,
                    attendingDoctor: admitData.admittingDoctor,
                    admissionDate: 'Today',
                  }
                : p
            )
          );
          setIsAdmitModalOpen(false);
          setPatientToAdmit(null);
        }}
      />
    </HospitalLayout>
  );
}
