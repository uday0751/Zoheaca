import React, { useState } from 'react';
import { X, HelpCircle, CheckCircle2, Send } from 'lucide-react';
import { createHospitalTicket } from '../../../api/support';

const DEPARTMENT_TO_CATEGORY = {
  'Billing & POS Payment Gateways': 'billing',
  'TPA Insurance & Cashless Desk': 'billing',
  'EMR & Clinical Records': 'medical',
  'PACS & Diagnostic Imaging': 'technical',
  'Staff Access & Security': 'account',
};
const SEVERITY_TO_PRIORITY = { Critical: 'urgent', High: 'high', Medium: 'normal', Low: 'low' };

export default function CreateSupportTicketModal({ isOpen, onClose, onCreated }) {
  const [subject, setSubject] = useState('');
  const [department, setDepartment] = useState('Billing & POS Payment Gateways');
  const [severity, setSeverity] = useState('High');
  const [description, setDescription] = useState('');
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const ticket = await createHospitalTicket({
        subject,
        body: `Impacted service: ${department}\n\n${description}`,
        category: DEPARTMENT_TO_CATEGORY[department] || 'other',
        priority: SEVERITY_TO_PRIORITY[severity] || 'normal',
      });
      setSuccess(ticket);
      if (onCreated) onCreated(ticket);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit this ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0FA87A]">
              <HelpCircle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Open Priority Support Ticket</h3>
              <p className="text-[11px] text-slate-500">24x7 Dedicated Enterprise Response</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {success ? (
          <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            <h4 className="text-base font-bold text-slate-900">Ticket submitted</h4>
            <p className="text-xs text-slate-500 max-w-sm">
              Reference <span className="font-mono font-bold text-slate-700">{success._id.slice(0, 8)}</span> — our support team has been notified and will respond here.
            </p>
            <button
              onClick={onClose}
              className="mt-2 rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
            
            {/* Subject */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Issue Subject / Summary *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. TPA insurance gateway webhook latency"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
              />
            </div>

            {/* Department & Severity */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Impacted Service *</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
                >
                  <option value="Billing & POS Payment Gateways">Billing &amp; POS Gateways</option>
                  <option value="TPA Insurance & Cashless Desk">TPA &amp; Cashless Desk</option>
                  <option value="EMR & Clinical Records">EMR &amp; Clinical Records</option>
                  <option value="PACS & Diagnostic Imaging">PACS &amp; Imaging Server</option>
                  <option value="Staff Access & Security">Staff Access &amp; Security</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Severity Level *</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-bold focus:border-[#0FA87A] focus:outline-none"
                >
                  <option value="Critical">🔴 Critical (Clinical Blocker)</option>
                  <option value="High">🟠 High Priority (Urgent)</option>
                  <option value="Medium">🟡 Medium (Operational)</option>
                  <option value="Low">🟢 Low (General Question)</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Detailed Description &amp; Error Notes *</label>
              <textarea
                required
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe the steps to reproduce, affected patient UHIDs, or error messages..."
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-900 focus:border-[#0FA87A] focus:outline-none resize-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">{error}</div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold shadow-xs hover:shadow-sm transition flex items-center gap-1.5 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? 'Submitting…' : 'Submit Ticket'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
