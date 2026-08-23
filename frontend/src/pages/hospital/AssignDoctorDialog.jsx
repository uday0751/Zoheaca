import { useEffect, useState } from 'react';
import { searchHospitalDoctors } from '../../api/hospital';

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
        setDoctors(res.doctors);
        setTotalPages(res.totalPages);
        setTotal(res.total);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Failed to load doctors');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, activeOnly, page]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !assigning) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [assigning, onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !assigning && onClose()}
      role="presentation"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-border bg-surface-container-low shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h3 className="text-h3 text-on-surface">Assign a Doctor</h3>
            <p className="text-caption-label text-on-surface-variant">
              For {appointment?.patient?.name} · {total} doctor{total === 1 ? '' : 's'} found
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={assigning}
            aria-label="Close assign doctor dialog"
            className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-highest"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 border-b border-border px-5 py-4">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">
              search
            </span>
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, specialty, or clinic…"
              className="w-full rounded-full border border-border bg-surface-container py-2 pl-10 pr-4 text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
              type="text"
            />
          </div>
          <label className="flex w-fit items-center gap-2 text-body-sm text-on-surface-variant">
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => setActiveOnly(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            Active doctors only
          </label>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {error ? (
            <div className="m-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-body-sm text-destructive">
              {error}
            </div>
          ) : loading ? (
            <p className="px-2 py-6 text-center text-body-sm text-on-surface-variant">Loading doctors…</p>
          ) : doctors.length === 0 ? (
            <p className="px-2 py-6 text-center text-body-sm text-on-surface-variant">No doctors match this search.</p>
          ) : (
            <div className="space-y-1.5">
              {doctors.map((d) => (
                <button
                  key={d._id}
                  disabled={assigning}
                  onClick={() => onAssign(d.user._id)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-container-highest disabled:opacity-50"
                >
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-body-sm font-semibold text-primary">
                    {initials(d.user?.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body-sm font-semibold text-on-surface">{d.user?.name}</p>
                    <p className="truncate text-caption-label text-on-surface-variant">
                      {d.specialty} · {d.experienceYears} yrs · {d.clinicName}
                    </p>
                  </div>
                  {assigning ? (
                    <span className="text-caption-label text-primary">Assigning…</span>
                  ) : <span
                    className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      d.status === 'active'
                        ? 'bg-primary/15 text-primary'
                        : d.status === 'away'
                        ? 'bg-warning/15 text-warning'
                        : 'bg-surface-container-highest text-on-surface-variant'
                    }`}
                  >
                    {d.status}
                  </span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-3">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-body-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-highest disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            Prev
          </button>
          <span className="text-caption-label text-on-surface-variant">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
            className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-body-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-container-highest disabled:opacity-40"
          >
            Next
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
}
