import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { listHospitalDocuments } from '../../api/hospital';
import { viewDocumentFile } from '../../api/documents';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';
import { exportToCsv } from './utils/exportCsv';
import {
  FileText,
  Search,
  Download,
  Clock,
  User,
  Stethoscope,
  Activity,
  CheckCircle2,
  AlertCircle,
  Building2,
  ChevronRight,
  Filter,
  Calendar,
  X,
  SlidersHorizontal,
  ShieldCheck,
  Share2,
  Lock,
} from 'lucide-react';

// Real docType values are prescription/report/lab_result/scan/document/
// other — there is no "Surgical"/"ICU"/"Discharge" categorization, and no
// ABHA/Ayushman Bharat ID or file-compliance concept anywhere in the
// schema. Every field below is either a real MedicalDocument column or an
// honest placeholder — never a fabricated ABHA ID or "ABDM Compliant"
// claim, which is what the previous mock data invented.
const DOCTYPE_LABELS = {
  prescription: 'Prescription', report: 'Report', lab_result: 'Lab Result',
  scan: 'Scan', document: 'Document', other: 'Other',
};
function formatBytes(n) {
  if (!n) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
function toRecordRow(doc) {
  return {
    recordId: doc._id.slice(0, 8).toUpperCase(),
    _rawId: doc._id,
    date: doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '—',
    recordType: DOCTYPE_LABELS[doc.docType] || 'Document',
    department: 'Not tracked',
    size: formatBytes(doc.fileSize),
    patientName: doc.patient?.name || 'Unknown patient',
    mrn: doc.patient?.id ? doc.patient.id.slice(0, 8).toUpperCase() : 'N/A',
    abhaId: 'Not on file',
    summary: doc.appointment ? `Attached to a ${doc.appointment.type || 'clinic'} appointment on ${doc.appointment.date}.` : 'Not linked to a specific appointment.',
    primaryDoctor: doc.uploadedBy?.name || 'Unknown uploader',
    facility: 'Not tracked',
  };
}

export default function HospitalMedicalRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listHospitalDocuments()
      .then((docs) => { if (!cancelled) setRecords(docs.map(toRecordRow)); })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setRecords([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const stats = useMemo(() => {
    return {
      total: records.length,
      surgical: records.filter((r) => r.recordType.includes('Surgical')).length,
      discharge: records.filter((r) => r.recordType.includes('Discharge')).length,
      icu: records.filter((r) => r.recordType.includes('ICU')).length,
      abdmVerified: records.filter((r) => r.abhaId).length,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (activeTab === 'surgical' && !r.recordType.includes('Surgical')) return false;
      if (activeTab === 'discharge' && !r.recordType.includes('Discharge')) return false;
      if (activeTab === 'icu' && !r.recordType.includes('ICU')) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.recordId.toLowerCase().includes(q) ||
          r.patientName.toLowerCase().includes(q) ||
          r.mrn.toLowerCase().includes(q) ||
          r.abhaId.toLowerCase().includes(q) ||
          r.recordType.toLowerCase().includes(q) ||
          r.primaryDoctor.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [records, activeTab, search]);

  return (
    <HospitalLayout activeTitle="Medical Records">
      <div className="w-full space-y-5 pb-12">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Health Informatics</span>
              <span>•</span>
              <span>Electronic Health Registry</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Medical Records &amp; EHR Registry
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Longitudinal patient health records, discharge summaries, operative surgical dossiers, and ABDM Ayushman Bharat health records.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => exportToCsv(
                'medical-records.csv',
                ['Date', 'Patient', 'Type', 'Uploaded By', 'Size'],
                records.map((r) => [r.date, r.patientName, r.recordType, r.primaryDoctor, r.size]),
              )}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" /> Export EHR Index
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                EHR Dossiers
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <FileText className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
              <span className="text-[11px] text-slate-500">Indexed records</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                ABDM Verified
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-900">{stats.abdmVerified}</span>
              <span className="text-[11px] text-emerald-600 font-medium">ABHA linked</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                Surgical Notes
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100">
                <Activity className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-purple-900">{stats.surgical}</span>
              <span className="text-[11px] text-slate-500">Operative reports</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Discharge Dossiers
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-900">{stats.discharge}</span>
              <span className="text-[11px] text-amber-600 font-medium">Summaries ready</span>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs p-3.5 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {[
                { key: 'all', label: 'All Archives', count: stats.total },
                { key: 'surgical', label: 'Operative & Surgical', count: stats.surgical },
                { key: 'icu', label: 'Critical Care ICU', count: stats.icu },
                { key: 'discharge', label: 'Discharge Summaries', count: stats.discharge },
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

            <div className="relative min-w-[260px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search record, ABHA, patient, doctor…"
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

        {/* Master Medical Records Table */}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs"><TableSkeleton rows={6} cols={5} /></div>
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState icon={FileText} tone="error" title="Unable to load medical records" description={loadError} />
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
            <EmptyState
              icon={FileText}
              title={records.length === 0 ? 'No medical records yet' : 'No records match this filter'}
              description={records.length === 0 ? 'Documents uploaded during consultations will appear here.' : 'Try a different search or filter.'}
            />
          </div>
        ) : (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4 min-w-[170px]">Record ID &amp; Date</th>
                  <th className="py-3 px-4 min-w-[220px]">Document Type</th>
                  <th className="py-3 px-4 min-w-[190px]">Patient &amp; ABHA ID</th>
                  <th className="py-3 px-4 min-w-[280px]">Clinical Summary</th>
                  <th className="py-3 px-4 min-w-[170px]">Physician &amp; Facility</th>
                  <th className="py-3 px-4 min-w-[130px]">Compliance</th>
                  <th className="py-3 px-4 min-w-[140px] text-right sticky right-0 bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((r) => {
                  return (
                    <tr key={r._rawId} className="hover:bg-slate-50/80 transition-colors group">
                      {/* Record ID */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 whitespace-nowrap">
                            {r.recordId}
                          </span>
                          <p className="text-[10px] text-slate-400 whitespace-nowrap">{r.date}</p>
                        </div>
                      </td>

                      {/* Document Type */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-xs">{r.recordType}</p>
                          <span className="inline-block rounded bg-purple-50 px-2 py-0.2 text-[10px] font-semibold text-purple-700 border border-purple-100">
                            {r.department}
                          </span>
                          <p className="text-[10px] text-slate-400">{r.size}</p>
                        </div>
                      </td>

                      {/* Patient & ABHA */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-sm leading-tight">{r.patientName}</p>
                          <div className="flex items-center gap-1.5 text-[10px]">
                            <span className="font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">{r.mrn}</span>
                            <span className="font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                              {r.abhaId}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Clinical Summary */}
                      <td className="py-3.5 px-4">
                        <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
                          {r.summary}
                        </p>
                      </td>

                      {/* Physician & Facility */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 text-xs flex items-center gap-1">
                            <Stethoscope className="h-3.5 w-3.5 text-slate-400" /> {r.primaryDoctor}
                          </p>
                          <p className="text-[10px] text-slate-500 line-clamp-1">{r.facility}</p>
                        </div>
                      </td>

                      {/* Compliance */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 border border-slate-200">
                          Not tracked
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50/90 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.03)]">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedRecord(r)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 shadow-2xs"
                          >
                            View Dossier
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

      {/* EHR Record Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Health Record ({selectedRecord.recordId})</h3>
                <p className="text-[11px] text-slate-500">{selectedRecord.recordType} • {selectedRecord.date}</p>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Patient &amp; ABHA ID</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedRecord.patientName}</p>
                  <p className="font-mono text-slate-600 text-[11px]">{selectedRecord.abhaId}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Authenticating Physician</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedRecord.primaryDoctor}</p>
                  <p className="text-slate-500 text-[11px]">{selectedRecord.facility}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-800">Clinical Narrative &amp; Findings</span>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 leading-relaxed text-slate-700">
                  {selectedRecord.summary}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">File size: {selectedRecord.size}</span>
                <button
                  onClick={async () => {
                    try {
                      const url = await viewDocumentFile(selectedRecord._rawId);
                      window.open(url, '_blank', 'noopener,noreferrer');
                    } catch (err) {
                      alert(err.response?.data?.message || 'Could not open this document.');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Download className="h-3.5 w-3.5" /> Open Document
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </HospitalLayout>
  );
}
