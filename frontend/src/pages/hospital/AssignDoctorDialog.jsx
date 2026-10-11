import React, { useEffect, useState } from 'react';
import { searchHospitalDoctors } from '../../api/hospital';
import { X, Search, ChevronLeft, ChevronRight, Stethoscope, Check } from 'lucide-react';

const PAGE_SIZE = 8;

function initials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || '?'
  );
}

export default function AssignDoctorDialog({ appointment, onClose, onAssign, assigning }) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(true);
  const [page, setPage] = useState(1);
  const [doctors, setDoctors] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, activeOnly]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    searchHospitalDoctors({
      search: debouncedSearch || undefined,
      status: activeOnly ? 'active' : undefined,
      page,
      limit: PAGE_SIZE,
    })
      .then((res) => {
        if (cancelled) return;
        // A genuinely empty roster (no matching doctors) is a real,
        // honest result — not an error, and never a reason to substitute
        // fabricated doctor names.
        setDoctors(res.doctors || []);
        setTotalPages(res.totalPages || 1);
        setTotal(res.total || 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setDoctors([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, activeOnly, page]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="flex w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[85vh] animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-900">Assign Clinician</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              For {appointment?.patient?.name} · {total} clinician{total === 1 ? '' : 's'} available
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={assigning}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-3.5 bg-slate-50/30">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by doctor name, specialty, room…"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-500 shadow-2xs"
              type="text"
            />
          </div>
          <label className="flex w-fit items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => setActiveOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Show on-duty / available doctors only</span>
          </label>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading clinicians…</div>
          ) : error ? (
            <div className="py-8 text-center text-xs text-rose-600">{error}</div>
          ) : doctors.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">No doctors match this filter.</div>
          ) : (
            doctors.map((d) => (
              <button
                key={d._id}
                disabled={assigning}
                onClick={() => onAssign(d.user._id)}
                className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-slate-50 border border-transparent hover:border-slate-200 group"
              >
                {d.user?.avatar ? (
                  <img
                    src={d.user.avatar}
                    alt={d.user.name}
                    className="h-10 w-10 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200">
                    {initials(d.user?.name)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-600">
                    {d.user?.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {d.specialty} · {d.clinicName}
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                      d.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {d.status === 'active' ? 'On Duty' : 'Away'}
                  </span>
                  <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-2xs group-hover:bg-emerald-700">
                    Assign
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3 bg-slate-50/50">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
