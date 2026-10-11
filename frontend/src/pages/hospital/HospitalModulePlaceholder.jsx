import React from 'react';
import { useNavigate } from 'react-router-dom';
import HospitalLayout from './HospitalLayout';
import { ArrowLeft, Construction, Clock, Sparkles } from 'lucide-react';

export default function HospitalModulePlaceholder({ title, description, category = 'Operations', icon: Icon }) {
  const navigate = useNavigate();

  return (
    <HospitalLayout activeTitle={title}>
      <div className="max-w-4xl mx-auto py-8">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            {Icon ? <Icon className="h-7 w-7" /> : <Construction className="h-7 w-7" />}
          </div>

          <div className="space-y-1">
            <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              {category} Module
            </span>
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {description || 'This module is scheduled for phased clinical deployment.'}
            </p>
          </div>

          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 max-w-lg mx-auto text-xs text-slate-600 flex items-center justify-center gap-2">
            <Clock className="h-4 w-4 text-slate-400" />
            <span>Operational workflows and EHR backend integration in progress.</span>
          </div>

          <div className="pt-3">
            <button
              onClick={() => navigate('/hospital')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors shadow-xs"
            >
              <ArrowLeft className="h-4 w-4" /> Return to Hospital Dashboard
            </button>
          </div>
        </div>
      </div>
    </HospitalLayout>
  );
}
