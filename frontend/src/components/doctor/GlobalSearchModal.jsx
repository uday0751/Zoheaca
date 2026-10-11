import React, { useState, useEffect } from 'react';
import { Search, X, User, Calendar, FileText, ArrowRight } from 'lucide-react';

export default function GlobalSearchModal({ isOpen, onClose, onSelectPatient }) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mockDatabase = [
    { type: 'patient', name: 'Rahul Sharma', sub: '32 • Male • MRN #2026-8841', extra: 'Acne Vulgaris' },
    { type: 'patient', name: 'Priya Mehta', sub: '28 • Female • MRN #2026-9921', extra: 'Atopic Eczema' },
    { type: 'patient', name: 'Amit Kumar', sub: '45 • Male • MRN #2026-4412', extra: 'Plaque Psoriasis' },
    { type: 'appointment', name: '09:30 AM Consultation', sub: 'Rahul Sharma • Video Consultation', extra: 'Today' },
    { type: 'appointment', name: '10:15 AM Clinic Visit', sub: 'Priya Mehta • In-person Clinic', extra: 'Today' },
    { type: 'report', name: 'Allergy Panel Report', sub: 'Priya Mehta • 26 Aug 2026', extra: 'PDF' },
    { type: 'prescription', name: 'Cetirizine + Clindamycin Rx', sub: 'Rahul Sharma • Active', extra: 'e-Rx' },
  ];

  const filtered = query.trim()
    ? mockDatabase.filter(
        (item) =>
          item.name.toLowerCase().includes(query.toLowerCase()) ||
          item.sub.toLowerCase().includes(query.toLowerCase()) ||
          item.extra.toLowerCase().includes(query.toLowerCase())
      )
    : mockDatabase.slice(0, 5);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/60 p-4 pt-20 backdrop-blur-xs">
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 bg-slate-50">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patients, MRN, appointments, reports... (press Esc to exit)"
            className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-100 text-xs">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-slate-400">No records found matching "{query}"</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (onSelectPatient && item.type === 'patient') {
                    onSelectPatient({ name: item.name, ageGender: item.sub.split('•')[0] + '•' + item.sub.split('•')[1] });
                  }
                  onClose();
                }}
                className="flex w-full items-center justify-between p-3 rounded-lg hover:bg-emerald-50/70 text-left transition-colors group"
              >
                <div className="flex items-center gap-3">
                  {item.type === 'patient' && <User className="h-4 w-4 text-emerald-600" />}
                  {item.type === 'appointment' && <Calendar className="h-4 w-4 text-emerald-600" />}
                  {item.type === 'report' && <FileText className="h-4 w-4 text-amber-600" />}
                  {item.type === 'prescription' && <FileText className="h-4 w-4 text-purple-600" />}
                  <div>
                    <p className="font-semibold text-slate-900 group-hover:text-emerald-600">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.sub}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-slate-400 group-hover:text-emerald-600">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{item.extra}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
            ))
          )}
        </div>

        {/* Quick Shortcut Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-400">
          <span>Search tip: Try entering patient name or MRN number</span>
          <span className="font-mono bg-slate-200 px-1.5 py-0.5 rounded text-slate-700">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
