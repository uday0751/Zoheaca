import React from 'react';
import { Loader2 } from 'lucide-react';

export default function AdminLoadingState({ message = 'Loading platform metrics...' }) {
  return (
    <div className="flex min-h-[300px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706]">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      <h3 className="mt-4 text-sm font-bold text-slate-800 tracking-tight">{message}</h3>
      <p className="mt-1 text-xs text-slate-500 max-w-sm">
        Syncing real-time records across Zoheaca platform nodes...
      </p>
    </div>
  );
}
