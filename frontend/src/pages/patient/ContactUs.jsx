import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import { submitContactTicket } from '../../api/support';
import {
  Mail,
  Phone,
  Building2,
  Clock,
  Send,
  Lock,
  MapPin,
  X,
  ArrowRight,
  Headphones,
  ShieldCheck,
  Calendar,
  MessageSquare,
  CheckCircle2
} from 'lucide-react';

// The form's topic labels map to the real backend's ticket categories.
const TOPIC_TO_CATEGORY = {
  Appointment: 'general',
  Payment: 'billing',
  'Health Records': 'medical',
  'Technical Issue': 'technical',
  Partnership: 'general',
  Other: 'other',
};

export default function ContactUs() {
  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    topic: 'Appointment',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const ticket = await submitContactTicket({
        name: formData.fullName,
        email: formData.email,
        subject: formData.topic,
        body: formData.phone ? `${formData.message}\n\nContact phone: ${formData.phone}` : formData.message,
        category: TOPIC_TO_CATEGORY[formData.topic] || 'general',
      });
      setSubmittedTicket(ticket);
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Could not send your message. Please try phone or email support instead.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-800 font-sans flex flex-col antialiased selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="contact" theme="green" />

      {/* ─────────────────────────────────────────────────────────────
          2. PAGE HEADER
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white border-b border-slate-200 py-10 sm:py-14 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-[720px] mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60">
            <Mail className="w-3.5 h-3.5" />
            PATIENT & PARTNER SUPPORT
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Contact Us
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
            We’re here to help. Reach out to our team and we’ll get back to you as soon as possible.
          </p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. TWO-COLUMN CONTACT SECTION
      ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          
          {/* ── LEFT COLUMN: CONTACT INFORMATION BLOCKS ── */}
          <div className="lg:col-span-5 text-left space-y-6">
            
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                Get in touch
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                Have questions about doctors, lab pickups, or hospital billings? Our care coordinators are always ready.
              </p>
            </div>

            {/* Contact Blocks List */}
            <div className="space-y-4">
              
              {/* Block 1: Customer Support */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-100 flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Customer Support
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Get help with appointments, payments and your account.
                  </p>
                  <a
                    href="mailto:support@zoheaca.com"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0FA87A] hover:underline mt-2"
                  >
                    <span>support@zoheaca.com</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Block 2: Phone Support */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Phone Support
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    24/7 dedicated healthcare assistance hotline.
                  </p>
                  <a
                    href="tel:18004197600"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline mt-2 font-mono"
                  >
                    <span>1800-419-7600</span>
                    <span className="text-[10px] font-sans text-slate-400 font-normal">(Toll Free)</span>
                  </a>
                </div>
              </div>

              {/* Block 3: Business & Partnerships */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-700 border border-purple-100 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Business & Partnerships
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Partner with Zoheaca for hospital, clinic or diagnostic lab onboarding.
                  </p>
                  <a
                    href="mailto:partners@zoheaca.com"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:underline mt-2"
                  >
                    <span>partners@zoheaca.com</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Block 4: Support Hours & Location */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Support Hours
                  </h3>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    Available 24/7 for healthcare assistance across India.
                  </p>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>HQ: Connaught Place, New Delhi, India</span>
                  </div>
                </div>
              </div>

            </div>

          </div>

          {/* ── RIGHT COLUMN: PROFESSIONAL CONTACT FORM CARD ── */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-xs text-left">
                  <div className="mb-6 pb-4 border-b border-slate-100">
                    <h3 className="text-xl font-bold text-slate-900">
                      Send us a message
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Fill out the form below and an attending healthcare coordinator will respond shortly.
                    </p>
                  </div>

                  {submittedTicket ? (
                    <div className="flex flex-col items-center text-center gap-3 py-10">
                      <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                        <CheckCircle2 className="w-7 h-7" />
                      </div>
                      <h4 className="text-base font-bold text-slate-900">Message sent</h4>
                      <p className="text-xs text-slate-500 max-w-sm">
                        A care coordinator will get back to you at <span className="font-semibold text-slate-700">{formData.email}</span>. Your reference number is <span className="font-mono font-bold text-slate-700">{submittedTicket._id.slice(0, 8)}</span>.
                      </p>
                      <button
                        onClick={() => {
                          setSubmittedTicket(null);
                          setFormData({ fullName: '', email: '', phone: '', topic: 'Appointment', message: '' });
                        }}
                        className="mt-2 text-xs font-bold text-[#0FA87A] hover:underline"
                      >
                        Send another message
                      </button>
                    </div>
                  ) : (
                  <form onSubmit={handleSubmit} className="space-y-4 text-xs">

                    {/* Full Name */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder="Enter your name"
                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] shadow-2xs"
                      />
                    </div>

                    {/* Email & Phone */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1.5">
                          Email Address <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="Enter your email"
                          className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1.5">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="Enter your phone number"
                          className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] shadow-2xs"
                        />
                      </div>
                    </div>

                    {/* Reason / Topic Dropdown */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        Reason for contacting us <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={formData.topic}
                        onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                        className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:border-[#0FA87A] shadow-2xs"
                      >
                        <option value="Appointment">Appointment</option>
                        <option value="Payment">Payment & Billing</option>
                        <option value="Health Records">Health Records & ABDM</option>
                        <option value="Technical Issue">Technical Issue</option>
                        <option value="Partnership">Partnership</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {/* Message */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        Message <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="How can we help you?"
                        className="w-full p-3.5 rounded-xl border border-slate-200 bg-white font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] shadow-2xs resize-none"
                      />
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full h-12 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] disabled:opacity-60 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>{submitting ? 'Sending…' : 'Send Message'}</span>
                        {!submitting && <Send className="w-4 h-4" />}
                      </button>
                    </div>

                    {submitError && (
                      <div className="pt-2 flex items-center gap-1.5 text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                        <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>{submitError}</span>
                      </div>
                    )}

                  </form>
                  )}

            </div>
          </div>

        </div>

      </main>

      {/* ─────────────────────────────────────────────────────────────
          4. DEEP SLATE FOOTER
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white pt-14 pb-8 border-t border-slate-800 text-left mt-auto">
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
                <li><Link to="/contact" className="text-[#0FA87A] font-semibold transition">Contact Us</Link></li>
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
              <form onSubmit={(e) => e.preventDefault()} className="flex items-center gap-1.5">
                <input
                  type="email"
                  required
                  disabled
                  placeholder="Coming soon"
                  title="Newsletter signup isn't connected yet"
                  className="h-10 px-3.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0FA87A] w-full disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled
                  title="Newsletter signup isn't connected yet"
                  className="h-10 px-3.5 rounded-lg bg-[#0FA87A]/50 text-white flex items-center justify-center shrink-0 cursor-not-allowed"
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

    </div>
  );
}
