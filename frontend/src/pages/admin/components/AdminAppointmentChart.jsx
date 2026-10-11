import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CheckCheck,
  XCircle,
  TrendingUp,
  BarChart2,
  Info,
  Layers,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { getAppointmentChart } from '../../../api/adminPg';

export default function AdminAppointmentChart({ selectedRange = 'today' }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [dataset, setDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    getAppointmentChart(selectedRange)
      .then((data) => { if (!cancelled) setDataset(data); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Unable to load appointment volume.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [selectedRange]);

  const total = dataset?.total || 0;
  const confirmedPct = total > 0 ? Math.round(((dataset.confirmed || 0) / total) * 100) : 0;
  const completedPct = total > 0 ? Math.round(((dataset.completed || 0) / total) * 100) : 0;
  const pendingPct = total > 0 ? Math.round(((dataset.pending || 0) / total) * 100) : 0;
  const cancelledPct = total > 0 ? Math.round(((dataset.cancelled || 0) / total) * 100) : 0;

  const chartItems = dataset?.buckets || [];
  const maxBarValue = Math.max(
    ...chartItems.map((item) => (item.confirmed || 0) + (item.completed || 0) + (item.pending || 0) + (item.cancelled || 0)),
    1
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xs text-center text-xs text-slate-500">
        Loading appointment volume…
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200/90 bg-rose-50 p-8 shadow-xs text-center text-xs text-rose-700">
        {error}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
      
      {/* Header & Status Legend */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
                <BarChart2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                  Appointment Volume &amp; Fulfillment
                </h3>
                <p className="text-[11px] text-slate-500">
                  Total <span className="font-bold text-slate-800">{total.toLocaleString()}</span> consultations logged in this window
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Legend / Filter */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/70 shadow-inner">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all ${
                activeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({total})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('confirmed')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all ${
                activeFilter === 'confirmed'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-emerald-700 hover:text-emerald-900'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#0FA87A]" />
              Confirmed ({confirmedPct}%)
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('completed')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all ${
                activeFilter === 'completed'
                  ? 'bg-white text-blue-800 shadow-xs'
                  : 'text-blue-700 hover:text-blue-900'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              Completed ({completedPct}%)
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('pending')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all ${
                activeFilter === 'pending'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-amber-700 hover:text-amber-900'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Pending ({pendingPct}%)
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('cancelled')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all ${
                activeFilter === 'cancelled'
                  ? 'bg-white text-rose-800 shadow-xs'
                  : 'text-rose-700 hover:text-rose-900'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              Cancelled ({cancelledPct}%)
            </button>
          </div>
        </div>

        {/* Proportional Distribution Bar */}
        <div className="mt-3">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 shadow-inner">
            <div
              style={{ width: `${confirmedPct}%` }}
              className="bg-gradient-to-r from-[#0FA87A] to-[#20D39B] rounded-l-full transition-all duration-500"
              title={`Confirmed: ${dataset.confirmed || 0} (${confirmedPct}%)`}
            />
            <div
              style={{ width: `${completedPct}%` }}
              className="bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
              title={`Completed: ${dataset.completed || 0} (${completedPct}%)`}
            />
            <div
              style={{ width: `${pendingPct}%` }}
              className="bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
              title={`Pending: ${dataset.pending || 0} (${pendingPct}%)`}
            />
            <div
              style={{ width: `${cancelledPct}%` }}
              className="bg-gradient-to-r from-rose-400 to-rose-500 rounded-r-full transition-all duration-500"
              title={`Cancelled: ${dataset.cancelled || 0} (${cancelledPct}%)`}
            />
          </div>
        </div>
      </div>

      {/* Visual Bar Graph */}
      {chartItems.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-xs font-medium">
          No appointment records available for this period.
        </div>
      ) : (
        <div className="mt-4 pt-1">
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5 sm:gap-3 items-end h-40 border-b border-slate-100 pb-2">
            {chartItems.map((item, idx) => {
              const itemTotal = (item.confirmed || 0) + (item.completed || 0) + (item.pending || 0) + (item.cancelled || 0);
              const heightPercent = Math.max(14, Math.round((itemTotal / maxBarValue) * 100));
              const label = item.time || item.day || item.week;
              const isHovered = hoveredIndex === idx;

              return (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer relative"
                >
                  {/* Floating Hover Tooltip */}
                  {isHovered && (
                    <div className="absolute bottom-full mb-2 z-30 rounded-xl bg-slate-900 px-3 py-2 text-white shadow-xl text-[10px] w-36 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                      <p className="font-extrabold text-slate-200 border-b border-slate-800 pb-1 mb-1">
                        {label} Overview
                      </p>
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-emerald-400">
                          <span>Confirmed:</span>
                          <span className="font-black">{item.confirmed || 0}</span>
                        </div>
                        <div className="flex justify-between text-blue-400">
                          <span>Completed:</span>
                          <span className="font-black">{item.completed || 0}</span>
                        </div>
                        <div className="flex justify-between text-amber-400">
                          <span>Pending:</span>
                          <span className="font-black">{item.pending || 0}</span>
                        </div>
                        <div className="flex justify-between text-rose-400">
                          <span>Cancelled:</span>
                          <span className="font-black">{item.cancelled || 0}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Multi-Segment Stacked Bar */}
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full max-w-[36px] rounded-t-lg overflow-hidden flex flex-col justify-end transition-all duration-300 ${
                      isHovered ? 'ring-2 ring-[#D97706]/50 scale-105' : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    {activeFilter === 'all' || activeFilter === 'cancelled' ? (
                      <div
                        style={{ height: `${itemTotal > 0 ? ((item.cancelled || 0) / itemTotal) * 100 : 0}%` }}
                        className="bg-rose-400 w-full"
                      />
                    ) : null}
                    {activeFilter === 'all' || activeFilter === 'pending' ? (
                      <div
                        style={{ height: `${itemTotal > 0 ? ((item.pending || 0) / itemTotal) * 100 : 0}%` }}
                        className="bg-amber-400 w-full"
                      />
                    ) : null}
                    {activeFilter === 'all' || activeFilter === 'completed' ? (
                      <div
                        style={{ height: `${itemTotal > 0 ? ((item.completed || 0) / itemTotal) * 100 : 0}%` }}
                        className="bg-blue-500 w-full"
                      />
                    ) : null}
                    {activeFilter === 'all' || activeFilter === 'confirmed' ? (
                      <div
                        style={{ height: `${itemTotal > 0 ? ((item.confirmed || 0) / itemTotal) * 100 : 0}%` }}
                        className="bg-[#0FA87A] w-full"
                      />
                    ) : null}
                  </div>

                  {/* Label */}
                  <span className="text-[10px] font-bold text-slate-500 group-hover:text-slate-900 transition-colors truncate">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Info */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-400 text-[10px] sm:text-[11px]">
          Fulfillment SLA Target: &gt;90% on-time completion
        </span>
        <span className="font-extrabold text-amber-700 flex items-center gap-1 text-[11px]">
          <TrendingUp className="h-3 w-3" />
          <span>{completedPct}% Completed This Window</span>
        </span>
      </div>

    </div>
  );
}
