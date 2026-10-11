import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  MessageSquare,
  CreditCard,
  Video,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Clock,
  Radio,
} from 'lucide-react';
import { getPlatformHealth } from '../../../api/adminPg';

export default function AdminPlatformHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getPlatformHealth()
      .then((data) => { if (!cancelled) setHealth(data); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Unable to load platform health.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xs text-center text-xs text-slate-500">
        Loading platform health…
      </div>
    );
  }
  if (error || !health) {
    return (
      <div className="rounded-2xl border border-rose-200/90 bg-rose-50 p-8 shadow-xs text-center text-xs text-rose-700">
        {error || 'Unable to load platform health.'}
      </div>
    );
  }

  const { messaging, payments } = health;

  const healthItems = [
    {
      id: 'messaging',
      title: 'WhatsApp Messaging',
      icon: MessageSquare,
      metricLabel: 'Delivery Rate',
      metricValue: messaging.deliveryRatePct === null ? '—' : `${messaging.deliveryRatePct}%`,
      badge: messaging.configured ? 'Configured' : 'Not Configured',
      badgeTone: messaging.configured ? 'emerald' : 'amber',
      detailPrimary: `${messaging.delivered} delivered, ${messaging.failed} failed of ${messaging.totalMessages}`,
      detailSecondary: `Provider: ${messaging.provider}`,
      route: '/admin/settings',
      actionText: 'View Messaging Gateway',
      accentColor: 'text-[#0FA87A]',
      iconBg: 'bg-emerald-50 text-[#0FA87A] border-emerald-100',
    },
    {
      id: 'payments',
      title: 'Payment Gateway',
      icon: CreditCard,
      metricLabel: 'Capture Success',
      metricValue: payments.successRatePct === null ? '—' : `${payments.successRatePct}%`,
      badge: payments.configured ? 'Configured' : 'Not Configured',
      badgeTone: payments.configured ? 'emerald' : 'amber',
      detailPrimary: `${payments.paid} paid, ${payments.failed} failed of ${payments.totalPayments}`,
      detailSecondary: `Provider: ${payments.provider}`,
      route: '/admin/payments',
      actionText: 'View Payment Ledgers',
      accentColor: 'text-teal-600',
      iconBg: 'bg-teal-50 text-teal-600 border-teal-100',
    },
    {
      id: 'teleconsult',
      title: 'Video Teleconsultation',
      icon: Video,
      notAvailable: true,
      route: '/admin/settings',
      actionText: 'Inspect Gateways',
      accentColor: 'text-blue-600',
      iconBg: 'bg-blue-50 text-blue-600 border-blue-100',
    },
    {
      id: 'compliance',
      title: 'Regulatory Compliance Sync',
      icon: ShieldCheck,
      notAvailable: true,
      route: '/admin/security',
      actionText: 'Review Security Audit',
      accentColor: 'text-indigo-600',
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Platform Infrastructure &amp; Gateway Health
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-600 border border-slate-200">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-slate-400" />
                </span>
                Real integration status
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Real messaging &amp; payment gateway configuration and delivery counts — video and compliance sync have no integration yet
            </p>
          </div>
        </div>

        <Link
          to="/admin/settings"
          className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
        >
          <span>Integrations Directory</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Grid of 4 Health Cards */}
      <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {healthItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 hover:bg-white hover:border-amber-200 hover:shadow-sm transition-all group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${item.iconBg}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  {item.notAvailable ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 border border-slate-200">
                      Not Available
                    </span>
                  ) : (
                    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold border ${
                      item.badgeTone === 'emerald'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                        : 'bg-amber-50 text-amber-800 border-amber-200/80'
                    }`}>
                      <CheckCircle2 className={`h-2.5 w-2.5 ${item.badgeTone === 'emerald' ? 'text-[#0FA87A]' : 'text-amber-500'}`} />
                      {item.badge}
                    </span>
                  )}
                </div>

                <h4 className="text-xs font-bold text-slate-900 group-hover:text-[#D97706] transition-colors line-clamp-1">
                  {item.title}
                </h4>

                {item.notAvailable ? (
                  <p className="mt-2 text-[11px] text-slate-400 leading-snug">
                    No integration exists for this yet — would require a real video/WebRTC or compliance-sync service to report on.
                  </p>
                ) : (
                  <>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.metricLabel}
                      </span>
                      <span className="text-lg font-black text-slate-900 tracking-tight">
                        {item.metricValue}
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] font-medium text-slate-600 leading-snug">
                      {item.detailPrimary}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400 truncate">
                      {item.detailSecondary}
                    </p>
                  </>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/60">
                <Link
                  to={item.route}
                  className="inline-flex items-center justify-between w-full text-[11px] font-bold text-slate-700 group-hover:text-[#D97706] transition-colors"
                >
                  <span>{item.actionText}</span>
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
