import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  Download,
  Building2,
  Stethoscope,
  Clock,
  ExternalLink,
  Award,
  Mail,
  Phone,
  Calendar,
} from 'lucide-react';

export default function AdminReviewModal({
  isOpen,
  onClose,
  item,
  onApprove,
  onReject,
  onRequestInfo,
}) {
  const [internalNote, setInternalNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !item) return null;

  // No artificial delay — waits for the real backend call (actionFn) to
  // actually resolve before closing, instead of optimistically closing on a
  // timer while the request is still in flight.
  const handleAction = async (actionFn) => {
    setIsSubmitting(true);
    try {
      await actionFn(item.id, internalNote);
    } finally {
      setIsSubmitting(false);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
              {item.type === 'Doctor' ? (
                <Stethoscope className="h-5 w-5" />
              ) : (
                <Building2 className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Verification Review: {item.id}
                </h3>
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  item.urgency === 'high'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  {item.urgency === 'high' ? 'Priority Queue' : 'Standard Queue'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Submitted on {item.submittedDate} • {item.type} Credentialing
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Applicant Profile Card */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800 font-bold text-base border border-amber-200">
                  {item.applicantName.charAt(0)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    {item.applicantName}
                  </h4>
                  <p className="text-xs font-medium text-amber-700">
                    {item.applicantRole}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.facilityAffiliation}
                  </p>
                </div>
              </div>

              <div className="text-right text-xs space-y-1">
                <div className="flex items-center gap-1.5 text-slate-600 justify-end">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  <span>{item.applicantEmail}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600 justify-end">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span>{item.applicantPhone}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-slate-200/80 pt-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Reg / License #</span>
                <span className="font-semibold text-slate-800">{item.nmcNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Issuing Council</span>
                <span className="font-semibold text-slate-800">{item.stateCouncil}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Experience / Tenure</span>
                <span className="font-semibold text-slate-800">{item.experienceYears} Years</span>
              </div>
            </div>
          </div>

          {/* Documents Checklist */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-slate-400" />
                Submitted Compliance Documents ({item.documents?.length || 0})
              </h4>
              <span className="text-[11px] text-emerald-700 font-semibold">
                NMC / NABH Verification API Active
              </span>
            </div>

            <div className="space-y-2">
              {item.documents?.map((doc, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800">{doc.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {doc.type} • {doc.size} • Uploaded with cryptographically signed hash
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {doc.verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Validated
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                        <Clock className="h-3 w-3 text-amber-600" /> Manual Check
                      </span>
                    )}

                    {doc.url && (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                        title="View document"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Admin Internal Note */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Reviewer Notes &amp; Verification Remarks (Optional)
            </label>
            <textarea
              rows={2}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Add audit justification notes for compliance log..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleAction(onRequestInfo)}
              className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors"
            >
              Request Info
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleAction(onReject)}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
            >
              Reject
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleAction(onApprove)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve Verification
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
