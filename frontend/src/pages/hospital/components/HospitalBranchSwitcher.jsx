import React, { useEffect, useState } from 'react';
import { Building2, MapPin, Bed, ShieldCheck, ChevronDown, Check } from 'lucide-react';
import { listMyBranches } from '../../../api/organizations';

const SELECTED_BRANCH_KEY = 'zoheaca_hospital_selected_branch';

// A hospital account maps to exactly one root Organization row, which may
// now have real OrganizationBranch child locations under it. With zero or
// one real branch this shows the org identity exactly as before (nothing
// to switch between); with more than one, it becomes a genuine switcher —
// the selection is a per-viewer UI preference (localStorage), not a
// backend concept, since "which branch am I looking at" doesn't change
// what data the org itself owns.
export default function HospitalBranchSwitcher({ organization, loading }) {
  const [branches, setBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(() => {
    try {
      return localStorage.getItem(SELECTED_BRANCH_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    let cancelled = false;
    listMyBranches()
      .then((list) => { if (!cancelled) setBranches(list || []); })
      .catch(() => { if (!cancelled) setBranches([]); })
      .finally(() => { if (!cancelled) setBranchesLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const selectBranch = (id) => {
    setSelectedId(id);
    setOpen(false);
    try {
      if (id) localStorage.setItem(SELECTED_BRANCH_KEY, id);
      else localStorage.removeItem(SELECTED_BRANCH_KEY);
    } catch {
      /* private-browsing/blocked storage — selection just won't persist */
    }
  };

  if (loading || branchesLoading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-slate-200/90 bg-slate-50/80 px-2.5 py-2">
        <div className="h-7 w-7 flex-shrink-0 rounded-md bg-slate-200 animate-pulse" />
        <div className="min-w-0 flex-1">
          <div className="h-3 w-24 rounded bg-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!organization) return null;

  const activeBranches = branches.filter((b) => b.active);
  const selected = activeBranches.find((b) => b._id === selectedId);

  // Zero or one real branch — show the org identity, no switcher control.
  if (activeBranches.length < 2) {
    const display = activeBranches[0];
    return (
      <div
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-left"
        title={organization.name}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-emerald-600/10 text-emerald-700">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900 leading-snug">
              {display ? display.name : organization.name}
            </p>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 leading-none mt-0.5">
              <MapPin className="h-2.5 w-2.5 flex-shrink-0 text-slate-400" />
              <span className="truncate">{(display || organization).city || (display || organization).address}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2 text-[10px] text-slate-400">
          {(display?.bedCapacity ?? organization.bedCapacity) > 0 && (
            <span className="flex items-center gap-1">
              <Bed className="h-3 w-3" /> {display?.bedCapacity ?? organization.bedCapacity}
            </span>
          )}
          {organization.verified && (
            <span className="flex items-center gap-1 text-emerald-600 font-medium">
              <ShieldCheck className="h-3 w-3" /> Verified
            </span>
          )}
        </div>
      </div>
    );
  }

  // Two or more real branches — a genuine switcher.
  const current = selected || { name: organization.name, city: organization.address, _id: '' };
  return (
    <div className="relative w-full">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-slate-50/80 px-2.5 py-2 text-left hover:border-slate-300 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-emerald-600/10 text-emerald-700">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900 leading-snug">{current.name}</p>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 leading-none mt-0.5">
              <MapPin className="h-2.5 w-2.5 flex-shrink-0 text-slate-400" />
              <span className="truncate">{current.city || organization.address}</span>
            </div>
          </div>
        </div>
        <ChevronDown className={`h-3.5 w-3.5 flex-shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden">
          <button
            onClick={() => selectBranch('')}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-50"
          >
            <span className="font-semibold text-slate-800">{organization.name} (All branches)</span>
            {!selectedId && <Check className="h-3.5 w-3.5 text-emerald-600" />}
          </button>
          {activeBranches.map((b) => (
            <button
              key={b._id}
              onClick={() => selectBranch(b._id)}
              className="flex w-full items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 text-left text-xs hover:bg-slate-50"
            >
              <span className="min-w-0">
                <span className="block font-semibold text-slate-800 truncate">{b.name}</span>
                <span className="block text-[11px] text-slate-500 truncate">{b.city || b.address}</span>
              </span>
              {selectedId === b._id && <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
