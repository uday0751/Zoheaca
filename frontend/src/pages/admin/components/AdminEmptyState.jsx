import React from 'react';
import { Inbox, RotateCcw } from 'lucide-react';

export default function AdminEmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'There are no active entries or requests matching your current filter criteria.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-slate-200 text-slate-400 shadow-xs">
        <Icon className="h-6 w-6" />
      </div>
      <h4 className="mt-3.5 text-sm font-bold text-slate-800 tracking-tight">{title}</h4>
      <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>
      {actionLabel && (
        <button
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900 transition-all"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
