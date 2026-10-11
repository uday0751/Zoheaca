import React, { useState, useEffect, useRef } from 'react';
import { Search, X, User, Stethoscope, Calendar, ArrowRight, Loader2 } from 'lucide-react';
import { listHospitalPatients, searchHospitalDoctors, listHospitalAppointmentsPage } from '../../../api/hospital';

export default function HospitalGlobalSearchModal({ isOpen, onClose, onSelectResult }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
      return;
    }
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      Promise.all([
        listHospitalPatients({ search: term }).catch(() => []),
        searchHospitalDoctors({ search: term, limit: 5 }).catch(() => ({ doctors: [] })),
        listHospitalAppointmentsPage({ search: term, limit: 5 }).catch(() => ({ appointments: [] })),
      ])
        .then(([patients, doctorRes, apptRes]) => {
          const patientResults = (patients || []).slice(0, 5).map((p) => ({
            type: 'patient',
            category: 'Patient',
            title: p.name,
            sub: [p.email, p.phone].filter(Boolean).join(' • '),
            icon: User,
          }));
          const doctorResults = (doctorRes.doctors || []).slice(0, 5).map((d) => ({
            type: 'doctor',
            category: 'Doctor',
            title: d.user?.name || 'Unnamed Doctor',
            sub: d.specialty || d.clinicName || '',
            icon: Stethoscope,
          }));
          const apptResults = (apptRes.appointments || []).slice(0, 5).map((a) => ({
            type: 'appointment',
            category: 'Appointment',
            title: `${a.patient?.name || 'Patient'} — ${a.doctor?.name || 'Doctor'}`,
            sub: `${new Date(a.date || a.scheduledAt || a.createdAt).toLocaleDateString()} • ${a.status}`,
            icon: Calendar,
          }));
          setResults([...patientResults, ...doctorResults, ...apptResults]);
        })
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [query, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/60 p-4 pt-16 backdrop-blur-xs">
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 bg-slate-50">
          <Search className="h-4 w-4 text-slate-400 flex-shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patients, doctors, appointments... (Esc to close)"
            className="w-full bg-transparent text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          {loading && <Loader2 className="h-3.5 w-3.5 text-slate-400 animate-spin flex-shrink-0" />}
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-100 text-xs">
          {query.trim().length < 2 ? (
            <div className="py-8 text-center text-slate-400">
              <p>Type at least 2 characters to search.</p>
              <p className="text-[11px] text-slate-400 mt-1">Search by patient name, doctor, or appointment.</p>
            </div>
          ) : !loading && results.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <p>No results found for &ldquo;{query}&rdquo;</p>
              <p className="text-[11px] text-slate-400 mt-1">Try a different name or keyword.</p>
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={`${item.type}-${idx}`}
                  onClick={() => {
                    if (onSelectResult) onSelectResult(item);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 p-2.5 rounded-lg hover:bg-slate-50 text-left transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-700 transition-colors">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 truncate">{item.title}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.sub}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-400">
          <span>Navigate with arrows, Enter to select</span>
          <div className="flex items-center gap-2">
            <kbd className="rounded bg-white px-1.5 py-0.5 border border-slate-200 text-slate-600 font-mono text-[10px]">
              ESC
            </kbd>
            <span>to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
