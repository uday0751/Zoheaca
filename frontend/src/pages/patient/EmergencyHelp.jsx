import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import {
  AlertTriangle,
  PhoneCall,
  MapPin,
  Building2,
  Navigation,
  Cross,
  Activity,
  HeartPulse,
  Clock,
  ShieldAlert,
  ArrowRight,
  X,
  Menu,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Phone,
  Compass,
  Siren,
  Ambulance,
  BedDouble,
  ExternalLink
} from 'lucide-react';

export default function EmergencyHelp() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMoreExpanded, setMobileMoreExpanded] = useState(false);

  // Emergency Location State
  const [selectedLocation, setSelectedLocation] = useState('Delhi NCR, India');
  const [isLocating, setIsLocating] = useState(false);

  // Interactive Call Modals
  const [callingHospital, setCallingHospital] = useState(null);
  const [showAmbulanceModal, setShowAmbulanceModal] = useState(false);
  const [showDirectionsModal, setShowDirectionsModal] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleUseCurrentLocation = () => {
    setIsLocating(true);
    setTimeout(() => {
      setIsLocating(false);
      setSelectedLocation('Connaught Place, New Delhi (Current Location)');
      showToast('✓ Detected nearest emergency trauma centers near Connaught Place.');
    }, 600);
  };

  // 3 Realistic Emergency Hospitals
  const emergencyHospitals = [
    {
      id: 'hosp-apex',
      name: 'Apex Hospital',
      department: '24/7 Emergency Department',
      distance: '1.8 km away',
      address: 'Ring Road, Near South Extension II, New Delhi',
      openStatus: 'Open now',
      phone: '+91 11 4982 1000',
      bedsAvailable: '4 Critical ICU Beds Available',
      traumaLevel: 'Level 1 Trauma Center'
    },
    {
      id: 'hosp-citycare',
      name: 'City Care Hospital',
      department: 'Emergency & ICU',
      distance: '2.4 km away',
      address: 'Plot 12, Institutional Area, Hauz Khas, New Delhi',
      openStatus: 'Open now',
      phone: '+91 11 4982 2000',
      bedsAvailable: '6 Emergency Bays Available',
      traumaLevel: '24/7 Cardiac & Stroke Ready'
    },
    {
      id: 'hosp-fortis',
      name: 'Fortis Hospital',
      department: '24/7 Emergency Care',
      distance: '3.1 km away',
      address: 'Sector B, Pocket 1, Aruna Asaf Ali Marg, Vasant Kunj',
      openStatus: 'Open now',
      phone: '+91 11 4982 3000',
      bedsAvailable: 'Dedicated Pediatric & Adult Trauma',
      traumaLevel: 'Comprehensive Emergency Network'
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans flex flex-col antialiased selection:bg-rose-100 selection:text-rose-900">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Unified Zoheaca Brand)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="emergency" theme="green" />

      {/* ─────────────────────────────────────────────────────────────
          2. EMERGENCY HERO & CALL-TO-ACTION PANEL
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-[#FFF7F7] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-rose-100 text-center">
        <div className="max-w-[880px] mx-auto space-y-6">
          
          {/* Eyebrow Emergency Beacon */}
          <div className="flex items-center justify-center">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping"></span>
              24/7 RAPID EMERGENCY CARE
            </span>
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0B2A55] tracking-tight">
              Emergency Help
            </h1>
            <p className="text-sm sm:text-base text-slate-700 max-w-xl mx-auto leading-relaxed font-medium">
              If you or someone with you is experiencing a medical emergency, seek immediate medical assistance.
            </p>
          </div>

          {/* Prominent Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-lg mx-auto">
            <a
              href="tel:108"
              className="w-full sm:w-auto flex-1 px-8 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-md shadow-rose-600/20 transition active:scale-98 cursor-pointer"
            >
              <PhoneCall className="w-5 h-5" />
              <span>Call Emergency Services (108)</span>
            </a>

            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('emergency-hospitals-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0B2A55] font-bold text-xs sm:text-sm shadow-2xs transition active:scale-98 cursor-pointer shrink-0"
            >
              Find Nearby Emergency Care
            </button>
          </div>

          {/* Emergency Hotlines Strip */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs font-bold text-slate-700">
            <a href="tel:108" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 shadow-2xs">
              <Phone className="w-3.5 h-3.5" />
              <span>108 • National Ambulance</span>
            </a>
            <a href="tel:112" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 shadow-2xs">
              <Phone className="w-3.5 h-3.5 text-[#1769E8]" />
              <span>112 • All-in-One Helpline</span>
            </a>
            <a href="tel:102" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 shadow-2xs">
              <Phone className="w-3.5 h-3.5 text-purple-600" />
              <span>102 • Maternity Trauma</span>
            </a>
          </div>

          {/* Clear Medical Emergency Warning */}
          <div className="mt-4 p-4 rounded-xl bg-white border-l-4 border-l-rose-600 border border-slate-200 text-xs text-slate-700 font-medium max-w-2xl mx-auto flex items-start gap-3 text-left shadow-2xs">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-rose-900 font-bold">Emergency Warning:</strong> For life-threatening emergencies (such as chest pain, severe breathing difficulty, sudden paralysis, or traumatic injury), call your local emergency number (<strong>108 / 112</strong>) immediately. Do not wait for an online response.
            </p>
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. EMERGENCY SERVICES NEAR YOU
      ───────────────────────────────────────────────────────────── */}
      <section id="emergency-hospitals-section" className="w-full py-14 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-[1240px] mx-auto text-left">
        
        {/* Section Header with Location Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#0B2A55] tracking-tight">
              Emergency Services Near You
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Trauma centers, emergency departments, and ICU hospitals with 24/7 casualty readiness.
            </p>
          </div>

          {/* Location Picker & GPS Button */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
              <MapPin className="w-4 h-4 text-[#1769E8]" />
              <span>{selectedLocation}</span>
            </div>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1769E8] font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Compass className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Locating...' : 'Use Current Location'}</span>
            </button>
          </div>
        </div>

        {/* 3 Hospital Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {emergencyHospitals.map((hosp) => (
            <div
              key={hosp.id}
              className="bg-white rounded-2xl p-6 border border-[#E5EAF0] hover:border-rose-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header Badge */}
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0 font-bold">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    {hosp.openStatus}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-[#0B2A55] leading-tight mb-1">
                  {hosp.name}
                </h3>
                <div className="text-xs font-bold text-rose-600 mb-2">
                  {hosp.department}
                </div>

                <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-2">
                  <Navigation className="w-3.5 h-3.5 text-[#1769E8] shrink-0" />
                  <span className="font-bold text-[#0B2A55]">{hosp.distance}</span>
                  <span>•</span>
                  <span className="truncate">{hosp.address}</span>
                </div>

                <div className="text-[11px] font-medium text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4 space-y-1">
                  <div className="text-[#0B2A55] font-bold">{hosp.traumaLevel}</div>
                  <div className="text-emerald-700 font-semibold">{hosp.bedsAvailable}</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDirectionsModal(hosp)}
                  className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#1769E8]" />
                  <span>Get Directions</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCallingHospital(hosp)}
                  className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Hospital</span>
                </button>
              </div>

            </div>
          ))}
        </div>

      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. EMERGENCY SUPPORT (3 CLEAR PILLARS)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-[#F8FAFD] py-14 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-slate-200">
        <div className="max-w-[1240px] mx-auto text-left">
          
          <div className="mb-8 text-center sm:text-left">
            <h2 className="text-2xl font-extrabold text-[#0B2A55] tracking-tight">
              Emergency Support
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Direct emergency dispatch channels across ambulances, casualty bays, and critical care units.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pillar 1: Ambulance */}
            <div className="bg-white rounded-2xl p-7 border border-[#E5EAF0] hover:border-rose-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mb-4 font-bold">
                  <Siren className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-2">
                  Ambulance
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Request emergency ambulance assistance with ALS/BLS life-support equipment on board.
                </p>
              </div>
              <div className="pt-5 mt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAmbulanceModal(true)}
                  className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Call Ambulance (108)</span>
                </button>
              </div>
            </div>

            {/* Pillar 2: Emergency Department */}
            <div className="bg-white rounded-2xl p-7 border border-[#E5EAF0] hover:border-blue-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1769E8] border border-blue-100 flex items-center justify-center mb-4 font-bold">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-2">
                  Emergency Department
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Find the nearest hospital emergency department with 24/7 casualty trauma doctors on duty.
                </p>
              </div>
              <div className="pt-5 mt-5 border-t border-slate-100">
                <Link
                  to="/hospitals"
                  className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2A55] font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Find Emergency Care</span>
                  <ArrowRight className="w-4 h-4 text-[#1769E8]" />
                </Link>
              </div>
            </div>

            {/* Pillar 3: ICU & Critical Care */}
            <div className="bg-white rounded-2xl p-7 border border-[#E5EAF0] hover:border-purple-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 border border-purple-100 flex items-center justify-center mb-4 font-bold">
                  <BedDouble className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-2">
                  ICU & Critical Care
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Locate hospitals with critical care facilities, ventilators, cardiac telemetry, and NICU units.
                </p>
              </div>
              <div className="pt-5 mt-5 border-t border-slate-100">
                <Link
                  to="/hospitals"
                  className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2A55] font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Find ICU</span>
                  <ArrowRight className="w-4 h-4 text-[#1769E8]" />
                </Link>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. CALL HOSPITAL MODAL
      ───────────────────────────────────────────────────────────── */}
      {callingHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 text-left">
            <div className="p-5 bg-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PhoneCall className="w-5 h-5 animate-pulse" />
                <div>
                  <h3 className="text-base font-bold text-white">Emergency Casualty Desk</h3>
                  <p className="text-xs text-rose-100">{callingHospital.name}</p>
                </div>
              </div>
              <button onClick={() => setCallingHospital(null)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-700 leading-relaxed font-medium">
                You are connecting to the emergency casualty desk at <strong>{callingHospital.name}</strong>.
              </p>

              <div className="p-4 bg-rose-50 rounded-xl border border-rose-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-rose-700">Direct Emergency Phone</div>
                <div className="text-lg font-mono font-extrabold text-rose-700">{callingHospital.phone}</div>
                <div className="text-slate-500 text-[11px]">{callingHospital.address}</div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCallingHospital(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
              >
                Cancel
              </button>
              <a
                href={`tel:${callingHospital.phone.replace(/[^0-9+]/g, '')}`}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Now</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          6. AMBULANCE MODAL
      ───────────────────────────────────────────────────────────── */}
      {showAmbulanceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 text-left">
            <div className="p-5 bg-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Siren className="w-5 h-5 animate-pulse" />
                <div>
                  <h3 className="text-base font-bold text-white">Ambulance Dispatch</h3>
                  <p className="text-xs text-rose-100">National Emergency Network</p>
                </div>
              </div>
              <button onClick={() => setShowAmbulanceModal(false)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-700 leading-relaxed font-medium">
                Connect directly to India's national ambulance dispatch service (<strong>108 / 112</strong>) or Zoheaca trauma rescue network.
              </p>

              <div className="space-y-2">
                <a
                  href="tel:108"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-rose-50 hover:bg-rose-100/80 border border-rose-200 transition cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-rose-900">National Emergency Ambulance (108)</div>
                    <div className="text-slate-500 text-[11px]">Free emergency medical transport</div>
                  </div>
                  <PhoneCall className="w-5 h-5 text-rose-600" />
                </a>

                <a
                  href="tel:112"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-900">All-in-One Emergency Helpline (112)</div>
                    <div className="text-slate-500 text-[11px]">Police, Fire & Medical Response</div>
                  </div>
                  <Phone className="w-5 h-5 text-[#1769E8]" />
                </a>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowAmbulanceModal(false)}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          7. GET DIRECTIONS MODAL
      ───────────────────────────────────────────────────────────── */}
      {showDirectionsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 text-left">
            <div className="p-5 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">{showDirectionsModal.name}</h3>
                <p className="text-xs text-emerald-100">{showDirectionsModal.distance} • Fastest Route</p>
              </div>
              <button onClick={() => setShowDirectionsModal(null)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-100 space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0FA87A]" />
                  <span>Hospital Address</span>
                </div>
                <div className="text-slate-600 leading-relaxed pl-5.5">
                  {showDirectionsModal.address}
                </div>
              </div>

              <p className="text-slate-600 text-[11px]">
                Click below to open GPS navigation in Google Maps with live traffic optimization for emergency transit.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDirectionsModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
              >
                Close
              </button>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(showDirectionsModal.name + ' ' + showDirectionsModal.address)}`}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Open Google Maps</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          8. ZOHEACA UNIFIED FOOTER
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white/80 pt-14 pb-8 border-t border-slate-800 text-left mt-auto">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-slate-800">
            {/* Column 1: Brand */}
            <div className="lg:col-span-2 space-y-4">
              <ZoheacaLogo to="/" size="sm" textColor="text-white" />
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Your trusted partner in healthcare. Find care, manage records and access better health support anytime.
              </p>
              <div className="text-[11px] text-emerald-400/90 font-medium">
                NABH & NABL Partner Certified • ISO 27001 Compliant
              </div>
            </div>

            {/* Column 2: Discover */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Discover</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/find-doctors" className="hover:text-emerald-400 transition">Find Doctors</Link></li>
                <li><Link to="/hospitals" className="hover:text-emerald-400 transition">Hospitals</Link></li>
                <li><Link to="/hospitals" className="hover:text-emerald-400 transition">Clinics</Link></li>
                <li><Link to="/lab-tests" className="hover:text-emerald-400 transition">Lab Tests</Link></li>
                <li><Link to="/health-packages" className="hover:text-emerald-400 transition">Health Packages</Link></li>
              </ul>
            </div>

            {/* Column 3: Policies */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Policies</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/patient/appointments" className="hover:text-emerald-400 transition">My Appointments</Link></li>
                <li><Link to="/health-records" className="hover:text-emerald-400 transition">Health Records</Link></li>
                <li><Link to="/family-healthcare" className="hover:text-emerald-400 transition">Family</Link></li>
                <li><Link to="/patient/billing" className="hover:text-emerald-400 transition">Payments</Link></li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Support</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/help-center" className="hover:text-emerald-400 transition">Help Center</Link></li>
                <li><Link to="/contact" className="hover:text-emerald-400 transition">Contact Us</Link></li>
                <li><Link to="/emergency" className="text-rose-400 hover:text-rose-300 transition font-bold">Emergency Help</Link></li>
                <li><Link to="/" className="hover:text-emerald-400 transition">Terms of Service</Link></li>
                <li><Link to="/" className="hover:text-emerald-400 transition">Privacy Policy</Link></li>
              </ul>
            </div>

            {/* Column 5: Company & Newsletter */}
            <div className="lg:col-span-2 space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Stay updated</h5>
              <p className="text-xs text-slate-400 leading-relaxed">
                Subscribe to get health tips and updates.
              </p>
              <form onSubmit={(e) => { e.preventDefault(); showToast('✓ Subscribed to updates!'); }} className="flex items-center gap-1.5">
                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  className="h-10 px-3.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0FA87A] w-full"
                />
                <button
                  type="submit"
                  className="h-10 px-3.5 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>© 2026 Zoheaca Healthcare. All rights reserved.</div>
            <div className="text-xs text-slate-400 flex items-center gap-1">
              <span>Made with</span>
              <span className="text-rose-500">❤️</span>
              <span>for better healthcare</span>
            </div>
          </div>

        </div>
      </footer>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
