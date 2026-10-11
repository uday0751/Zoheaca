import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import ZoheacaLogo from '../brand/ZoheacaLogo';

const THEMES = {
  patient: {
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    checkColor: 'text-blue-600',
    gradientBg: 'from-blue-50/70 via-slate-50/40 to-white',
    accentColor: '#2563EB',
    cardBorder: 'border-blue-100',
  },
  doctor: {
    badgeBg: 'bg-emerald-50 text-[#0FA87A] border-emerald-200',
    checkColor: 'text-[#0FA87A]',
    gradientBg: 'from-emerald-50/70 via-slate-50/40 to-white',
    accentColor: '#0FA87A',
    cardBorder: 'border-emerald-100',
  },
  hospital: {
    badgeBg: 'bg-emerald-50 text-[#0FA87A] border-emerald-200',
    checkColor: 'text-[#0FA87A]',
    gradientBg: 'from-emerald-50/70 via-slate-50/40 to-white',
    accentColor: '#0FA87A',
    cardBorder: 'border-emerald-100',
  },
  admin: {
    badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
    checkColor: 'text-amber-600',
    gradientBg: 'from-amber-50/70 via-slate-50/40 to-white',
    accentColor: '#D97706',
    cardBorder: 'border-amber-100',
  },
  neutral: {
    badgeBg: 'bg-emerald-50 text-[#0FA87A] border-emerald-200',
    checkColor: 'text-[#0FA87A]',
    gradientBg: 'from-slate-50 via-white to-slate-50/50',
    accentColor: '#0FA87A',
    cardBorder: 'border-slate-100',
  },
};

export default function AuthPortalLayout({
  portal = 'patient',
  badgeText,
  title,
  subtitle,
  benefits = [],
  heroImage,
  children,
}) {
  const theme = THEMES[portal] || THEMES.patient;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col selection:bg-emerald-100 selection:text-emerald-900">
      {/* Top Header Bar */}
      <header className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <ZoheacaLogo to="/" size="md" />

          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/70 px-3.5 py-1.5 rounded-full transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Role Value Proposition & Illustration */}
          <div className={`lg:col-span-5 flex flex-col justify-between rounded-3xl p-6 sm:p-8 bg-gradient-to-b ${theme.gradientBg} border border-slate-200/70 shadow-xs`}>
            <div>
              {badgeText && (
                <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border mb-4 ${theme.badgeBg}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {badgeText}
                </div>
              )}

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight mb-3">
                {title}
              </h1>

              {subtitle && (
                <p className="text-sm sm:text-base text-slate-600 mb-6 leading-relaxed">
                  {subtitle}
                </p>
              )}

              {benefits && benefits.length > 0 && (
                <ul className="space-y-3 mb-8">
                  {benefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${theme.checkColor}`} />
                      <span className="text-xs sm:text-sm font-medium text-slate-700 leading-snug">
                        {benefit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Bottom Hero Image / Visual Badge */}
            {heroImage && (
              <div className="mt-4 pt-4 border-t border-slate-200/60 flex justify-center items-center overflow-hidden">
                {typeof heroImage === 'string' ? (
                  <img
                    src={heroImage}
                    alt={title}
                    className="w-full max-h-64 object-contain rounded-2xl drop-shadow-md"
                  />
                ) : (
                  heroImage
                )}
              </div>
            )}
          </div>

          {/* Right Column: Form Card */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-10 shadow-xl shadow-slate-200/60 border border-slate-200/80">
              {children}
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="w-full py-6 text-center text-xs text-slate-400 border-t border-slate-200/60">
        &copy; {new Date().getFullYear()} Zoheaca Healthcare. All rights reserved. &bull; Trusted by verified medical practitioners.
      </footer>
    </div>
  );
}
