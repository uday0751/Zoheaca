import React from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import {
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  Calendar,
  Layers,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';

export default function AdminPlaceholder({
  title = 'Module in Roadmap',
  category = 'Platform Section',
  description = 'This administrative module is slated for deployment in Phase 2 with full granular controls and live analytics.',
  icon: Icon = Layers,
  features = [
    'Granular multi-role permissions & access control',
    'Real-time automated sync with Zoheaca core engines',
    'Deep audit logs & event telemetry',
    'Custom export pipelines (CSV, PDF, JSON)',
  ],
}) {
  return (
    <AdminLayout activeTitle={title}>
      <div className="max-w-4xl mx-auto py-8">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
          <Link to="/admin" className="hover:text-slate-700 transition-colors">Admin Dashboard</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-500">{category}</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-slate-900">{title}</span>
        </div>

        {/* Content Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 shadow-xs relative overflow-hidden">
          
          {/* Subtle decorative background gradient */}
          <div className="absolute top-0 right-0 -mt-8 -mr-8 h-64 w-64 rounded-full bg-amber-50/50 blur-3xl pointer-events-none" />

          <div className="relative">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-xs">
                <Icon className="h-7 w-7" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-0.5 text-xs font-bold text-amber-800 border border-amber-200 mb-1">
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  Phase 2 Roadmap Feature
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {title}
                </h1>
              </div>
            </div>

            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed mt-2">
              {description}
            </p>

            <div className="mt-8 pt-8 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                Planned Functionality &amp; Capabilities
              </h3>

              <div className="grid sm:grid-cols-2 gap-3.5">
                {features.map((feat, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-800">{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3 pt-6 border-t border-slate-100">
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-amber-700 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to Admin Dashboard
              </Link>
            </div>
          </div>

        </div>

      </div>
    </AdminLayout>
  );
}
