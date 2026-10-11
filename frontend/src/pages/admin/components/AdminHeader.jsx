import React from 'react';
import {
  Calendar,
  BadgeCheck,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  Activity,
  Layers,
} from 'lucide-react';
import { ADMIN_DATE_RANGES } from '../data/adminMockData';

export default function AdminHeader({
  greetingName = 'Admin',
  selectedRange = 'today',
  onRangeChange,
  onReviewApprovals,
  pendingCount = 14,
  onRefresh,
  isRefreshing = false,
}) {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-100/90 bg-gradient-to-r from-white via-amber-50/20 to-teal-50/25 p-4 sm:p-5 shadow-xs">
      
      {/* Decorative ambient subtle glow */}
      <div className="absolute top-0 right-0 -mt-10 -mr-10 h-48 w-48 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 -mb-10 h-32 w-32 rounded-full bg-teal-400/10 blur-2xl pointer-events-none" />

      <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        
        {/* Left: Executive Greeting & Operational Status Summary */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200/80 shadow-2xs">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D97706] opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#D97706]" />
              </span>
              Live Platform Telemetry
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {getGreeting()}, <span className="bg-gradient-to-r from-slate-900 via-slate-800 to-amber-900 bg-clip-text text-transparent">{greetingName}</span>
          </h1>

          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed flex items-center gap-2 flex-wrap">
            <span>Healthcare network operating nominally.</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-slate-700">{pendingCount} credentialing reviews pending</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-amber-700">4 urgent attention items</span>
          </p>
        </div>

        {/* Right: Date-Range Filter & Quick Action */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          
          {/* Segmented Date Filter Pills */}
          <div className="flex items-center rounded-2xl bg-slate-100/90 p-1 border border-slate-200/80 shadow-inner">
            {ADMIN_DATE_RANGES.map((range) => {
              const isSelected = selectedRange === range.id;
              return (
                <button
                  key={range.id}
                  onClick={() => onRangeChange(range.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs scale-100'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-xs active:scale-95"
            title="Refresh live metrics"
            aria-label="Refresh live metrics"
          >
            <RotateCcw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-[#D97706]' : ''}`} />
          </button>

          {/* Primary Quick-Action Button: Review Approvals */}
          <button
            onClick={onReviewApprovals}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-amber-700/15 hover:bg-[#B45309] hover:shadow-lg hover:shadow-amber-700/20 active:scale-95 transition-all group"
          >
            <BadgeCheck className="h-4 w-4 text-amber-100 group-hover:rotate-6 transition-transform" />
            <span>Review approvals</span>
            <span className="flex h-5 px-1.5 min-w-[20px] items-center justify-center rounded-full bg-white/25 text-[11px] font-black text-white">
              {pendingCount}
            </span>
          </button>

        </div>

      </div>

    </div>
  );
}
