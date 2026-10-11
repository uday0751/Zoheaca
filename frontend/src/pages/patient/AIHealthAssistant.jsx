import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import {
  Calendar,
  MessageSquare,
  FileText,
  Heart,
  Bell,
  Lock,
  ChevronRight,
  ChevronDown,
  X,
  Menu,
  Sparkles,
  Bot,
  Stethoscope,
  Activity,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Send,
  MessageCircle
} from 'lucide-react';

export default function AIHealthAssistant() {
  // Email Notification Form State
  const [emailInput, setEmailInput] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleNotifySubmit = (e) => {
    e.preventDefault();
    if (!emailInput.trim() || !emailInput.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }
    setIsSubscribed(true);
    showToast(`✓ You're on the VIP waitlist! We'll notify ${emailInput} on launch.`);
    setEmailInput('');
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans flex flex-col antialiased selection:bg-emerald-100 selection:text-[#0B2A55]">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Unified Zoheaca Brand)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="ai-health-assistant" theme="green" />


      {/* ─────────────────────────────────────────────────────────────
          2. HERO SECTION (Exact Match to Reference Layout)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full relative overflow-hidden bg-gradient-to-b from-[#F0FDF9] via-white to-white py-14 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#E5EAF0]">
        
        {/* Subtle radial tech background glow */}
        <div className="absolute top-1/4 right-1/4 w-[480px] h-[480px] bg-emerald-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-1/3 w-[360px] h-[360px] bg-teal-50/50 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-[1240px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* ── LEFT COLUMN ── */}
            <div className="lg:col-span-6 text-left space-y-6">
              
              {/* Eyebrow Pill Badge */}
              <div>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60">
                  AI HEALTH ASSISTANT
                </span>
              </div>

              {/* Main Heading */}
              <div className="space-y-1">
                <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.12] text-[#0B2A55]">
                  AI Health Assistant
                </h1>
                <div className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.12] text-[#0FA87A]">
                  Coming Soon!
                </div>
              </div>

              {/* Supporting Copy */}
              <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-lg font-normal">
                Your smart health companion is on the way. Get personalized guidance, quick answers and support for all your health needs.
              </p>

              {/* Announcement Card (Launching Soon) */}
              <div className="pt-2">
                <div className="bg-emerald-50/50 rounded-2xl p-5 border border-emerald-200/60 flex items-center gap-4 max-w-md shadow-2xs">
                  <div className="w-12 h-12 rounded-xl bg-white border border-emerald-200/80 text-[#0FA87A] flex items-center justify-center shrink-0 shadow-xs">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#0B2A55]">
                      Launching Soon
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                      We're working hard to bring you an intelligent healthcare experience.
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* ── RIGHT COLUMN (Robot Visual & 4 Floating Cards) ── */}
            <div className="lg:col-span-6 relative flex items-center justify-center min-h-[420px] sm:min-h-[480px]">
              
              {/* Background Circular Tech Aura */}
              <div className="absolute w-[320px] h-[320px] sm:w-[400px] sm:h-[400px] rounded-full bg-gradient-to-b from-emerald-100/60 via-teal-50/40 to-transparent blur-md -z-10" />
              
              {/* Decorative Subtle Orbit Rings */}
              <div className="absolute w-[360px] h-[360px] sm:w-[430px] sm:h-[430px] rounded-full border border-emerald-200/40 -z-10" />
              <div className="absolute w-[420px] h-[420px] sm:w-[500px] sm:h-[500px] rounded-full border border-emerald-100/30 -z-10" />

              {/* Floating Information Card 1 (Top-Left) */}
              <div className="absolute -top-3 left-0 sm:left-4 z-20 bg-white/95 backdrop-blur-xs rounded-xl p-3 sm:px-4 sm:py-3 border border-slate-200/90 shadow-md flex items-center gap-2.5 animate-bounce-subtle">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#0FA87A] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-[#0B2A55]">Health insights</div>
                  <div className="text-[11px] text-slate-500">personalized for you</div>
                </div>
              </div>

              {/* Floating Information Card 2 (Top-Right) */}
              <div className="absolute top-2 right-0 sm:right-4 z-20 bg-white/95 backdrop-blur-xs rounded-xl p-3 sm:px-4 sm:py-3 border border-slate-200/90 shadow-md flex items-center gap-2.5 animate-bounce-subtle-delayed">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#0FA87A] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-[#0B2A55]">24/7 smart</div>
                  <div className="text-[11px] text-slate-500">health support</div>
                </div>
              </div>

              {/* Central Robot Asset */}
              <div className="relative z-10 flex flex-col items-center animate-float-slow">
                <img
                  src="/ai-health-robot.png"
                  alt="Zoheaca AI Health Assistant Mascot Robot"
                  className="w-56 sm:w-64 md:w-72 lg:w-80 h-auto object-contain drop-shadow-[0_20px_35px_rgba(15,168,122,0.18)] hover:scale-102 transition-transform duration-300"
                />
                {/* Robot Soft Ground Shadow */}
                <div className="w-36 h-4 bg-gradient-to-r from-transparent via-[#0FA87A]/20 to-transparent rounded-full filter blur-xs mt-1" />
              </div>

              {/* Floating Information Card 3 (Bottom-Left) */}
              <div className="absolute bottom-4 left-0 sm:left-6 z-20 bg-white/95 backdrop-blur-xs rounded-xl p-3 sm:px-4 sm:py-3 border border-slate-200/90 shadow-md flex items-center gap-2.5 animate-bounce-subtle-delayed">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#0FA87A] flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-[#0B2A55]">Understand</div>
                  <div className="text-[11px] text-slate-500">symptoms better</div>
                </div>
              </div>

              {/* Floating Information Card 4 (Bottom-Right) */}
              <div className="absolute -bottom-2 right-0 sm:right-6 z-20 bg-white/95 backdrop-blur-xs rounded-xl p-3 sm:px-4 sm:py-3 border border-slate-200/90 shadow-md flex items-center gap-2.5 animate-bounce-subtle">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#0FA87A] flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-[#0B2A55]">Manage appointments</div>
                  <div className="text-[11px] text-slate-500">with ease</div>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. WHAT TO EXPECT SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1240px] mx-auto text-center">
          
          {/* Section Heading & Green Underline Accent */}
          <div className="mb-12 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B2A55] tracking-tight">
              What to Expect
            </h2>
            <div className="w-12 h-1 bg-[#0FA87A] rounded-full mx-auto my-3.5" />
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              Our AI Health Assistant will help you manage your health better with intelligent, reliable and personalized support.
            </p>
          </div>

          {/* 4 Equal-Width Professional Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            
            {/* Card 1 */}
            <div className="bg-white rounded-2xl p-7 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col items-center justify-between text-center group">
              <div>
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#0FA87A] border border-emerald-100 flex items-center justify-center mx-auto mb-5 group-hover:scale-105 transition-transform">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-2.5">
                  Smart Conversations
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Talk naturally and get answers to your health questions instantly.
                </p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white rounded-2xl p-7 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col items-center justify-between text-center group">
              <div>
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#0FA87A] border border-emerald-100 flex items-center justify-center mx-auto mb-5 group-hover:scale-105 transition-transform">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-2.5">
                  Health Insights
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Get personalized insights based on your health information.
                </p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white rounded-2xl p-7 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col items-center justify-between text-center group">
              <div>
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#0FA87A] border border-emerald-100 flex items-center justify-center mx-auto mb-5 group-hover:scale-105 transition-transform">
                  <Calendar className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-2.5">
                  Appointment Help
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Find doctors, book appointments and get reminders.
                </p>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-white rounded-2xl p-7 border border-[#E5EAF0] hover:border-emerald-500/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col items-center justify-between text-center group">
              <div>
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#0FA87A] border border-emerald-100 flex items-center justify-center mx-auto mb-5 group-hover:scale-105 transition-transform">
                  <Heart className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-2.5">
                  Health Reminders
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Never miss medicines, checkups or important health updates.
                </p>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. NOTIFICATION / EMAIL SECTION (Exact Horizontal Panel)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full pb-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-[1240px] mx-auto">
          <div className="bg-emerald-50/50 rounded-3xl p-8 sm:p-10 border border-emerald-200/60 shadow-xs flex flex-col md:flex-row items-center justify-between gap-8">
            
            {/* Left Content */}
            <div className="flex items-center gap-4 text-left">
              <div className="w-13 h-13 rounded-full bg-emerald-100/90 text-[#0FA87A] border border-emerald-200/80 flex items-center justify-center shrink-0 shadow-2xs">
                <Bell className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#0B2A55]">
                  Be the first to know!
                </h3>
                <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                  Get notified when our AI Health Assistant is ready to help you.
                </p>
              </div>
            </div>

            {/* Right Form */}
            <div className="w-full md:w-auto">
              <form onSubmit={handleNotifySubmit} className="flex flex-col sm:flex-row items-center gap-2.5">
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full sm:w-80 h-11 px-4 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] shadow-2xs"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto h-11 px-6 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-95 cursor-pointer shrink-0"
                >
                  Notify Me
                </button>
              </form>
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-[11px] text-[#64748B] mt-2.5">
                <Lock className="w-3 h-3 text-[#0FA87A]" />
                <span>We respect your privacy. No spam, ever.</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. DEEP MIDNIGHT NAVY FOOTER (Exact Match to Zoheaca Style)
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white pt-14 pb-8 border-t border-slate-800 text-left">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-slate-800">
            {/* Column 1: Brand */}
            <div className="lg:col-span-2 space-y-4">
              <ZoheacaLogo to="/" size="sm" textColor="text-white" />
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Your trusted partner in healthcare. Find care, manage records and access better health support anytime.
              </p>
              <div className="flex items-center gap-3 text-slate-400 text-xs">
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">f</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">ig</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">x</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">yt</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">in</span>
              </div>
            </div>

            {/* Column 2: Discover */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Discover</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/find-doctors" className="hover:text-white transition">Find Doctors</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Hospitals</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Clinics</Link></li>
                <li><Link to="/lab-tests" className="hover:text-white transition">Lab Tests</Link></li>
                <li><Link to="/health-packages" className="hover:text-white transition">Health Packages</Link></li>
              </ul>
            </div>

            {/* Column 3: Policies */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Policies</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/patient/appointments" className="hover:text-white transition">My Appointments</Link></li>
                <li><Link to="/health-records" className="hover:text-white transition">Health Records</Link></li>
                <li><Link to="/family-healthcare" className="hover:text-white transition">Family</Link></li>
                <li><Link to="/patient/billing" className="hover:text-white transition">Payments</Link></li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Support</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/help-center" className="hover:text-white transition">Help Center</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
                <li><Link to="/emergency" className="hover:text-white transition">Support</Link></li>
                <li><Link to="/about" className="hover:text-white transition">Terms of Service</Link></li>
                <li><Link to="/about" className="hover:text-white transition">Privacy Policy</Link></li>
              </ul>
            </div>

            {/* Column 5: Company & Newsletter */}
            <div className="lg:col-span-2 space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Stay updated</h5>
              <p className="text-xs text-slate-400 leading-relaxed">
                Subscribe to get health tips and updates.
              </p>
              <form onSubmit={(e) => { e.preventDefault(); showToast('✓ Thank you for subscribing to Zoheaca updates!'); }} className="flex items-center gap-1.5">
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

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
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
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl border border-emerald-500/30 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
