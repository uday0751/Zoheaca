import React from 'react';
import {
  Users,
  Stethoscope,
  Building2,
  Calendar,
  BadgeCheck,
  TrendingUp,
  AlertCircle,
  Clock,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';

// Subtle Mini SVG Sparkline Component
function MiniSparkline({ data = [], tone = 'emerald' }) {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min === 0 ? 1 : max - min;
  const width = 64;
  const height = 22;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const strokeColor =
    tone === 'amber'
      ? '#D97706'
      : tone === 'blue'
      ? '#2563EB'
      : tone === 'teal'
      ? '#0D9488'
      : '#0FA87A';

  return (
    <svg
      width={width}
      height={height}
      className="overflow-visible opacity-80 group-hover:opacity-100 transition-opacity shrink-0"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export default function AdminKpiCards({ kpiData, onCardClick }) {
  if (!kpiData) return null;

  const cards = [
    {
      id: 'patients',
      label: 'Total Patients',
      value: kpiData.totalPatients?.value || '0',
      change: kpiData.totalPatients?.change || '+0',
      period: kpiData.totalPatients?.period || 'vs yesterday',
      statusText: kpiData.totalPatients?.statusText || 'Active registry',
      trend: kpiData.totalPatients?.trend || 'up',
      sparkline: kpiData.totalPatients?.sparkline || [30, 35, 40, 45, 48, 52],
      tone: 'emerald',
      icon: Users,
      route: '/admin/users',
      gradient: 'from-emerald-500/5 to-teal-500/5',
      ariaLabel: `Total Patients: ${kpiData.totalPatients?.value}, up ${kpiData.totalPatients?.change}`,
    },
    {
      id: 'doctors',
      label: 'Active Doctors',
      value: kpiData.activeDoctors?.value || '0',
      change: kpiData.activeDoctors?.change || '+0',
      period: kpiData.activeDoctors?.period || 'today',
      statusText: kpiData.activeDoctors?.statusText || '98.4% verified',
      trend: kpiData.activeDoctors?.trend || 'up',
      sparkline: kpiData.activeDoctors?.sparkline || [10, 12, 14, 15, 16, 18],
      tone: 'teal',
      icon: Stethoscope,
      route: '/admin/doctors',
      gradient: 'from-teal-500/5 to-cyan-500/5',
      ariaLabel: `Active Doctors: ${kpiData.activeDoctors?.value}, ${kpiData.activeDoctors?.change}`,
    },
    {
      id: 'hospitals',
      label: 'Active Facilities',
      value: kpiData.activeHospitals?.value || '0',
      change: kpiData.activeHospitals?.change || '+0',
      period: kpiData.activeHospitals?.period || 'today',
      statusText: kpiData.activeHospitals?.statusText || 'Network facilities',
      trend: kpiData.activeHospitals?.trend || 'up',
      sparkline: kpiData.activeHospitals?.sparkline || [6, 7, 8, 9, 11, 12],
      tone: 'blue',
      icon: Building2,
      route: '/admin/hospitals',
      gradient: 'from-blue-500/5 to-indigo-500/5',
      ariaLabel: `Active Facilities: ${kpiData.activeHospitals?.value}, ${kpiData.activeHospitals?.change}`,
    },
    {
      id: 'appointments',
      label: "Today's Appointments",
      value: kpiData.todayAppointments?.value || '0',
      change: kpiData.todayAppointments?.change || '+0',
      period: kpiData.todayAppointments?.period || 'today',
      statusText: kpiData.todayAppointments?.statusText || 'Fulfillment on-track',
      trend: kpiData.todayAppointments?.trend || 'up',
      sparkline: kpiData.todayAppointments?.sparkline || [50, 65, 80, 75, 95, 110],
      tone: 'emerald',
      icon: Calendar,
      route: '/admin/appointments',
      gradient: 'from-emerald-500/5 to-teal-500/5',
      ariaLabel: `Today's Appointments: ${kpiData.todayAppointments?.value}, ${kpiData.todayAppointments?.change}`,
    },
    {
      id: 'verifications',
      label: 'Pending Verifications',
      value: kpiData.pendingVerifications?.value || '0',
      change: kpiData.pendingVerifications?.change || 'Urgent',
      period: kpiData.pendingVerifications?.period || 'action needed',
      statusText: kpiData.pendingVerifications?.statusText || 'Target: < 4 hrs',
      trend: 'urgent',
      sparkline: kpiData.pendingVerifications?.sparkline || [18, 16, 15, 17, 14, 14],
      tone: 'amber',
      icon: BadgeCheck,
      route: '/admin/verifications',
      gradient: 'from-amber-500/5 to-orange-500/5',
      ariaLabel: `Pending Verifications: ${kpiData.pendingVerifications?.value}, ${kpiData.pendingVerifications?.change}`,
    },
  ];

  const getToneClasses = (tone) => {
    switch (tone) {
      case 'amber':
        return {
          iconBg: 'bg-amber-50 text-amber-600 border border-amber-200/80 shadow-xs shadow-amber-500/10',
          badgeBg: 'bg-amber-50 text-amber-800 border border-amber-200',
          ring: 'hover:border-amber-300 hover:shadow-amber-500/5',
          trendColor: 'text-amber-700',
        };
      case 'blue':
        return {
          iconBg: 'bg-blue-50 text-blue-600 border border-blue-200/80 shadow-xs shadow-blue-500/10',
          badgeBg: 'bg-blue-50 text-blue-800 border border-blue-200',
          ring: 'hover:border-blue-300 hover:shadow-blue-500/5',
          trendColor: 'text-blue-700',
        };
      case 'teal':
        return {
          iconBg: 'bg-teal-50 text-teal-600 border border-teal-200/80 shadow-xs shadow-teal-500/10',
          badgeBg: 'bg-teal-50 text-teal-800 border border-teal-200',
          ring: 'hover:border-teal-300 hover:shadow-teal-500/5',
          trendColor: 'text-teal-700',
        };
      default:
        return {
          iconBg: 'bg-emerald-50 text-[#0FA87A] border border-emerald-200/80 shadow-xs shadow-emerald-500/10',
          badgeBg: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
          ring: 'hover:border-emerald-300 hover:shadow-emerald-500/5',
          trendColor: 'text-emerald-700',
        };
    }
  };

  return (
    <section aria-label="Platform Executive KPI Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5 sm:gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const styles = getToneClasses(card.tone);

        return (
          <div
            key={card.id}
            role="button"
            tabIndex={0}
            aria-label={card.ariaLabel}
            onClick={() => onCardClick && onCardClick(card.route)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onCardClick && onCardClick(card.route);
              }
            }}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br ${card.gradient} bg-white p-3.5 sm:p-4 shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0FA87A]/30 ${styles.ring}`}
          >
            {/* Top row: Label & Icon */}
            <div>
              <div className="flex items-center justify-between gap-1.5 mb-2">
                <span className="text-xs font-bold text-slate-500 tracking-tight truncate">
                  {card.label}
                </span>
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${styles.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              {/* Big Metric Value & Sparkline */}
              <div className="flex items-baseline justify-between gap-1.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {card.value}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-[#0FA87A] transition-all" />
                </div>

                {/* Subtle Mini Sparkline */}
                <MiniSparkline data={card.sparkline} tone={card.tone} />
              </div>
            </div>

            {/* Bottom Row: Trend Context & Status Pill */}
            <div className="mt-2.5 pt-2.5 border-t border-slate-100/90 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className={`flex items-center gap-1 font-extrabold ${styles.trendColor}`}>
                  <TrendingUp className="h-3 w-3" />
                  {card.change}
                </span>
                <span className="text-slate-400 font-medium">{card.period}</span>
              </div>

              <div className={`inline-flex items-center justify-center rounded-lg px-2 py-0.5 text-[10px] font-bold tracking-tight ${styles.badgeBg}`}>
                <span className="truncate">{card.statusText}</span>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
