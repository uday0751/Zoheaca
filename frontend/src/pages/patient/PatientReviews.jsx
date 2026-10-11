import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import { getPublicStats } from '../../api/organizations';
import { listPublicReviews } from '../../api/reviews';
import {
  Star,
  CheckCircle2,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Building2,
  Stethoscope,
  FlaskConical,
  FileText,
  Users,
  Calendar,
  Sparkles,
  ArrowRight,
  X,
  Heart
} from 'lucide-react';

export default function PatientReviews() {
  // Filter & Search State
  const [selectedCategory, setSelectedCategory] = useState('All Reviews');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('Most Recent');
  const [currentPage, setCurrentPage] = useState(1);

  const [platformStats, setPlatformStats] = useState(null);
  useEffect(() => {
    getPublicStats().then(setPlatformStats).catch(() => setPlatformStats(null));
  }, []);

  // A real, persisted feature as of this phase — every review here passed
  // the backend's eligibility check (a genuine completed appointment) and
  // admin moderation before ever reaching this page.
  const [allReviews, setAllReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(null);

  useEffect(() => {
    setReviewsLoading(true);
    setReviewsError(null);
    listPublicReviews({ limit: 60 })
      .then((data) => setAllReviews(data.reviews || []))
      .catch((err) => {
        setReviewsError(err.response?.data?.message || 'Unable to load reviews right now.');
        setAllReviews([]);
      })
      .finally(() => setReviewsLoading(false));
  }, []);

  // Rating is the one real, structured dimension every review carries —
  // there's no category taxonomy (doctors/hospitals/lab tests/etc.) on the
  // Review model, so filtering is by star rating instead of a fabricated
  // category system.
  const categories = ['All Reviews', '5 Stars', '4 Stars', '3 Stars', '2 Stars & Below'];

  const filteredReviews = useMemo(() => {
    let result = allReviews.filter((rev) => {
      const matchesCategory =
        selectedCategory === 'All Reviews' ||
        (selectedCategory === '5 Stars' && rev.rating === 5) ||
        (selectedCategory === '4 Stars' && rev.rating === 4) ||
        (selectedCategory === '3 Stars' && rev.rating === 3) ||
        (selectedCategory === '2 Stars & Below' && rev.rating <= 2);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        (rev.body || '').toLowerCase().includes(q) ||
        (rev.patient?.name || '').toLowerCase().includes(q) ||
        (rev.doctor?.name || '').toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'Highest Rated') {
      result = [...result].sort((a, b) => b.rating - a.rating);
    } else {
      result = [...result].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return result;
  }, [allReviews, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans flex flex-col antialiased selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="reviews" theme="green" />

      {/* ─────────────────────────────────────────────────────────────
          2. HERO SECTION (Clean White Introduction)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="max-w-[1240px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Left Column: Title, Subtitle, Overall Rating */}
          <div className="lg:col-span-7 text-left space-y-4">
            
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              PATIENT REVIEWS & STORIES
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
              Patient Reviews
            </h1>

            <p className="text-sm sm:text-base text-[#556987] leading-relaxed max-w-xl">
              Real experiences from patients who chose Zoheaca for their healthcare journey across consultations, diagnostics and hospitals.
            </p>

            {/* Real platform counts — no platform-wide star rating or
                review count exists yet, so neither is fabricated here. */}
            {platformStats && (
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {platformStats.verifiedDoctors}
                  </span>
                  <span className="text-xs font-bold text-slate-500">verified doctors</span>
                </div>

                <div className="h-4 w-px bg-slate-300 hidden sm:block" />

                <span className="text-xs font-semibold text-slate-600">
                  <strong>{platformStats.completedAppointments}+</strong> completed appointments
                </span>
              </div>
            )}

            <p className="text-xs text-slate-500 pt-1 font-medium">
              Trusted by patients across doctors, hospitals, diagnostics and healthcare services.
            </p>

          </div>

          {/* Right Column: Clean Healthcare Statistics Panel */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/90 shadow-2xs text-left space-y-4">

              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Platform Network</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                    {platformStats ? `${platformStats.verifiedDoctors} Verified Doctors` : '—'}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>

              {/* Real counts only — no per-category satisfaction score
                  exists anywhere in PostgreSQL, so none is invented. */}
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-medium flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-[#0FA87A]" />
                    Verified Doctors
                  </span>
                  <span className="font-bold text-slate-900">{platformStats?.verifiedDoctors ?? '—'}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-medium flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-purple-600" />
                    Verified Facilities
                  </span>
                  <span className="font-bold text-slate-900">{platformStats?.verifiedOrganizations ?? '—'}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-600" />
                    Completed Appointments
                  </span>
                  <span className="font-bold text-slate-900">{platformStats?.completedAppointments ?? '—'}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-emerald-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>100% verified appointments from authentic patient accounts</span>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. RATING SUMMARY BREAKDOWN & DISTRIBUTION BAR
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-8 border-b border-slate-200">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          {allReviews.length > 0 ? (
            <div className="bg-[#F8FAFD] rounded-2xl p-6 sm:p-7 border border-slate-200">
              <div className="flex flex-col sm:flex-row items-center gap-8">
                <div className="text-center shrink-0">
                  <div className="text-4xl font-extrabold text-slate-900">
                    {(allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length).toFixed(1)}
                  </div>
                  <div className="flex items-center justify-center gap-0.5 mt-1 text-[#FFB000]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-[#FFB000] text-[#FFB000]" />
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-500 font-semibold mt-1">
                    {allReviews.length} review{allReviews.length === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="flex-1 w-full space-y-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = allReviews.filter((r) => r.rating === star).length;
                    const pct = allReviews.length ? Math.round((count / allReviews.length) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="w-10 text-slate-500 font-semibold shrink-0">{star} star</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full bg-[#FFB000]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-8 text-right text-slate-400 font-medium shrink-0">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#F8FAFD] rounded-2xl p-6 sm:p-7 border border-slate-200 text-center">
              <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-900">No review distribution to show yet</div>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Once patients start leaving reviews, this section will show a real breakdown — never an invented one.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. REVIEW FILTER & SEARCH BAR
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-6 border-b border-slate-200 sticky top-16 z-30 shadow-2xs">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            {/* Category Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs font-bold">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentPage(1);
                    }}
                    className={`px-4 py-2 rounded-xl whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? 'bg-[#0FA87A] text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Right: Search & Sort Controls */}
            <div className="flex items-center gap-3">
              
              {/* Search Field */}
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search patient reviews…"
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A]"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-1.5 shrink-0 text-xs">
                <span className="text-slate-500 font-semibold hidden sm:inline">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-slate-200 bg-white font-bold text-slate-900 focus:outline-none focus:border-[#0FA87A] cursor-pointer"
                >
                  <option value="Most Recent">Most Recent</option>
                  <option value="Highest Rated">Highest Rated</option>
                </select>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. MAIN REVIEWS SECTION (3-COLUMN RESPONSIVE GRID)
      ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 text-left">
        
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              What our patients say
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredReviews.length} verified experiences
            </p>
          </div>
        </div>

        {reviewsLoading ? (
          <div className="py-16 text-center bg-[#F8FAFD] rounded-2xl border border-slate-200">
            <p className="text-sm text-slate-500 font-medium">Loading reviews…</p>
          </div>
        ) : reviewsError ? (
          <div className="py-16 text-center bg-[#F8FAFD] rounded-2xl border border-slate-200">
            <p className="text-sm text-rose-600 font-medium">{reviewsError}</p>
          </div>
        ) : filteredReviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-2xl p-6 border border-[#E5EAF2] hover:border-[#0FA87A]/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  {/* Top: Star Rating & Verified Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1 text-[#FFB000]">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-[#FFB000] text-[#FFB000]" />
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                      <CheckCircle2 className="w-3 h-3" />
                      Verified Appointment
                    </span>
                  </div>

                  {/* Patient Review Quote */}
                  <p className="text-xs sm:text-[13.5px] text-[#0B2854] leading-relaxed font-medium mb-6">
                    “{rev.body}”
                  </p>
                </div>

                <div>
                  {/* Doctor note */}
                  {rev.doctor?.name && (
                    <div className="text-[11px] text-slate-500 font-medium mb-3 pb-3 border-b border-slate-100 truncate">
                      Visited: <strong className="text-slate-700">{rev.doctor.name}</strong>
                    </div>
                  )}

                  {/* Author */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full shrink-0 border border-slate-200/90 shadow-2xs bg-emerald-50 text-[#0FA87A] flex items-center justify-center font-bold text-sm">
                        {(rev.patient?.name || '?').charAt(0)}
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-[#0B2854]">
                          {rev.patient?.name || 'Patient'}
                        </h4>
                      </div>
                    </div>

                    <span className="text-[10px] text-slate-400 font-medium">
                      {new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="py-16 text-center bg-[#F8FAFD] rounded-2xl border border-slate-200">
            <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">
              {allReviews.length === 0 ? 'No reviews yet' : 'No reviews match this filter'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {allReviews.length === 0
                ? 'Once patients start leaving reviews after their appointments, they\'ll appear here — never fabricated in the meantime.'
                : 'Try a different rating filter or search term.'}
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All Reviews');
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

      </main>

      {/* ─────────────────────────────────────────────────────────────
          7. TRUST SECTION (Hospital & Partner Logos)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-12 bg-white border-y border-[#E5EAF2]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-8">
            Trusted by patients across healthcare networks
          </h3>

          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-8 sm:gap-12 opacity-90">
            <div className="h-10 sm:h-12 flex items-center">
              <img src="/brand-logo-max.png" alt="Max Healthcare" className="h-9 sm:h-11 w-auto object-contain" />
            </div>
            <div className="h-10 sm:h-12 flex items-center">
              <img src="/brand-logo-apollo.png" alt="Apollo Hospitals" className="h-11 sm:h-13 w-auto object-contain" />
            </div>
            <div className="h-10 sm:h-12 flex items-center">
              <img src="/brand-logo-fortis.png" alt="Fortis Healthcare" className="h-9 sm:h-11 w-auto object-contain" />
            </div>
            <div className="h-10 sm:h-12 flex items-center">
              <img src="/brand-logo-manipal.png" alt="Manipal Hospitals" className="h-9 sm:h-11 w-auto object-contain" />
            </div>
            <div className="h-10 sm:h-12 flex items-center">
              <img src="/brand-logo-drlal.png" alt="Dr Lal PathLabs" className="h-8 sm:h-10 w-auto object-contain" />
            </div>
            <div className="h-10 sm:h-12 flex items-center">
              <img src="/brand-logo-metropolis.png" alt="Metropolis" className="h-8 sm:h-10 w-auto object-contain" />
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          8. CALL TO ACTION SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-16 px-4 sm:px-6 lg:px-8 text-center border-t border-slate-200">
        <div className="max-w-[720px] mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-[#0FA87A] border border-emerald-200/60">
            JOIN THOUSANDS OF PATIENTS
          </span>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            Ready to find the right care?
          </h2>

          <p className="text-xs sm:text-sm text-[#556987] leading-relaxed max-w-lg mx-auto">
            Join thousands of patients using Zoheaca to discover doctors, hospitals and healthcare services.
          </p>

          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/find-doctors"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-xs transition active:scale-95 cursor-pointer"
            >
              Find a Doctor
            </Link>

            <Link
              to="/hospitals"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs sm:text-sm shadow-2xs transition active:scale-95 cursor-pointer"
            >
              Explore Healthcare
            </Link>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          9. DEEP SLATE FOOTER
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
                <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
                <li><Link to="/emergency" className="hover:text-white transition">Support</Link></li>
                <li><Link to="/reviews" className="text-[#0FA87A] font-semibold transition">Patient Reviews</Link></li>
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
                  placeholder="Enter your email"
                  className="h-10 px-3.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0FA87A] w-full"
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

    </div>
  );
}
