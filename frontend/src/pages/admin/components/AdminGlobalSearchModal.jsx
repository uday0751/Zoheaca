import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, User, Building2, Calendar, ArrowRight, Sparkles } from 'lucide-react';
import { adminSearch } from '../../../api/adminPg';

// Real cross-entity search against Postgres (users, organizations,
// appointments) — replaces a static local ADMIN_SEARCH_INDEX array.
// There's no per-record detail route in this app today (AdminUsers/
// AdminHospitals/AdminAppointments open a drawer within their own list
// rather than a dedicated /admin/users/:id route), so a result honestly
// navigates to the right list page rather than faking a deep link.
export default function AdminGlobalSearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ users: [], organizations: [], appointments: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const debounceRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setResults({ users: [], organizations: [], appointments: [] });
      setError('');
      return;
    }
    debounceRef.current = setTimeout(() => {
      setLoading(true);
      setError('');
      adminSearch(q)
        .then((data) => setResults(data))
        .catch((err) => setError(err.response?.data?.message || 'Search failed.'))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(debounceRef.current);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const q = query.trim();
  const totalResults = results.users.length + results.organizations.length + results.appointments.length;

  const handleSelect = (route) => {
    onClose();
    navigate(route);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search patients, doctors, staff, facilities, appointments..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-50">
          <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>{q.length < 2 ? 'Type at least 2 characters' : loading ? 'Searching…' : 'Matching Records'}</span>
            <span className="text-[10px] font-medium text-slate-400">Press ESC to exit</span>
          </div>

          {error ? (
            <div className="py-8 text-center text-xs text-rose-600">{error}</div>
          ) : q.length < 2 ? (
            <div className="py-8 text-center text-xs text-slate-400">Search real users, organizations, and appointments.</div>
          ) : loading ? (
            <div className="py-8 text-center text-xs text-slate-400">Searching…</div>
          ) : totalResults === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">No matching records found for &quot;{q}&quot;</div>
          ) : (
            <>
              {results.users.map((u) => (
                <button
                  key={`user-${u.id}`}
                  onClick={() => handleSelect(u.role === 'doctor' ? '/admin/doctors' : u.role === 'hospital' || u.role === 'staff' ? '/admin/hospitals' : '/admin/users')}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-amber-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-white group-hover:shadow-xs transition-colors">
                      <User className="h-4 w-4 text-[#D97706]" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 group-hover:text-slate-900">{u.name}</p>
                      <p className="truncate text-[11px] text-slate-400 group-hover:text-amber-700">{u.email} • {u.role}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#D97706]" />
                </button>
              ))}
              {results.organizations.map((o) => (
                <button
                  key={`org-${o.id}`}
                  onClick={() => handleSelect('/admin/hospitals')}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-amber-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-white group-hover:shadow-xs transition-colors">
                      <Building2 className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 group-hover:text-slate-900">{o.name}</p>
                      <p className="truncate text-[11px] text-slate-400 group-hover:text-amber-700">{o.type}{o.city ? ` • ${o.city}` : ''}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#D97706]" />
                </button>
              ))}
              {results.appointments.map((a) => (
                <button
                  key={`appt-${a.id}`}
                  onClick={() => handleSelect('/admin/appointments')}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-amber-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-white group-hover:shadow-xs transition-colors">
                      <Calendar className="h-4 w-4 text-slate-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 group-hover:text-slate-900">
                        {a.patient?.name || 'Patient'} → {a.doctor?.name || 'Unassigned'}
                      </p>
                      <p className="truncate text-[11px] text-slate-400 group-hover:text-amber-700">{a.date} • {a.status}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#D97706]" />
                </button>
              ))}
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500">↵</kbd>
            <span>to select</span>
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500">ESC</kbd>
            <span>to close</span>
          </div>
          <span className="flex items-center gap-1 text-amber-700 font-medium">
            <Sparkles className="h-3 w-3 text-[#D97706]" /> Zoheaca Central Index
          </span>
        </div>
      </div>
    </div>
  );
}
