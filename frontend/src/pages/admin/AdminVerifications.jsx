import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  BadgeCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  Building2,
  Stethoscope,
  ArrowRight,
  ShieldCheck,
  Download,
} from 'lucide-react';
import AdminReviewModal from './components/AdminReviewModal';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import { listUnverifiedDoctors, verifyDoctor, listHospitals, reviewHospitalVerification } from '../../api/adminPg';

// A real doctor/hospital unverified-queue item is a plain boolean-gated
// row (DoctorProfile.verified / Organization.verified) — there is no
// tri-state "Pending/In Review/Rejected" workflow anywhere in the
// PostgreSQL schema, and no per-document verification sub-list. Both are
// left as honest gaps below rather than fabricated to match the richer
// mock shape.
function mapDoctorItem(d) {
  const facilities = (d.doctorOrganizations || []).map((o) => o.organization?.name).filter(Boolean);
  return {
    id: d.id, type: 'Doctor',
    applicantName: d.name, applicantRole: d.doctorProfile?.specialty || 'Doctor',
    applicantEmail: d.email, applicantPhone: d.phone || 'Not provided',
    nmcNumber: d.doctorProfile?.licenseNumber || 'Not tracked', stateCouncil: 'Not tracked',
    experienceYears: d.doctorProfile?.experienceYears ?? '—',
    facilityAffiliation: facilities.join(', ') || 'Unaffiliated',
    submittedDate: new Date(d.createdAt).toLocaleDateString(),
    documents: [], status: 'Pending Review',
  };
}
function mapHospitalItem(o) {
  return {
    id: o.id, type: 'Hospital',
    applicantName: o.name, applicantRole: o.type === 'clinic' ? 'Clinic' : 'Hospital',
    applicantEmail: o.owner?.email, applicantPhone: 'Not provided',
    nmcNumber: 'Not tracked', stateCouncil: 'Not tracked', experienceYears: '—',
    facilityAffiliation: o.city || 'Location not set',
    submittedDate: new Date(o.createdAt).toLocaleDateString(),
    documents: [], status: 'Pending Review',
  };
}

export default function AdminVerifications() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [filterTab, setFilterTab] = useState('pending'); // pending, review, all
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReviewItem, setSelectedReviewItem] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const fetchQueue = async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const [doctorsData, hospitalsData] = await Promise.all([
        listUnverifiedDoctors(),
        listHospitals({ verified: false, limit: 100 }),
      ]);
      const merged = [...doctorsData.map(mapDoctorItem), ...hospitalsData.organizations.map(mapHospitalItem)];
      setItems(merged);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  // 'In Review'/'Rejected' have no real backend state — every real queue
  // item is genuinely 'Pending Review' until approved. The 'review' tab
  // is therefore always empty here, honestly.
  const filtered = items.filter((item) => {
    const matchesTab = filterTab === 'all' || (filterTab === 'pending' && item.status === 'Pending Review') || filterTab === 'review' && false;

    const matchesSearch =
      item.applicantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.applicantRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nmcNumber.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const handleApprove = async (id) => {
    const target = items.find((it) => it.id === id);
    try {
      if (target.type === 'Doctor') await verifyDoctor(id);
      else await reviewHospitalVerification(id, true);
      showToast(`Verification for ${target.applicantName} successfully APPROVED.`);
      setSelectedReviewItem(null);
      fetchQueue();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to approve verification.');
    }
  };

  const handleReject = (id) => {
    showToast('Rejection is not supported — PostgreSQL only tracks a verified/unverified boolean, with no rejected state.');
    setSelectedReviewItem(null);
  };

  const handleRequestInfo = (id) => {
    showToast('Requesting additional info is not supported — there is no "in review" workflow state in the backend yet.');
    setSelectedReviewItem(null);
  };

  return (
    <AdminLayout activeTitle="Verification Queue">
      
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Review Modal */}
      <AdminReviewModal
        isOpen={Boolean(selectedReviewItem)}
        onClose={() => setSelectedReviewItem(null)}
        item={selectedReviewItem}
        onApprove={handleApprove}
        onReject={handleReject}
        onRequestInfo={handleRequestInfo}
      />

      <div className="space-y-3 pb-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-2xs">
              <BadgeCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Verification &amp; Credentialing Operations
                </h1>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  {items.length} Queue Items
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Multi-tier credential verification, NMC medical council check &amp; NABH accreditation reviews
              </p>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search applicant name, reg #, hospital..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200/80">
            <button
              onClick={() => setFilterTab('pending')}
              className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                filterTab === 'pending'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pending Review ({items.filter((i) => i.status === 'Pending Review').length})
            </button>
            <button
              onClick={() => setFilterTab('review')}
              className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                filterTab === 'review'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              In Review ({items.filter((i) => i.status === 'In Review').length})
            </button>
            <button
              onClick={() => setFilterTab('all')}
              className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                filterTab === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Records
            </button>
          </div>
        </div>

        {/* Verifications List Table */}
        {isLoading ? (
          <AdminLoadingState message="Loading verification queue..." />
        ) : errorState ? (
          <AdminErrorState message={errorState} onRetry={fetchQueue} />
        ) : (
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                  <th className="py-2.5 px-3 rounded-l-xl">Applicant</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">License &amp; Council</th>
                  <th className="py-2.5 px-3">Documents</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400 text-xs">No verification items match this filter.</td></tr>
                )}
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-amber-50/20 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5 min-w-[200px]">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 font-black text-xs border border-amber-100 shadow-2xs">
                          {item.type === 'Doctor' ? (
                            <Stethoscope className="h-4 w-4" />
                          ) : (
                            <Building2 className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900 text-xs">{item.applicantName}</p>
                          <p className="text-[10px] text-slate-400">{item.applicantRole}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {item.type}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-800 text-xs">{item.nmcNumber}</p>
                      <p className="text-[10px] text-slate-400">{item.stateCouncil}</p>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-800 font-extrabold text-[10px]">
                        <FileText className="h-3 w-3 text-emerald-600" />
                        <span>{item.documents.length} Files</span>
                      </div>
                      <span className="text-[9px] text-emerald-700 font-bold">
                        {item.documents.filter((d) => d.verified).length} Auto-verified
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          item.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : item.status === 'In Review'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : item.status === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedReviewItem(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs hover:bg-amber-600 hover:text-white hover:border-amber-600 transition-all"
                      >
                        <span>Review</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        )}

      </div>
    </AdminLayout>
  );
}
