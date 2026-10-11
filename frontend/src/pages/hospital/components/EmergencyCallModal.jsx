import React from 'react';
import { X, PhoneCall, ShieldAlert, CheckCircle2, Clock, Smartphone } from 'lucide-react';

export default function EmergencyCallModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
              <PhoneCall className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-950">24x7 Emergency Escalation Hotline</h3>
              <p className="text-[11px] text-rose-700">Immediate Enterprise Priority SLA</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-rose-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs text-slate-800 bg-white">
          <div className="text-center p-4 bg-rose-50/50 rounded-2xl border border-rose-200 space-y-1">
            <span className="text-rose-600 text-[10px] font-bold uppercase tracking-wider">Enterprise Priority Dial</span>
            <p className="text-2xl font-black font-mono text-rose-950">+91 11 4000 8900</p>
            <p className="text-[11px] text-rose-700">Dedicated SLA: Live Engineer Response in &lt; 2 Minutes</p>
          </div>

          <p className="text-slate-600">
            For non-critical issues, open a support ticket instead — it routes to the right team and keeps a record
            you can track.
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
          <span className="text-[10.5px] text-slate-500">24x7x365 Continuous On-Call</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
