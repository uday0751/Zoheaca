import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Building2,
  Package,
  Sparkles,
  Users,
  Calendar,
  CreditCard,
  FileText,
  HelpCircle,
  PhoneCall,
  HeartPulse,
  Info,
  Briefcase,
  BookOpen,
  Handshake,
  ArrowRight
} from 'lucide-react';

export default function MoreDropdown({ isDarkNav = false, isActive = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleItemClick = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  return (
    <div className="relative inline-flex items-center" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative flex items-center gap-1.5 py-1 text-sm sm:text-[15px] transition-colors cursor-pointer select-none focus:outline-none ${
          isActive
            ? isDarkNav
              ? 'text-white font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-[2.5px] after:bg-white after:rounded-full shadow-2xs'
              : 'text-[#0FA87A] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#0FA87A] after:rounded-full'
            : isOpen
            ? isDarkNav ? 'text-white font-semibold' : 'text-[#0FA87A] font-semibold'
            : isDarkNav
            ? 'text-emerald-100 hover:text-white font-medium'
            : 'text-[#1E3A5F]/85 hover:text-[#0FA87A] font-medium'
        }`}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="More navigation options"
      >
        <span>More</span>
        <ChevronDown
          className={`w-4 h-4 opacity-80 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-white' : ''
          }`}
        />
      </button>

      {/* Dropdown Panel - Centered Directly Under "More" with High-Contrast Opaque Glass Backing */}
      {isOpen && (
        <div
          role="menu"
          className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-[330px] sm:w-[630px] md:w-[690px] lg:w-[730px] bg-white/98 sm:bg-white/98 backdrop-blur-3xl border border-slate-200/95 shadow-[0_25px_65px_-12px_rgba(3,24,54,0.38)] rounded-[22px] p-6 z-50 text-left animate-in fade-in zoom-in-95 duration-150 ease-out"
          style={{ transformOrigin: 'top center' }}
        >
          {/* Main 3-Column Navigation Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
            
            {/* ── COLUMN 1: HEALTHCARE ── */}
            <div className="flex flex-col">
              <h4 className="text-[11px] font-bold text-[#0B2854] uppercase tracking-wider mb-3.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0FA87A]" />
                Healthcare
              </h4>

              <div className="space-y-1">
                {/* Clinics */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/hospitals')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      Clinics
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      Local OPD & Daycare clinics
                    </div>
                  </div>
                </button>

                {/* Health Packages */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/health-packages')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      Health Packages
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      Full body & preventive checkups
                    </div>
                  </div>
                </button>

                {/* AI Health Assistant */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/ai-health-assistant')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors flex items-center gap-1.5">
                      <span>AI Health Assistant</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-emerald-100 text-[#0FA87A] border border-emerald-200/60">NEW</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      Symptom check & smart triage
                    </div>
                  </div>
                </button>

                {/* Family Healthcare */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/family-healthcare')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      Family Healthcare
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      Unified family vault & ABHA
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* ── COLUMN 2: MY HEALTHCARE ── */}
            <div className="flex flex-col">
              <h4 className="text-[11px] font-bold text-[#0B2854] uppercase tracking-wider mb-3.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0FA87A]" />
                My Healthcare
              </h4>

              <div className="space-y-1">
                {/* My Appointments */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/patient/appointments')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      My Appointments
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      Upcoming visits & doctor chats
                    </div>
                  </div>
                </button>

                {/* Payments */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/patient/billing')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      Payments
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      Invoices, receipts & claims
                    </div>
                  </div>
                </button>

                {/* Prescriptions & Reports */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/health-records')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      Prescriptions & Reports
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      Digital Rx & certified lab PDFs
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* ── COLUMN 3: SUPPORT ── */}
            <div className="flex flex-col">
              <h4 className="text-[11px] font-bold text-[#0B2854] uppercase tracking-wider mb-3.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0FA87A]" />
                Support
              </h4>

              <div className="space-y-1">
                {/* Help Center */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/help-center')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      Help Center
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      FAQs & patient guide articles
                    </div>
                  </div>
                </button>

                {/* Contact Us */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/contact')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-transparent hover:bg-emerald-50/80 text-slate-700 hover:text-[#0FA87A] transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/80 group-hover:border-[#0FA87A]/40 group-hover:bg-emerald-100/60 text-slate-700 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors shadow-2xs">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#082B55] group-hover:text-[#0FA87A] transition-colors">
                      Contact Us
                    </div>
                    <div className="text-[11px] text-slate-500 font-normal line-clamp-1">
                      24/7 dedicated support desk
                    </div>
                  </div>
                </button>

                {/* Emergency Help (Subtle red accent with clear contrast) */}
                <button
                  type="button"
                  onClick={() => handleItemClick('/emergency')}
                  className="w-full flex items-start gap-3 p-2.5 rounded-xl text-left bg-rose-50 hover:bg-rose-100/80 border border-rose-200 transition-all group cursor-pointer shadow-2xs"
                >
                  <div className="w-8 h-8 rounded-lg bg-rose-200/90 text-rose-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
                    <HeartPulse className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-[13px] font-extrabold text-rose-700 flex items-center gap-1.5">
                      <span>Emergency Help</span>
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    </div>
                    <div className="text-[11px] text-rose-600 font-medium line-clamp-1">
                      24/7 Ambulance & ICU line
                    </div>
                  </div>
                </button>
              </div>
            </div>

          </div>

          {/* Subtle Horizontal Divider */}
          <div className="h-[1px] bg-slate-200 my-4" />

          {/* ── BOTTOM COMPANY LINKS ── */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-600 font-semibold">
              <button
                type="button"
                onClick={() => handleItemClick('/about')}
                className="hover:text-[#0FA87A] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>About Zoheaca</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('/careers')}
                className="hover:text-[#0FA87A] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                <span>Careers</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('/blog')}
                className="hover:text-[#0FA87A] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                <span>Blog</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('/partner')}
                className="hover:text-[#0FA87A] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Handshake className="w-3.5 h-3.5 text-slate-400" />
                <span>Partner With Us</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleItemClick('/find-doctors')}
              className="text-[11px] font-bold text-[#0FA87A] hover:text-[#0c8e66] flex items-center gap-1 transition-colors cursor-pointer group"
            >
              <span>Explore all services</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

        </div>
      )}
    </div>
  );
}
