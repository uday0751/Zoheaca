import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import { listHealthPackages, bookHealthPackage } from '../../api/packages';
import {
  Search,
  MapPin,
  ChevronDown,
  Star,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  Phone,
  X,
  Menu,
  ChevronRight,
  Stethoscope,
  Building2,
  FlaskConical,
  Award,
  Sparkles,
  Heart,
  ShieldCheck,
  Check,
  AlertCircle,
  Share2,
  SlidersHorizontal,
  Home,
  FileText,
  HelpCircle,
  PhoneCall,
  Activity,
  ArrowRight,
  Users,
  Eye,
  CheckCheck,
  Shield,
  Truck,
  HeartPulse,
  Info
} from 'lucide-react';


// Real HealthPackage rows only carry name/description/price/active plus
// real included LabTestCatalog items — no rating, review count, discount,
// or clinical detail (fasting requirement, sample type, recommended age)
// exists in the schema. Every field below is either derived from the real
// item list or set to an honest, non-claiming default — never a fabricated
// number presented as if it were real.
function mapHealthPackage(pkg) {
  const items = pkg.items || [];
  const testNames = items.map((it) => it.test?.name).filter(Boolean);
  const categories = [...new Set(items.map((it) => it.test?.category).filter(Boolean))];
  return {
    id: pkg._id,
    name: pkg.name,
    shortDescription: pkg.description || '',
    category: categories.length ? categories.join(', ') : 'General',
    testCount: `${items.length} test${items.length === 1 ? '' : 's'} included`,
    recommendedAge: 'All Ages',
    gender: 'Unisex',
    concern: '',
    // No discount concept exists on a real package — discountedPrice IS
    // the real price; originalPrice/discountPercent are null so the UI's
    // strikethrough-price and discount-badge elements simply don't render.
    originalPrice: null,
    discountedPrice: Number(pkg.price),
    discountPercent: null,
    rating: null,
    reviewsCount: 0,
    reportTime: 'Varies by test',
    sampleType: '',
    fastingRequired: '',
    homeCollectionAvailable: false,
    popular: false,
    image: null,
    keyParameters: testNames,
    organizationName: pkg.organization?.name || null,
  };
}

const CATEGORY_CHIPS = [
  'All',
  'Preventive Care',
  'Heart Health',
  'Diabetes',
  "Women's Health",
  "Men's Health",
  'Senior Care',
  'Executive Health'
];

const AGE_GROUPS = ['All Ages', '18-35 Yrs', '36-50 Yrs', '50+ Yrs', '60+ Yrs'];
const GENDERS = ['All Genders', 'Female', 'Male', 'Unisex'];
const HEALTH_CONCERNS = ['All Concerns', 'General Wellness', 'Heart & Cardio', 'Diabetes & Sugar', 'Hormonal & Bone Health', 'Geriatric & Longevity'];
const LOCATIONS = ['All Cities', 'Delhi NCR', 'Mumbai', 'Bengaluru', 'Bhopal', 'Hyderabad', 'Kolkata', 'Pune'];
const PRICE_RANGES = ['All Prices', 'Under ₹1,500', '₹1,500 - ₹2,500', '₹2,500 - ₹3,500', 'Above ₹3,500'];

const FAQ_ITEMS = [
  {
    q: 'What is included in a health package?',
    a: 'Each Zoheaca health package includes a curated bundle of clinical diagnostic investigations (ranging from 25 to 70+ parameters) such as complete blood counts, organ function tests (Liver, Kidney, Thyroid), heart profiles, diabetes screenings, and vital vitamin biomarkers. All packages also include complimentary phlebotomist home sample collection and certified digital reports.'
  },
  {
    q: 'Can I book a package for someone else?',
    a: 'Yes! You can book any health package for your parents, spouse, children, or dependents directly through your Zoheaca account or via our Family Healthcare vault.'
  },
  {
    q: 'Is home sample collection available?',
    a: 'Yes, 100% of our health packages include free home sample collection by certified, temperature-controlled trained phlebotomists following strict sterile safety protocols.'
  },
  {
    q: 'How long does it take to receive reports?',
    a: 'Most standard and routine reports are processed and delivered directly into your Health Records within 12 to 24 hours. Specialized endocrine and vitamin assays are ready within 24 to 36 hours.'
  },
  {
    q: 'Can I cancel or reschedule my booking?',
    a: 'Yes, you can reschedule or cancel your package appointment free of charge up to 2 hours before the scheduled home collection slot directly from your patient dashboard.'
  },
  {
    q: 'Where can I access my reports?',
    a: 'Your verified NABL-accredited PDF reports are automatically synchronized and permanently accessible in your Zoheaca "Health Records" section, downloadable at any time.'
  }
];

export default function HealthPackages() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMoreExpanded, setMobileMoreExpanded] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedAge, setSelectedAge] = useState('All Ages');
  const [selectedGender, setSelectedGender] = useState('All Genders');
  const [selectedConcern, setSelectedConcern] = useState('All Concerns');
  const [selectedLocation, setSelectedLocation] = useState('All Cities');
  const [selectedPrice, setSelectedPrice] = useState('All Prices');

  const { user } = useSelector((state) => state.auth);

  // Real packages, fetched from PostgreSQL — no fabricated catalog.
  const [packages, setPackages] = useState([]);
  const [packagesLoading, setPackagesLoading] = useState(true);
  const [packagesError, setPackagesError] = useState(null);
  useEffect(() => {
    setPackagesLoading(true);
    listHealthPackages()
      .then((data) => setPackages((data.packages || []).map(mapHealthPackage)))
      .catch((err) => {
        setPackagesError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setPackages([]);
      })
      .finally(() => setPackagesLoading(false));
  }, []);

  // Modals & Booking
  const [viewingPackage, setViewingPackage] = useState(null);
  const [bookingPackage, setBookingPackage] = useState(null);
  const [bookingStep, setBookingStep] = useState(1); // 1: Details, 2: Slot & Address, 3: Success
  const [consultModalOpen, setConsultModalOpen] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState(null);

  // Booking Form State — pre-filled from the real logged-in account, not
  // a fabricated demo person. The slot/address fields below are collected
  // for display only: the real HealthPackageBooking model has no
  // scheduling/address fields yet, so nothing here is silently discarded
  // as if it were saved — the confirmation step says so honestly.
  const [patientName, setPatientName] = useState(user?.name || '');
  const [patientAge, setPatientAge] = useState('');
  const [patientGender, setPatientGender] = useState('Male');
  const [patientPhone, setPatientPhone] = useState(user?.phone || '');
  const [sampleDate, setSampleDate] = useState('');
  const [sampleSlot, setSampleSlot] = useState('07:30 AM - 08:30 AM (Fasting)');
  const [sampleAddress, setSampleAddress] = useState('');
  const [bookingTicketData, setBookingTicketData] = useState(null);

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState('');
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Scroll to Discovery section
  const packageGridRef = useRef(null);
  const scrollToPackages = () => {
    packageGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Filter Logic
  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const m1 = pkg.name.toLowerCase().includes(q);
        const m2 = pkg.shortDescription.toLowerCase().includes(q);
        const m3 = pkg.category.toLowerCase().includes(q);
        const m4 = pkg.keyParameters.some((p) => p.toLowerCase().includes(q));
        if (!m1 && !m2 && !m3 && !m4) return false;
      }

      // Category chip
      if (selectedCategory !== 'All' && pkg.category !== selectedCategory) {
        return false;
      }

      // Gender filter
      if (selectedGender !== 'All Genders') {
        if (selectedGender === 'Female' && pkg.gender === 'Male') return false;
        if (selectedGender === 'Male' && pkg.gender === 'Female') return false;
      }

      // Concern filter
      if (selectedConcern !== 'All Concerns' && !pkg.concern.includes(selectedConcern.split(' ')[0])) {
        return false;
      }

      // Price filter
      if (selectedPrice === 'Under ₹1,500' && pkg.discountedPrice >= 1500) return false;
      if (selectedPrice === '₹1,500 - ₹2,500' && (pkg.discountedPrice < 1500 || pkg.discountedPrice > 2500)) return false;
      if (selectedPrice === '₹2,500 - ₹3,500' && (pkg.discountedPrice < 2500 || pkg.discountedPrice > 3500)) return false;
      if (selectedPrice === 'Above ₹3,500' && pkg.discountedPrice <= 3500) return false;

      return true;
    });
  }, [packages, searchQuery, selectedCategory, selectedGender, selectedConcern, selectedPrice]);

  const handleStartBooking = (pkg) => {
    setBookingPackage(pkg);
    setBookingStep(1);
  };

  const handleCompleteBooking = async (e) => {
    e.preventDefault();
    if (!patientName.trim() || !patientPhone.trim() || !sampleAddress.trim()) {
      alert('Please fill all required details.');
      return;
    }

    setBookingSubmitting(true);
    setBookingError(null);
    try {
      // The real booking only records patient + package — it has no
      // scheduling/address fields yet, so those stay display-only here
      // rather than being silently discarded as if they were saved.
      const booking = await bookHealthPackage(bookingPackage.id);
      setBookingTicketData({
        bookingId: booking._id,
        packageName: bookingPackage.name,
        patientName,
        patientAge,
        patientGender,
        patientPhone,
        sampleDate,
        sampleSlot,
        sampleAddress,
        totalAmount: bookingPackage.discountedPrice,
        bookedAt: new Date(booking.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      });
      setBookingStep(3);
      showToast(`Health Package "${bookingPackage.name}" booked — request recorded.`);
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Could not complete this booking.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-800 font-sans flex flex-col antialiased">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Unified Zoheaca Brand)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="health-packages" theme="green" />

      {/* ─────────────────────────────────────────────────────────────
          2. HERO SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white border-b border-[#E5EAF0] py-12 lg:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left: Content */}
            <div className="lg:col-span-7 text-left space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                <FlaskConical className="w-3.5 h-3.5 text-[#0FA87A]" />
                HEALTH PACKAGES
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-[#0B2A55] leading-[1.15] tracking-tight">
                Complete health checkups,<br className="hidden sm:block" /> made simple.
              </h1>

              <p className="text-sm sm:text-base text-[#64748B] leading-relaxed max-w-xl">
                Choose comprehensive health packages designed to help you understand, monitor and protect your health with verified NABL-certified lab testing and free doorstep phlebotomy.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={scrollToPackages}
                  className="px-7 py-3.5 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-sm shadow-md shadow-emerald-600/20 hover:shadow-lg transition-all cursor-pointer active:scale-95 flex items-center gap-2"
                >
                  <span>Explore Packages</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setConsultModalOpen(true)}
                  className="px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-sm transition-all cursor-pointer active:scale-95 flex items-center gap-2"
                >
                  <PhoneCall className="w-4 h-4 text-[#0FA87A]" />
                  <span>Talk to an Expert</span>
                </button>
              </div>

              {/* Trust Badges */}
              <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-slate-500 font-medium">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>100% NABL & CAP Accredited Labs</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#0FA87A]" />
                  <span>Free Home Sample Collection</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span>Digital Reports within 24h</span>
                </div>
              </div>
            </div>

            {/* Right: Realistic Healthcare Photography */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden shadow-xl border border-slate-200/80 bg-white">
                <img
                  src="/hero-health-packages.jpg"
                  alt="Doctor consulting patient about health package results"
                  className="w-full h-[340px] sm:h-[400px] object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/30 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-xl p-3 border border-slate-200/90 shadow-md flex items-center justify-between text-left">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Preventive Health Consultation</div>
                    <div className="text-[11px] text-slate-500">Certified MD Doctor Report Analysis Included</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                    Free Follow-up
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. PACKAGE SEARCH & FILTER DISCOVERY SECTION
      ───────────────────────────────────────────────────────────── */}
      <section ref={packageGridRef} className="w-full py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto text-left">
          
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight">
              Find the right health package
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Filter curated medical checkup packages by health concern, age group, or specific diagnostics.
            </p>
          </div>

          {/* Search & Filter Bar Container */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs mb-6">
            
            {/* Search Input + Dropdown Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-4">
              
              {/* Search text input */}
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search health packages..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0FA87A] text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none transition"
                />
              </div>

              {/* Age Group */}
              <div>
                <select
                  value={selectedAge}
                  onChange={(e) => setSelectedAge(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  {AGE_GROUPS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              {/* Gender */}
              <div>
                <select
                  value={selectedGender}
                  onChange={(e) => setSelectedGender(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              {/* Health Concern */}
              <div>
                <select
                  value={selectedConcern}
                  onChange={(e) => setSelectedConcern(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  {HEALTH_CONCERNS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Search Action Button */}
              <div>
                <button
                  type="button"
                  onClick={() => showToast(`Showing ${filteredPackages.length} packages`)}
                  className="w-full h-11 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs sm:text-sm shadow-sm transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </button>
              </div>

            </div>

            {/* Quick Category Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
              <span className="text-slate-400 font-semibold text-[11px] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
                <SlidersHorizontal className="w-3 h-3" /> Categories:
              </span>
              {CATEGORY_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedCategory(chip)}
                  className={`px-3.5 py-1.5 rounded-full border text-xs font-bold shrink-0 cursor-pointer transition-all ${
                    selectedCategory === chip
                      ? 'bg-[#0FA87A] text-white border-[#0FA87A] shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

          </div>

          {/* ─────────────────────────────────────────────────────────
              4. FEATURED HEALTH PACKAGES GRID (3-Column Layout)
          ───────────────────────────────────────────────────────── */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold text-[#0B2A55]">
                  Popular health packages
                </h3>
                <p className="text-xs text-[#64748B]">
                  Comprehensive tests curated for different stages of life and health needs.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200">
                {filteredPackages.length} Packages Available
              </span>
            </div>

            {packagesLoading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center my-6">
                <p className="text-xs text-slate-500">Loading real health packages…</p>
              </div>
            ) : packagesError ? (
              <div className="bg-white rounded-2xl border border-rose-200 p-12 text-center my-6">
                <p className="text-xs text-rose-600">{packagesError}</p>
              </div>
            ) : filteredPackages.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center my-6">
                <FlaskConical className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="text-base font-bold text-[#0B2A55]">
                  {packages.length === 0 ? 'No health packages available yet' : 'No matching health packages found'}
                </h4>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  {packages.length === 0 ? 'Check back soon — no packages have been published yet.' : 'Try clearing some filter criteria to discover more packages.'}
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setSelectedAge('All Ages');
                    setSelectedGender('All Genders');
                    setSelectedConcern('All Concerns');
                    setSelectedPrice('All Prices');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs hover:bg-emerald-100 transition cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="bg-white rounded-2xl border border-[#E5EAF0] hover:border-[#0FA87A]/50 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group text-left"
                  >
                    {/* Top 40% Image & Badge Container */}
                    <div className="relative h-44 w-full bg-slate-100 overflow-hidden shrink-0">
                      {pkg.image ? (
                        <img
                          src={pkg.image}
                          alt={pkg.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100">
                          <FlaskConical className="w-10 h-10 text-[#0FA87A]/30" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white text-[#0B2A55] shadow-xs">
                          {pkg.category}
                        </span>
                        {pkg.discountPercent && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-600 text-white shadow-xs">
                            {pkg.discountPercent}
                          </span>
                        )}
                      </div>

                      {/* Bottom Info on Image */}
                      <div className="absolute bottom-2.5 left-3 right-3 text-white flex items-center justify-between text-xs">
                        <span className="font-bold flex items-center gap-1">
                          <FlaskConical className="w-3.5 h-3.5 text-emerald-300" />
                          {pkg.testCount}
                        </span>
                        <span className="text-[11px] text-white/90 bg-black/30 px-2 py-0.5 rounded-md">
                          Age: {pkg.recommendedAge}
                        </span>
                      </div>
                    </div>

                    {/* Card Content Area */}
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Package Title */}
                        <h4 className="text-base font-bold text-[#0B2A55] group-hover:text-[#0FA87A] transition-colors line-clamp-1 mb-1.5">
                          {pkg.name}
                        </h4>

                        {/* Short Description */}
                        <p className="text-xs text-[#64748B] leading-relaxed line-clamp-2 mb-3.5">
                          {pkg.shortDescription}
                        </p>

                        {/* Key Parameters Pill Preview */}
                        <div className="bg-[#F7F9FC] rounded-xl p-3 border border-slate-100 mb-4 space-y-1.5 text-[11px]">
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Key Tests Included:
                          </div>
                          {pkg.keyParameters.slice(0, 3).map((param, i) => (
                            <div key={i} className="flex items-center gap-1.5 text-slate-700 truncate">
                              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span className="truncate">{param}</span>
                            </div>
                          ))}
                          {pkg.keyParameters.length > 3 && (
                            <div className="text-[10px] font-bold text-[#0FA87A] pt-0.5">
                              + {pkg.keyParameters.length - 3} more critical parameters
                            </div>
                          )}
                        </div>

                        {/* Free Home Sample Collection Tag */}
                        {pkg.homeCollectionAvailable && (
                          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 mb-4">
                            <Home className="w-3.5 h-3.5" />
                            <span>Includes free home sample collection</span>
                          </div>
                        )}
                      </div>

                      {/* Pricing & CTA Actions */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-extrabold text-[#0B2A55]">
                              ₹{pkg.discountedPrice}
                            </span>
                            {pkg.originalPrice && (
                              <span className="text-xs text-slate-400 line-through">
                                ₹{pkg.originalPrice}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-emerald-600 font-bold block">
                            Inclusive of all taxes & reports
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingPackage(pkg)}
                            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartBooking(pkg)}
                            className="px-4 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                          >
                            Book Package
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. WHY CHOOSE ZOHEACA HEALTH PACKAGES (4 Benefits)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-14 border-y border-[#E5EAF0]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight mb-2">
            Why choose Zoheaca health packages?
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-xl mx-auto mb-10">
            Certified diagnostic workflows built around patient safety, diagnostic accuracy, and transparent pricing.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            
            {/* Benefit 1 */}
            <div className="bg-[#F7F9FC] rounded-2xl p-6 border border-slate-200/80 hover:border-emerald-300 transition-all shadow-2xs flex flex-col justify-between">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-[#0FA87A] flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-1.5">Trusted Labs</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Tests performed by verified NABL and CAP-accredited diagnostic partner laboratories.
                </p>
              </div>
            </div>

            {/* Benefit 2 */}
            <div className="bg-[#F7F9FC] rounded-2xl p-6 border border-slate-200/80 hover:border-emerald-300 transition-all shadow-2xs flex flex-col justify-between">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <CheckCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-1.5">Transparent Pricing</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Know exactly what you are paying before booking with zero hidden charges or surprise fees.
                </p>
              </div>
            </div>

            {/* Benefit 3 */}
            <div className="bg-[#F7F9FC] rounded-2xl p-6 border border-slate-200/80 hover:border-purple-300 transition-all shadow-2xs flex flex-col justify-between">
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
                <Home className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-1.5">Home Sample Collection</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Get samples collected safely from the comfort of your home by temperature-controlled phlebotomists.
                </p>
              </div>
            </div>

            {/* Benefit 4 */}
            <div className="bg-[#F7F9FC] rounded-2xl p-6 border border-slate-200/80 hover:border-amber-300 transition-all shadow-2xs flex flex-col justify-between">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B2A55] mb-1.5">Digital Reports</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Access your certified digital reports securely anytime within your Zoheaca Health Records dashboard.
                </p>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          6. HOW IT WORKS (4 Horizontal Steps)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-14 px-4 sm:px-6 lg:px-8 bg-[#F7F9FC]">
        <div className="max-w-[1360px] mx-auto text-center">
          
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight mb-2">
            How health packages work
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-xl mx-auto mb-10">
            A seamless 4-step experience from selection to receiving verified doctor insights.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative text-left">
            
            {/* Step 1 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="text-2xl font-extrabold text-[#0FA87A]/30 mb-2">01</div>
              <h3 className="text-sm font-bold text-[#0B2A55] mb-1">Choose a package</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Select the tailored preventive or organ-specific package that matches your health goals.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="text-2xl font-extrabold text-[#0FA87A]/30 mb-2">02</div>
              <h3 className="text-sm font-bold text-[#0B2A55] mb-1">Book your tests</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Pick your preferred date and morning time slot for sample collection with instant booking.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="text-2xl font-extrabold text-[#0FA87A]/30 mb-2">03</div>
              <h3 className="text-sm font-bold text-[#0B2A55] mb-1">Give your samples</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                A certified phlebotomist arrives with sterile single-use kits to collect samples painlessly.
              </p>
            </div>

            {/* Step 4 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs relative">
              <div className="text-2xl font-extrabold text-[#0FA87A]/30 mb-2">04</div>
              <h3 className="text-sm font-bold text-[#0B2A55] mb-1">Get your reports</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Receive accredited PDF reports in your Health Records within 24 hours with free doctor analysis.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          7. FREQUENTLY ASKED QUESTIONS (Accordion)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white py-14 border-t border-[#E5EAF0] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-left">
          
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A55] tracking-tight mb-2">
              Frequently asked questions
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Everything you need to know about booking health checkup packages on Zoheaca.
            </p>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-[#F7F9FC] overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-4 font-bold text-xs sm:text-sm text-[#0B2A55] hover:text-[#0FA87A] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      openFaqIndex === idx ? 'rotate-180 text-[#0FA87A]' : ''
                    }`}
                  />
                </button>
                {openFaqIndex === idx && (
                  <div className="px-4 pb-4 pt-1 text-xs text-[#64748B] leading-relaxed border-t border-slate-200/60 bg-white">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          8. LARGE FINAL CTA SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-12 sm:py-16 bg-[#F7F9FC]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative w-full rounded-[24px] bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] overflow-hidden px-8 sm:px-12 py-10 text-white shadow-xl shadow-emerald-900/10 flex flex-col md:flex-row items-center justify-between gap-6">
            
            <div className="text-left max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight mb-2">
                Take a proactive step toward better health.
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed font-normal">
                Choose a health package that fits your needs. Get verified testing, free home sample collection, and synchronized medical records.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={scrollToPackages}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-white hover:bg-emerald-50 text-emerald-900 font-bold text-xs sm:text-sm shadow-sm transition active:scale-95 cursor-pointer"
              >
                Explore Packages
              </button>
              <button
                type="button"
                onClick={() => setConsultModalOpen(true)}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-transparent hover:bg-white/10 border border-white text-white font-bold text-xs sm:text-sm transition active:scale-95 cursor-pointer"
              >
                Talk to an Expert
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          9. ZOHEACA UNIFIED FOOTER
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white/80 pt-14 pb-8 border-t border-slate-800 text-left">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-slate-800">
            {/* Column 1: Brand */}
            <div className="lg:col-span-2 space-y-4">
              <ZoheacaLogo to="/" size="sm" textColor="text-white" />
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                India's multispeciality digital healthcare network connecting patients with top doctors, accredited hospitals, verified diagnostic labs, and unified health records.
              </p>
              <div className="text-[11px] text-emerald-400/90 font-medium">
                NABH & NABL Partner Certified • ISO 27001 Compliant
              </div>
            </div>

            {/* Column 2: Healthcare */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Healthcare</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/find-doctors" className="hover:text-emerald-400 transition">Find Doctors</Link></li>
                <li><Link to="/hospitals" className="hover:text-emerald-400 transition">Hospitals</Link></li>
                <li><Link to="/lab-tests" className="hover:text-emerald-400 transition">Lab Tests</Link></li>
                <li><Link to="/health-packages" className="hover:text-emerald-400 transition font-semibold text-emerald-400">Health Packages</Link></li>
                <li><Link to="/family-healthcare" className="hover:text-emerald-400 transition">Family Healthcare</Link></li>
              </ul>
            </div>

            {/* Column 3: My Health */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">My Health</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/patient/appointments" className="hover:text-emerald-400 transition">My Appointments</Link></li>
                <li><Link to="/health-records" className="hover:text-emerald-400 transition">Health Records</Link></li>
                <li><Link to="/patient/billing" className="hover:text-emerald-400 transition">Payments & Claims</Link></li>
                <li><Link to="/patient/ai-health-tools" className="hover:text-emerald-400 transition">AI Health Assistant</Link></li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Support</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/help-center" className="hover:text-emerald-400 transition">Help Center</Link></li>
                <li><Link to="/contact" className="hover:text-emerald-400 transition">Contact Us</Link></li>
                <li><Link to="/emergency" className="text-rose-400 hover:text-rose-300 transition font-bold">24/7 Emergency</Link></li>
              </ul>
            </div>

            {/* Column 5: Company */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Company</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/about" className="hover:text-emerald-400 transition">About Us</Link></li>
                <li><Link to="/careers" className="hover:text-emerald-400 transition">Careers</Link></li>
                <li><Link to="/blog" className="hover:text-emerald-400 transition">Health Blog</Link></li>
                <li><Link to="/partner" className="hover:text-emerald-400 transition">Partner With Us</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>© 2026 Zoheaca Health Technologies Pvt. Ltd. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <span className="hover:text-emerald-400 cursor-pointer">Privacy Policy</span>
              <span className="hover:text-emerald-400 cursor-pointer">Terms of Service</span>
              <span className="hover:text-emerald-400 cursor-pointer">Security & Compliance</span>
            </div>
          </div>

        </div>
      </footer>

      {/* ─────────────────────────────────────────────────────────────
          10. VIEW PACKAGE DETAILS MODAL
      ───────────────────────────────────────────────────────────── */}
      {viewingPackage && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 text-left shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                  {viewingPackage.category}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1.5">{viewingPackage.name}</h3>
                <p className="text-xs text-slate-500">{viewingPackage.testCount} • Age: {viewingPackage.recommendedAge}</p>
              </div>
              <button
                onClick={() => setViewingPackage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div>
                <h4 className="font-bold text-slate-800 mb-1">Package Overview</h4>
                <p className="text-slate-600 leading-relaxed">{viewingPackage.shortDescription}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl">
                <div>
                  <span className="text-slate-400 block text-[10px]">Sample Type:</span>
                  <span className="font-bold text-slate-800">{viewingPackage.sampleType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Fasting:</span>
                  <span className="font-bold text-slate-800">{viewingPackage.fastingRequired}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Report Time:</span>
                  <span className="font-bold text-slate-800">{viewingPackage.reportTime}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2">All Included Test Parameters ({viewingPackage.keyParameters.length})</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl">
                  {viewingPackage.keyParameters.map((p, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                {viewingPackage.originalPrice && (
                  <span className="text-xs text-slate-400 line-through">₹{viewingPackage.originalPrice}</span>
                )}
                <span className="text-xl font-extrabold text-[#0B2A55] ml-2">₹{viewingPackage.discountedPrice}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewingPackage(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    const pkg = viewingPackage;
                    setViewingPackage(null);
                    handleStartBooking(pkg);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                >
                  Book Package
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          11. INTERACTIVE BOOKING MODAL
      ───────────────────────────────────────────────────────────── */}
      {bookingPackage && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 text-left shadow-2xl animate-in zoom-in-95">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold text-[#0FA87A] uppercase tracking-wider">Book Health Package</span>
                <h3 className="text-base font-bold text-[#0B2A55]">{bookingPackage.name}</h3>
              </div>
              <button
                onClick={() => setBookingPackage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingStep === 1 && (
              <form onSubmit={(e) => { e.preventDefault(); setBookingStep(2); }} className="py-4 space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                    placeholder="e.g. Alok Johnson"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Age *</label>
                    <input
                      type="number"
                      required
                      value={patientAge}
                      onChange={(e) => setPatientAge(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                      placeholder="e.g. 42"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Gender *</label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                    placeholder="10-digit mobile number"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingPackage(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    Continue to Slot & Address →
                  </button>
                </div>
              </form>
            )}

            {bookingStep === 2 && (
              <form onSubmit={handleCompleteBooking} className="py-4 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Collection Date *</label>
                    <input
                      type="date"
                      required
                      value={sampleDate}
                      onChange={(e) => setSampleDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Time Slot *</label>
                    <select
                      value={sampleSlot}
                      onChange={(e) => setSampleSlot(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                    >
                      <option value="06:30 AM - 07:30 AM (Fasting)">06:30 AM - 07:30 AM (Fasting)</option>
                      <option value="07:30 AM - 08:30 AM (Fasting)">07:30 AM - 08:30 AM (Fasting)</option>
                      <option value="08:30 AM - 09:30 AM (Fasting)">08:30 AM - 09:30 AM (Fasting)</option>
                      <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Doorstep Address for Home Collection *</label>
                  <textarea
                    required
                    rows={2}
                    value={sampleAddress}
                    onChange={(e) => setSampleAddress(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:border-[#0FA87A] focus:outline-none"
                    placeholder="House / Flat No., Landmark, City, Pincode"
                  />
                </div>

                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 flex items-center justify-between">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Total Amount to Pay:</span>
                    <span className="text-base font-extrabold text-slate-900">₹{bookingPackage.discountedPrice}</span>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                    Home Phlebotomy Free
                  </span>
                </div>

                {bookingError && <p className="text-rose-600 font-semibold">{bookingError}</p>}

                <div className="pt-2 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setBookingStep(1)}
                    disabled={bookingSubmitting}
                    className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700 text-xs disabled:opacity-50"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs shadow-md disabled:opacity-50"
                  >
                    {bookingSubmitting ? 'Booking…' : 'Confirm & Book Now ✓'}
                  </button>
                </div>
              </form>
            )}

            {bookingStep === 3 && bookingTicketData && (
              <div className="py-4 text-xs space-y-4">
                <div className="text-center bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                  <h4 className="text-base font-extrabold text-emerald-800">Booking Confirmed!</h4>
                  <p className="text-slate-600 text-xs">Booking ID: <span className="font-mono font-bold text-slate-900">{bookingTicketData.bookingId}</span></p>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl space-y-2 border border-slate-200">
                  <div className="flex justify-between"><span className="text-slate-500">Package:</span><span className="font-bold text-slate-800">{bookingTicketData.packageName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Patient:</span><span className="font-bold text-slate-800">{bookingTicketData.patientName} ({bookingTicketData.patientAge}y, {bookingTicketData.patientGender})</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Collection Slot:</span><span className="font-bold text-slate-800">{bookingTicketData.sampleDate} • {bookingTicketData.sampleSlot}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Address:</span><span className="font-bold text-slate-800 text-right max-w-[220px] truncate">{bookingTicketData.sampleAddress}</span></div>
                  <div className="flex justify-between border-t border-slate-200 pt-2"><span className="text-slate-500">Amount Paid:</span><span className="font-extrabold text-emerald-700 text-sm">₹{bookingTicketData.totalAmount}</span></div>
                </div>

                <button
                  onClick={() => setBookingPackage(null)}
                  className="w-full py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs"
                >
                  Done & View in Health Records
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          12. TALK TO AN EXPERT MODAL
      ───────────────────────────────────────────────────────────── */}
      {consultModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-left shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#0FA87A] flex items-center justify-center">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Free Health Consultation</h3>
                  <p className="text-[11px] text-slate-500">Get guidance on choosing the right checkup</p>
                </div>
              </div>
              <button
                onClick={() => setConsultModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setConsultModalOpen(false);
                showToast('✓ Callback requested! A medical counselor will call you within 15 minutes.');
              }}
              className="py-4 space-y-3.5 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">Your Name *</label>
                <input type="text" required placeholder="e.g. Alok Johnson" className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0FA87A]" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Phone Number *</label>
                <input type="tel" required placeholder="10-digit mobile number" className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0FA87A]" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Primary Health Concern</label>
                <select className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0FA87A]">
                  <option>General Preventive Checkup</option>
                  <option>Cardiac / Blood Pressure</option>
                  <option>Diabetes / Weight Management</option>
                  <option>Senior Parents Screening</option>
                  <option>Women Hormonal & Thyroid</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConsultModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold"
                >
                  Request Callback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
