import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Stethoscope,
  Building2,
  FileText,
  CheckCircle2,
  Clock,
  ArrowRight,
  Filter,
  Search,
  ExternalLink,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import { listUnverifiedDoctors, listHospitals } from '../../../api/adminPg';
import AdminLoadingState from './AdminLoadingState';
import AdminErrorState from './AdminErrorState';

// Real unverified doctor/hospital rows, mapped onto this widget's mock
// shape. There is no submission-urgency/SLA concept in the schema — every
// item shows a neutral 'Normal' badge rather than a fabricated SLA clock,
// and there's no per-document verification sub-list, so the checklist
// always reads 0/0 (honest, not a bug).
function mapDoctorItem(d) {
  const facilities = (d.doctorOrganizations || []).map((o) => o.organization?.name).filter(Boolean);
  return {
    id: d.id, type: 'Doctor', applicantName: d.name, applicantRole: d.doctorProfile?.specialty || 'Doctor',
    applicantEmail: d.email, applicantPhone: d.phone || 'Not provided',
    nmcNumber: d.doctorProfile?.licenseNumber || 'Not tracked', stateCouncil: 'Not tracked',
    experienceYears: d.doctorProfile?.experienceYears ?? '—',
    facilityAffiliation: facilities.join(', ') || 'Unaffiliated',
    submittedDate: new Date(d.createdAt).toLocaleDateString(), documents: [], urgency: 'low', status: 'Pending Review',
  };
}
function mapHospitalItem(o) {
  return {
    id: o.id, type: 'Hospital', applicantName: o.name, applicantRole: o.type === 'clinic' ? 'Clinic' : 'Hospital',
    applicantEmail: o.owner?.email, applicantPhone: 'Not provided',
    nmcNumber: 'Not tracked', stateCouncil: 'Not tracked', experienceYears: '—',
    facilityAffiliation: o.city || 'Location not set',
    submittedDate: new Date(o.createdAt).toLocaleDateString(), documents: [], urgency: 'low', status: 'Pending Review',
  };
}

export default function AdminVerificationQueue({ onReviewItem }) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchQueue = async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const [doctorsData, hospitalsData] = await Promise.all([
        listUnverifiedDoctors(),
        listHospitals({ verified: false, limit: 100 }),
      ]);
      setItems([...doctorsData.map(mapDoctorItem), ...hospitalsData.organizations.map(mapHospitalItem)]);
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to load the verification queue.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const filtered = items.filter((item) => {
    const matchesType =
      filterType === 'all' ||
      (filterType === 'doctor' && item.type === 'Doctor') ||
      (filterType === 'hospital' && (item.type === 'Hospital' || item.type === 'Diagnostic Centre'));

    const matchesSearch =
      item.applicantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.applicantRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.facilityAffiliation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nmcNumber.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesType && matchesSearch;
  });

  const getUrgencyBadge = (urgency) => {
    if (urgency === 'high') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
          <Clock className="h-2.5 w-2.5" /> Urgent (&lt;24h)
        </span>
      );
    }
    if (urgency === 'medium') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
          Standard SLA
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200">
        Normal
      </span>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
      
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
            <BadgeCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Verification &amp; Credentialing Queue
              </h3>
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200 shadow-2xs">
                {items.length} Pending
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Doctor NMC credentialing &amp; hospital NABH accreditation review
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search applicant, reg #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-xl border border-slate-200/90 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/10 focus:outline-none w-44 sm:w-52 transition-all"
            />
          </div>

          {/* Type Filter Buttons */}
          <div className="flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80 shadow-inner">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterType('doctor')}
              className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                filterType === 'doctor'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Doctors
            </button>
            <button
              type="button"
              onClick={() => setFilterType('hospital')}
              className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                filterType === 'hospital'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Facilities
            </button>
          </div>

          <Link
            to="/admin/verifications"
            className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 ml-1"
          >
            <span>Full Queue</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Table Content */}
      <div className="mt-2.5 overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
              <th className="py-2.5 px-3 rounded-l-xl">Applicant</th>
              <th className="py-2.5 px-3">Type &amp; Credentials</th>
              <th className="py-2.5 px-3">Submitted</th>
              <th className="py-2.5 px-3">Documents</th>
              <th className="py-2.5 px-3">SLA / Status</th>
              <th className="py-2.5 px-3 text-right rounded-r-xl">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400 text-xs font-medium">
                  No pending verification requests matching your query.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const verifiedDocsCount = item.documents?.filter((d) => d.verified).length || 0;
                const totalDocsCount = item.documents?.length || 0;

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-amber-50/25 transition-colors group"
                  >
                    {/* Applicant Name & Details */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5 min-w-[200px]">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] border border-amber-100 font-black text-xs shadow-2xs">
                          {item.type === 'Doctor' ? (
                            <Stethoscope className="h-4 w-4" />
                          ) : (
                            <Building2 className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 group-hover:text-[#D97706] transition-colors truncate text-xs">
                            {item.applicantName}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {item.applicantRole}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Type & Credentials */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800 text-xs flex items-center gap-1">
                          {item.nmcNumber}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {item.facilityAffiliation}
                        </span>
                      </div>
                    </td>

                    {/* Submitted Date */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="text-xs text-slate-700 font-medium block">
                        {item.submittedDate}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {item.id}
                      </span>
                    </td>

                    {/* Documents checklist */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200">
                        <FileText className="h-3 w-3 text-slate-500" />
                        <span>{verifiedDocsCount}/{totalDocsCount} Verified</span>
                      </span>
                    </td>

                    {/* SLA Urgency & Status */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        {getUrgencyBadge(item.urgency)}
                        <span className="text-[10px] font-bold text-slate-500">
                          {item.status}
                        </span>
                      </div>
                    </td>

                    {/* Action Button */}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onReviewItem && onReviewItem(item)}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 border border-amber-200/90 shadow-2xs hover:bg-[#D97706] hover:text-white hover:border-[#D97706] transition-all group/btn active:scale-95"
                      >
                        <span>Review</span>
                        <ArrowRight className="h-3 w-3 group-hover/btn:translate-x-0.5 transition-transform" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
