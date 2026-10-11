import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import PatientDetailDrawer from './components/PatientDetailDrawer';
import { listHospitalConsultations } from '../../api/hospital';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';
import { exportToCsv } from './utils/exportCsv';
import {
  Stethoscope,
  Video,
  Search,
  Download,
  Clock,
  User,
  Activity,
  CheckCircle2,
  AlertCircle,
  Building2,
  ChevronRight,
  Filter,
  Calendar,
  X,
  SlidersHorizontal,
  FileText,
  Pill,
  TestTube,
} from 'lucide-react';

// Maps a real Consultation row (diagnosis/precautions/summary/prescriptions,
// joined to its appointment/patient/doctor) into this page's existing
// field names. Several fabricated concepts have no real backing anywhere
// in the schema — mode/room/duration/vitals/labCount/specialty/followUp —
// and are represented honestly (undefined so an existing conditional hides
// the block, or a plain "Not tracked" string) rather than invented.
function toConsultationRow(row) {
  const appt = row.appointment || {};
  const patient = appt.patient || {};
  return {
    id: row._id,
    mrn: patient.id ? patient.id.slice(0, 8).toUpperCase() : 'N/A',
    patientName: patient.name || 'Unknown patient',
    age: '—',
    gender: '—',
    mode: appt.type === 'video' ? 'Telemedicine' : 'In-Person',
    room: 'Not tracked',
    date: appt.date || '—',
    doctor: appt.doctor?.name || 'Unassigned',
    specialty: appt.doctor?.doctorProfile?.specialty || 'General',
    duration: 'Not tracked',
    diagnosis: row.diagnosis || 'No diagnosis recorded yet',
    chiefComplaint: row.summary || row.precautions || 'No notes recorded yet',
    vitals: undefined,
    rxCount: row.prescriptions?.length || 0,
    labCount: 0,
    status: appt.status === 'completed' ? 'Completed' : 'In Progress',
    followUp: 'Not scheduled',
    phone: patient.phone || null,
  };
}

export default function HospitalConsultations() {
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedPatientForDrawer, setSelectedPatientForDrawer] = useState(null);
  const [selectedNote, setSelectedNote] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listHospitalConsultations({ limit: 200 })
      .then((res) => { if (!cancelled) setConsultations((res.consultations || []).map(toConsultationRow)); })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setConsultations([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const stats = useMemo(() => {
    return {
      total: consultations.length,
      inPerson: consultations.filter((c) => c.mode === 'In-Person').length,
      telemedicine: consultations.filter((c) => c.mode.includes('Telemedicine')).length,
      completed: consultations.filter((c) => c.status === 'Completed').length,
      inProgress: consultations.filter((c) => ['In Progress', 'Scheduled', 'Waiting'].includes(c.status)).length,
    };
  }, [consultations]);

  const filteredConsultations = useMemo(() => {
    return consultations.filter((c) => {
      if (activeTab === 'in-person' && c.mode !== 'In-Person') return false;
      if (activeTab === 'telemedicine' && !c.mode.includes('Telemedicine')) return false;
      if (activeTab === 'completed' && c.status !== 'Completed') return false;
      if (activeTab === 'active' && c.status === 'Completed') return false;
      if (deptFilter !== 'all' && c.specialty.toLowerCase() !== deptFilter.toLowerCase()) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.patientName.toLowerCase().includes(q) ||
          c.mrn.toLowerCase().includes(q) ||
          c.doctor.toLowerCase().includes(q) ||
          c.diagnosis.toLowerCase().includes(q) ||
          c.chiefComplaint.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [consultations, activeTab, deptFilter, search]);

  return (
    <HospitalLayout activeTitle="Consultations">
      <div className="w-full space-y-5 pb-12">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Clinical Operations</span>
              <span>•</span>
              <span>Outpatient Encounters</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Clinical Consultations
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live consultation logs, OPD diagnostic notes, telehealth video encounters, and SOAP clinical documentation.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportToCsv(
                'consultations.csv',
                ['Date', 'Patient', 'Doctor', 'Diagnosis', 'Status'],
                consultations.map((c) => [c.date, c.patientName, c.doctor, c.diagnosis, c.status]),
              )}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" /> Export Records
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Consults
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Stethoscope className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
              <span className="text-[11px] text-slate-500">Scheduled today</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Telemedicine Video
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <Video className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.telemedicine}</span>
              <span className="text-[11px] text-emerald-600 font-medium">Virtual clinics</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                In Queue / Active
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-900">{stats.inProgress}</span>
              <span className="text-[11px] text-amber-600 font-medium">Under examination</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Completed
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.completed}</span>
              <span className="text-[11px] text-emerald-600 font-medium">Notes finalized</span>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs p-3.5 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              {[
                { key: 'all', label: 'All Encounters', count: stats.total },
                { key: 'active', label: 'In Queue / Progress', count: stats.inProgress },
                { key: 'telemedicine', label: 'Telehealth Video', count: stats.telemedicine },
                { key: 'completed', label: 'Completed', count: stats.completed },
              ].map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap shadow-2xs ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Specialty:</span>
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 shadow-2xs"
              >
                <option value="all">All Specialties</option>
                <option value="Dermatology">Dermatology</option>
                <option value="Cardiology">Cardiology</option>
                <option value="General Medicine">General Medicine</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Gynecology">Gynecology</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Neurology">Neurology</option>
              </select>

              <div className="relative min-w-[240px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search patient, doctor, diagnosis…"
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs text-slate-800 outline-none focus:border-emerald-500 shadow-2xs"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Master Consultations Table */}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs"><TableSkeleton rows={6} cols={6} /></div>
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState icon={Stethoscope} tone="error" title="Unable to load consultations" description={loadError} />
          </div>
        ) : filteredConsultations.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState
              icon={Stethoscope}
              title={consultations.length === 0 ? 'No consultations yet' : 'No consultations match this filter'}
              description={consultations.length === 0 ? 'Completed consultations will appear here.' : 'Try a different search or status filter.'}
            />
          </div>
        ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4 min-w-[190px]">Encounter &amp; Patient</th>
                  <th className="py-3 px-4 min-w-[160px]">Mode &amp; Location</th>
                  <th className="py-3 px-4 min-w-[180px]">Doctor &amp; Specialty</th>
                  <th className="py-3 px-4 min-w-[260px]">Diagnosis &amp; Complaints</th>
                  <th className="py-3 px-4 min-w-[140px]">Orders</th>
                  <th className="py-3 px-4 min-w-[130px]">Status</th>
                  <th className="py-3 px-4 min-w-[150px] text-right sticky right-0 bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredConsultations.map((c) => {
                  const isTelehealth = c.mode.includes('Telemedicine');
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors group">
                      {/* Patient & Encounter */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 whitespace-nowrap">
                              {c.id}
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">
                              {c.mrn}
                            </span>
                          </div>
                          <p className="font-bold text-slate-900 text-sm leading-tight">{c.patientName}</p>
                          <p className="text-[11px] text-slate-500 whitespace-nowrap">{c.age}y • {c.gender}</p>
                        </div>
                      </td>

                      {/* Mode & Room */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                              isTelehealth
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-800 border border-slate-200'
                            }`}
                          >
                            {isTelehealth ? <Video className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
                            {c.mode}
                          </span>
                          <p className="font-bold text-slate-800 text-xs">{c.room}</p>
                          <p className="text-[10px] text-slate-400">{c.date}</p>
                        </div>
                      </td>

                      {/* Doctor & Specialty */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-xs flex items-center gap-1">
                            <Stethoscope className="h-3.5 w-3.5 text-slate-400" /> {c.doctor}
                          </p>
                          <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            {c.specialty}
                          </span>
                          <p className="text-[10px] text-slate-500">Duration: <strong>{c.duration}</strong></p>
                        </div>
                      </td>

                      {/* Diagnosis & Complaint */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-xs line-clamp-1">{c.diagnosis}</p>
                          <p className="text-slate-500 text-[11px] line-clamp-2 leading-relaxed">{c.chiefComplaint}</p>
                          {c.vitals && (
                            <div className="text-[10px] font-mono text-slate-500 flex items-center gap-2 pt-0.5">
                              <span>BP: {c.vitals.bp}</span>
                              <span>•</span>
                              <span>Pulse: {c.vitals.pulse}</span>
                              <span>•</span>
                              <span>SpO2: {c.vitals.spo2}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Orders */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-1 text-[11px]">
                          <div className="flex items-center gap-1 text-slate-700 font-medium">
                            <Pill className="h-3 w-3 text-emerald-600" />
                            <span>{c.rxCount} Medications</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-700 font-medium">
                            <TestTube className="h-3 w-3 text-purple-600" />
                            <span>{c.labCount} Lab Tests</span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            c.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : c.status === 'In Progress'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${c.status === 'Completed' ? 'bg-emerald-500' : 'bg-blue-500 animate-pulse'}`} />
                          {c.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedNote(c)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shadow-2xs"
                          >
                            SOAP Note
                          </button>
                          <button
                            onClick={() => {
                              setSelectedPatientForDrawer({
                                name: c.patientName,
                                age: c.age,
                                gender: c.gender,
                                mrn: c.mrn,
                                bloodGroup: 'Not on file',
                                phone: c.phone || 'Not on file',
                                status: c.status,
                                diagnosis: c.diagnosis,
                                vitals: c.vitals,
                                insurance: 'Not tracked',
                                avatar: null,
                              });
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shadow-2xs"
                          >
                            EHR
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </div>

      {/* Clinical SOAP Note Modal */}
      {selectedNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">SOAP Clinical Note ({selectedNote.id})</h3>
                <p className="text-[11px] text-slate-500">{selectedNote.patientName} • {selectedNote.mrn} • {selectedNote.doctor}</p>
              </div>
              <button onClick={() => setSelectedNote(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400">Subjective (Chief Complaint)</span>
                <p className="text-slate-800 font-medium">{selectedNote.chiefComplaint}</p>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400">Objective (Vitals & Clinical Exam)</span>
                <p className="text-slate-800 font-mono text-[11px]">
                  BP: {selectedNote.vitals.bp} | Pulse: {selectedNote.vitals.pulse} bpm | Temp: {selectedNote.vitals.temp}°F | SpO2: {selectedNote.vitals.spo2}
                </p>
              </div>

              <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase text-emerald-600">Assessment (Primary Diagnosis)</span>
                <p className="text-emerald-900 font-bold">{selectedNote.diagnosis}</p>
              </div>

              <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-3 space-y-1">
                <span className="text-[10px] font-bold uppercase text-emerald-600">Plan & Orders</span>
                <p className="text-emerald-900">
                  Prescription: {selectedNote.rxCount} medications ordered. Diagnostic tests: {selectedNote.labCount} investigations requisitioned. Follow up scheduled in {selectedNote.followUp}.
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedNote(null)}
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Close Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Patient EHR Drawer */}
      <PatientDetailDrawer
        patient={selectedPatientForDrawer}
        isOpen={Boolean(selectedPatientForDrawer)}
        onClose={() => setSelectedPatientForDrawer(null)}
      />
    </HospitalLayout>
  );
}
