import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import PatientLayout from './PatientLayout';
import ComingSoon from '../../components/ComingSoon';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function PatientComingSoon({ title, description, icon }) {
  const location = useLocation();
  const isPortal = location.pathname.startsWith('/patient/settings') || location.pathname.startsWith('/patient/dashboard');

  if (isPortal) {
    return (
      <PatientLayout>
        <ComingSoon title={title} description={description} icon={icon} />
      </PatientLayout>
    );
  }

  const activePage = location.pathname.replace(/^\//, '') || 'more';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-slate-800 selection:bg-emerald-100 selection:text-emerald-900">
      <PatientNavbar activePage={activePage} theme="green" />

      <main className="flex-1 flex items-center justify-center py-20 px-4">
        <div className="max-w-lg w-full bg-white rounded-3xl p-8 sm:p-10 border border-emerald-100 shadow-xl shadow-emerald-900/5 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full blur-2xl pointer-events-none -mr-10 -mt-10" />

          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#0FA87A] border border-emerald-100/60 flex items-center justify-center mx-auto mb-6 shadow-sm">
            <span className="material-symbols-outlined text-[34px]">{icon || 'hourglass_top'}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#0FA87A] text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Under Development</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">{title || 'Coming Soon'}</h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-8 max-w-sm mx-auto">
            {description || "We are crafting this healthcare experience. Check back soon for exciting updates!"}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/find-doctors"
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-semibold text-sm transition shadow-md shadow-emerald-600/20"
            >
              Find Doctors
            </Link>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back Home</span>
            </Link>
          </div>
        </div>
      </main>

      {/* Deep Slate Footer */}
      <footer className="w-full bg-slate-900 text-white pt-12 pb-8 border-t border-slate-800 text-left mt-auto">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-8 border-b border-slate-800">
            <ZoheacaLogo to="/" size="sm" textColor="text-white" />
            <p className="text-xs text-slate-400">
              India's trusted unified healthcare platform.
            </p>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
            <span>© {new Date().getFullYear()} Zoheaca Healthcare Technologies Pvt. Ltd. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <Link to="/find-doctors" className="hover:text-white transition">Find Doctors</Link>
              <Link to="/hospitals" className="hover:text-white transition">Hospitals</Link>
              <Link to="/contact" className="hover:text-white transition">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
