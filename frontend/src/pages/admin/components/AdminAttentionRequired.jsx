import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  MessageSquare,
  Calendar,
  LifeBuoy,
  ShieldAlert,
  ArrowRight,
  Clock,
  ExternalLink,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { getAttentionRequired } from '../../../api/adminPg';

export default function AdminAttentionRequired() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getAttentionRequired()
      .then((data) => { if (!cancelled) setItems(data || []); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Unable to load attention items.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const getIcon = (category) => {
    switch (category) {
      case 'Verification':
        return <ShieldAlert className="h-4 w-4 text-amber-600" />;
      case 'Support & Escalations':
        return <LifeBuoy className="h-4 w-4 text-rose-600" />;
      case 'Security':
        return <AlertTriangle className="h-4 w-4 text-rose-600" />;
      case 'Content':
        return <MessageSquare className="h-4 w-4 text-amber-600" />;
      default:
        return <Calendar className="h-4 w-4 text-amber-600" />;
    }
  };

  const getCardTone = (severity) => {
    if (severity === 'danger') {
      return {
        border: 'border-rose-200/90 bg-gradient-to-r from-rose-50/40 via-white to-rose-50/10 hover:border-rose-300 hover:shadow-xs',
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        iconBg: 'bg-rose-50 border-rose-200/80 text-rose-600 shadow-2xs',
        countBg: 'bg-rose-100 text-rose-800',
      };
    }
    return {
      border: 'border-amber-200/90 bg-gradient-to-r from-amber-50/40 via-white to-amber-50/10 hover:border-amber-300 hover:shadow-xs',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      iconBg: 'bg-amber-50 border-amber-200/80 text-amber-600 shadow-2xs',
      countBg: 'bg-amber-100 text-amber-800',
    };
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xs text-center text-xs text-slate-500">
        Loading attention items…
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

      {/* Header */}
      <div>
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/80 shadow-2xs">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                  Attention Required
                </h3>
                <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 border border-rose-200 shadow-2xs">
                  {items.length} Action Item{items.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Service bottlenecks requiring immediate administrative intervention
              </p>
            </div>
          </div>
        </div>

        {/* Action Item Cards */}
        {items.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <p className="text-xs font-semibold text-emerald-800">Nothing needs attention right now.</p>
          </div>
        ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const tone = getCardTone(item.severity);

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-3 transition-all duration-200 ${tone.border}`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${tone.iconBg}`}>
                      {getIcon(item.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide border ${tone.badge}`}>
                          {item.category}
                        </span>
                        <span className={`inline-flex items-center rounded-md px-1.5 py-0.2 text-[9px] font-bold ${tone.countBg}`}>
                          {item.count} items
                        </span>
                      </div>

                      <h4 className="mt-1 text-xs font-extrabold text-slate-900 leading-snug">
                        {item.title}
                      </h4>
                      <p className="mt-0.5 text-[11px] text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Action Link */}
                <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                    {item.id}
                  </span>
                  <Link
                    to={item.targetRoute}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-800 hover:text-[#D97706] transition-colors group"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-400 text-[10px] sm:text-[11px] font-medium">
          Incidents auto-resolve upon engineer sign-off
        </span>
        <Link
          to="/admin/support"
          className="font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 text-xs"
        >
          <span>All Escalations</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

    </div>
  );
}
