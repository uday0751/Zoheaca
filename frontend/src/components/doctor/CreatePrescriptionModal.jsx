import React, { useState } from 'react';
import { X, Pill, Plus, Check } from 'lucide-react';

export default function CreatePrescriptionModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [patient, setPatient] = useState('Rahul Sharma (MRN #2026-8841)');
  const [rxNotes, setRxNotes] = useState('Apply topical gel twice daily after washing face.');
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSuccess(true);
    setTimeout(() => {
      onClose();
      setSuccess(false);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150 text-xs">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">+ Create Quick Prescription</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {success ? (
            <div className="py-6 text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">e-Prescription Dispatched!</h4>
              <p className="text-slate-500">Sent to patient mobile & pharmacy network.</p>
            </div>
          ) : (
            <>
              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">Select Patient</label>
                <select
                  value={patient}
                  onChange={(e) => setPatient(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900 font-medium"
                >
                  <option value="Rahul Sharma (MRN #2026-8841)">Rahul Sharma (MRN #2026-8841)</option>
                  <option value="Priya Mehta (MRN #2026-9921)">Priya Mehta (MRN #2026-9921)</option>
                  <option value="Amit Kumar (MRN #2026-4412)">Amit Kumar (MRN #2026-4412)</option>
                  <option value="Sneha Kapoor (MRN #2026-1189)">Sneha Kapoor (MRN #2026-1189)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">Prescription Items</label>
                <div className="rounded border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="font-semibold text-slate-900">1. Tab. Cetirizine 10mg — 1 tab OD (Night)</div>
                  <div className="font-semibold text-slate-900">2. Clindamycin Phosphate Gel 1% — Apply BD</div>
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">Special Instructions</label>
                <textarea
                  rows={3}
                  value={rxNotes}
                  onChange={(e) => setRxNotes(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={onClose} className="rounded border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" className="rounded bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700">
                  Generate & Sign Rx
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
