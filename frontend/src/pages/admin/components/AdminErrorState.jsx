import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function AdminErrorState({
  title = 'Failed to load platform data',
  message = 'An unexpected error occurred while communicating with the Zoheaca API cluster.',
  onRetry,
}) {
  return (
    <div className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/40 p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-rose-200 text-rose-600 shadow-xs">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h4 className="mt-3.5 text-sm font-bold text-slate-800 tracking-tight">{title}</h4>
      <p className="mt-1 max-w-sm text-xs text-rose-700/80">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700 transition-all"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Request
        </button>
      )}
    </div>
  );
}
