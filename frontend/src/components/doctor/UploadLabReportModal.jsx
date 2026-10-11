import React, { useState } from 'react';
import { X, UploadCloud, FileText, Check } from 'lucide-react';

export default function UploadLabReportModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [patient, setPatient] = useState('Priya Mehta (MRN #2026-9921)');
  const [reportType, setReportType] = useState('Skin Biopsy & Allergy Panel');
  const [fileName, setFileName] = useState('Allergy_Panel_Report_2026.pdf');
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
          <h3 className="text-base font-bold text-slate-900">+ Upload Diagnostic Lab Report</h3>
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
              <h4 className="text-sm font-bold text-slate-900">Lab Report Uploaded!</h4>
              <p className="text-slate-500">Attached to patient's electronic health record.</p>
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
                  <option value="Priya Mehta (MRN #2026-9921)">Priya Mehta (MRN #2026-9921)</option>
                  <option value="Rahul Sharma (MRN #2026-8841)">Rahul Sharma (MRN #2026-8841)</option>
                  <option value="Amit Kumar (MRN #2026-4412)">Amit Kumar (MRN #2026-4412)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">Report Category</label>
                <input
                  type="text"
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                />
              </div>

              <div className="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <UploadCloud className="mx-auto h-8 w-8 text-emerald-600 mb-2" />
                <p className="font-semibold text-slate-800">Drag & drop PDF / DICOM image</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Supports PDF, JPG, PNG up to 25MB</p>
                <div className="mt-3 inline-flex items-center gap-2 rounded bg-white px-3 py-1.5 border border-slate-200 text-slate-700 font-mono text-[11px]">
                  <FileText className="h-3.5 w-3.5 text-emerald-600" />
                  {fileName}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={onClose} className="rounded border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" className="rounded bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700">
                  Upload & Link Report
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
