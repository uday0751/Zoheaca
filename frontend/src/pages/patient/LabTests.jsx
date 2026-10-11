import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import MoreDropdown from '../../components/navbar/MoreDropdown';
import ZoheacaLogo, { ZoheacaLogoMark } from '../../components/brand/ZoheacaLogo';
import { listLabCatalog, createLabBooking, listMyLabBookings } from '../../api/labs';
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
  ArrowRight,
  Filter,
  CheckCircle,
  ExternalLink,
  Info,
  Pill,
  HeartPulse,
  Microscope,
  FileText,
  Home,
  Download,
  QrCode,
  Sparkle,
  Plus,
  Users,
  Activity,
  CreditCard,
  CheckCheck,
  Printer,
  ChevronUp,
  HelpCircle,
  Bot,
  MessageSquare
} from 'lucide-react';

// ── 1. COMPREHENSIVE DIAGNOSTIC LAB TESTS & HEALTH PACKAGES DATA ──
// LabTestCatalog/LabBooking (Prisma) only carry name/category/price/
// home-collection flag/turnaround hours per test, and id/patient/org/
// mode/status/scheduledAt per booking — no rating, review, accreditation,
// distance, discount, sample-type, or clinical-parameter data exists
// anywhere in the schema. adaptCatalogTest() maps a real catalog row onto
// every field this page's JSX already reads, with an honest, non-
// fabricated value (never a fake number/name) wherever the real model
// has nothing to offer.
function adaptCatalogTest(t) {
  const price = Number(t.price) || 0;
  return {
    id: t.id,
    name: t.name,
    category: t.category || 'General',
    sampleType: '',
    preparation: 'No preparation instructions on file — confirm with the lab when booking.',
    fastingHours: 0,
    isFastingRequired: false,
    reportTime: t.turnaroundHours ? `${t.turnaroundHours}h` : 'Not specified',
    reportHours: t.turnaroundHours ?? null,
    originalPrice: price,
    discountedPrice: price,
    discountPercent: 0,
    homeCollectionAvailable: Boolean(t.homeCollectionAvailable),
    homeCollectionFee: 0,
    labName: t.organization?.name || 'Zoheaca partner lab',
    labLogo: '\uD83E\uDDEA',
    accreditation: [],
    rating: 0,
    reviewsCount: 0,
    hasRating: false,
    distanceText: '',
    distanceKm: null,
    labAddress: [t.organization?.city, t.organization?.state].filter(Boolean).join(', ') || 'Address not listed',
    popular: false,
    shortDescription: `${t.name} offered by ${t.organization?.name || 'a Zoheaca partner lab'}.`,
    includedParameters: [],
  };
}

export default function LabTests() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  // ── Real catalog + booking data ──
  const [tests, setTests] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);
  const [myBookings, setMyBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState(null);

  const loadBookings = () => {
    setBookingsLoading(true);
    setBookingsError(null);
    listMyLabBookings()
      .then((data) => setMyBookings(data || []))
      .catch((err) => {
        setBookingsError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setMyBookings([]);
      })
      .finally(() => setBookingsLoading(false));
  };

  useEffect(() => {
    setCatalogLoading(true);
    setCatalogError(null);
    listLabCatalog({ limit: 100 })
      .then((data) => setTests((data.tests || []).map(adaptCatalogTest)))
      .catch((err) => {
        setCatalogError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setTests([]);
      })
      .finally(() => setCatalogLoading(false));
    loadBookings();
  }, []);

  // ── Tab state: "Book Tests" vs "My Lab Tests" ──
  const [activeMainTab, setActiveMainTab] = useState('browse'); // 'browse' | 'my-tests'
  const [myTestsSubTab, setMyTestsSubTab] = useState('upcoming'); // 'upcoming' | 'completed' | 'cancelled'

  // ── Search & Filter States ──
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('Bhopal, Madhya Pradesh');
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All Tests');

  // Sidebar Filter States
  const [filterTestType, setFilterTestType] = useState('all'); // all | blood | urine | imaging
  const [filterCollection, setFilterCollection] = useState('all'); // all | home | lab
  const [filterPrice, setFilterPrice] = useState('all'); // all | under500 | 500-1000 | 1000-2500 | 2500plus
  const [filterReportTime, setFilterReportTime] = useState('all'); // all | sameDay | 24h | 48h
  const [filterRating, setFilterRating] = useState('all'); // all | 4.5 | 4.0
  const [filterAvailability, setFilterAvailability] = useState('all'); // all | today | tomorrow
  const [sortBy, setSortBy] = useState('recommended'); // recommended | price-asc | price-desc | rating | fastest

  // Mobile Filter & Navigation Drawers
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMoreExpanded, setMobileMoreExpanded] = useState(false);

  // ── Modals & Booking Flow ──
  const [detailsModalTest, setDetailsModalTest] = useState(null);
  
  // Interactive Multi-Step Booking Modal State
  const [bookingTest, setBookingTest] = useState(null);
  const [bookingStep, setBookingStep] = useState(1); // 1: Patient, 2: Collection & Time, 3: Address & Details, 4: Summary & Pay, 5: Ticket
  // No dependent/family-member linking model exists yet (Phase 2) — every
  // booking is for the signed-in patient themselves.
  const selfMember = { id: 'self', name: user?.name ? `${user.name} (Myself)` : 'Myself', phone: user?.phone || '' };
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSubmitError, setBookingSubmitError] = useState('');

  const [collectionMethod, setCollectionMethod] = useState('home'); // 'home' | 'lab'
  const [selectedDate, setSelectedDate] = useState('2026-08-28');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('08:00 AM – 09:00 AM');
  
  // Patient details / Address
  const [addressLine, setAddressLine] = useState('Flat 402, Royal Palms, Arera Colony');
  const [addressCity, setAddressCity] = useState('Bhopal');
  const [addressPincode, setAddressPincode] = useState('462016');
  const [addressLandmark, setAddressLandmark] = useState('Near 10 No. Market');
  const [contactPhone, setContactPhone] = useState('9820011122');
  
  // Payment
  const [confirmedBookingData, setConfirmedBookingData] = useState(null);

  // Interactive Medical Report Viewer Modal
  const [viewingReport, setViewingReport] = useState(null);
  const [aiExplanationVisible, setAiExplanationVisible] = useState(false);

  // Real category pills, derived from whatever categories the fetched
  // catalog actually has — never a fixed fabricated taxonomy.
  const categoryOptions = useMemo(() => {
    const distinct = [...new Set(tests.map((t) => t.category).filter(Boolean))];
    return ['All Tests', ...distinct];
  }, [tests]);

  // ── FILTERING & SORTING LOGIC ──
  // No sampleType or rating field exists on the real catalog — the
  // corresponding sidebar controls are left in place but have nothing to
  // filter on, so they're intentionally no-ops rather than excluding
  // every result on a fabricated comparison.
  const filteredTests = useMemo(() => {
    return tests.filter((test) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = test.name.toLowerCase().includes(q);
        const matchCat = test.category.toLowerCase().includes(q);
        const matchLab = test.labName.toLowerCase().includes(q);
        if (!matchName && !matchCat && !matchLab) return false;
      }

      if (selectedCategory !== 'All Tests' && test.category !== selectedCategory) return false;
      if (filterCollection === 'home' && !test.homeCollectionAvailable) return false;

      if (filterPrice === 'under500' && test.discountedPrice >= 500) return false;
      if (filterPrice === '500-1000' && (test.discountedPrice < 500 || test.discountedPrice > 1000)) return false;
      if (filterPrice === '1000-2500' && (test.discountedPrice < 1000 || test.discountedPrice > 2500)) return false;
      if (filterPrice === '2500plus' && test.discountedPrice <= 2500) return false;

      if (test.reportHours != null) {
        if (filterReportTime === 'sameDay' && test.reportHours > 12) return false;
        if (filterReportTime === '24h' && test.reportHours > 24) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return a.discountedPrice - b.discountedPrice;
      if (sortBy === 'price-desc') return b.discountedPrice - a.discountedPrice;
      if (sortBy === 'fastest') return (a.reportHours ?? Infinity) - (b.reportHours ?? Infinity);
      return 0;
    });
  }, [
    tests,
    searchTerm,
    selectedCategory,
    filterCollection,
    filterPrice,
    filterReportTime,
    sortBy
  ]);

  const activeFiltersCount =
    (searchTerm ? 1 : 0) +
    (selectedCategory !== 'All Tests' ? 1 : 0) +
    (filterTestType !== 'all' ? 1 : 0) +
    (filterCollection !== 'all' ? 1 : 0) +
    (filterPrice !== 'all' ? 1 : 0) +
    (filterReportTime !== 'all' ? 1 : 0) +
    (filterRating !== 'all' ? 1 : 0) +
    (filterAvailability !== 'all' ? 1 : 0);

  const resetAllFilters = () => {
    setSearchTerm('');
    setSelectedCategory('All Tests');
    setFilterTestType('all');
    setFilterCollection('all');
    setFilterPrice('all');
    setFilterReportTime('all');
    setFilterRating('all');
    setFilterAvailability('all');
    setSortBy('recommended');
  };

  // Start Booking Flow
  const handleOpenBooking = (test, e) => {
    e?.stopPropagation();
    setBookingTest(test);
    setBookingStep(1);
    setConfirmedBookingData(null);
    setDetailsModalTest(null);
  };

  // Create the real booking. There's no online-payment integration for
  // lab bookings yet (same honest "pay in person" limitation already
  // established for PaymentsBilling.jsx) — this only ever creates a real
  // pending booking, never a fake "Paid & Verified" confirmation.
  const handleConfirmPayment = async () => {
    setBookingSubmitError('');
    setBookingSubmitting(true);
    try {
      let scheduledAt = null;
      const startTime = (selectedTimeSlot || '').split('–')[0]?.trim();
      if (selectedDate && startTime) {
        const parsed = new Date(`${selectedDate} ${startTime}`);
        if (!Number.isNaN(parsed.getTime())) scheduledAt = parsed.toISOString();
      }
      const booking = await createLabBooking({
        testId: bookingTest.id,
        mode: collectionMethod === 'home' ? 'home' : 'in_lab',
        scheduledAt,
      });
      setConfirmedBookingData(booking);
      loadBookings();
      setBookingStep(5); // Show Ticket
    } catch (err) {
      setBookingSubmitError(err.response?.data?.message || 'Could not create this booking. Please try again.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col antialiased">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Zoheaca Futuristic Green Theme)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar
        activePage="lab-tests"
        theme="green"
        onBookAppointment={() => tests[0] && handleOpenBooking(tests[0])}
      />

      {/* Quick Switcher: Catalog vs My Lab Tests */}
      <div className="w-full bg-[#f4fbf8] border-b border-emerald-100/80 py-2.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveMainTab('browse')}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer ${
                activeMainTab === 'browse'
                  ? 'bg-[#0FA87A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0FA87A] hover:bg-emerald-50'
              }`}
            >
              Browse Catalog
            </button>
            <button
              onClick={() => setActiveMainTab('my-tests')}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMainTab === 'my-tests'
                  ? 'bg-[#0FA87A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0FA87A] hover:bg-emerald-50'
              }`}
            >
              <span>My Booked Tests</span>
              {myBookings.length > 0 && (
                <span className={`w-4 h-4 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                  activeMainTab === 'my-tests' ? 'bg-white text-[#0FA87A]' : 'bg-emerald-100 text-[#076648]'
                }`}>
                  {myBookings.length}
                </span>
              )}
            </button>
          </div>
          <button
            onClick={() => tests[0] && handleOpenBooking(tests[0])}
            disabled={!tests.length}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#0FA87A] hover:text-[#0c8e66] hover:underline cursor-pointer disabled:opacity-50"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Book Sample Collection</span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. MAIN TAB CONTROLLER: BROWSE TESTS vs MY LAB TESTS
      ───────────────────────────────────────────────────────────── */}
      {activeMainTab === 'my-tests' ? (
        /* ═════════════════════════════════════════════════════════════
           SECTION 13: "MY LAB TESTS" PATIENT ACCOUNT VIEW
        ═════════════════════════════════════════════════════════════ */
        <main className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 text-left">
          
          {/* Breadcrumb & Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-6">
            <div>
              <button
                onClick={() => setActiveMainTab('browse')}
                className="text-xs font-bold text-[#0FA87A] hover:underline flex items-center gap-1 mb-1 cursor-pointer"
              >
                <span>← Back to Lab Tests Catalog</span>
              </button>
              <h1 className="text-2xl font-extrabold text-[#0B2854]">
                My Lab Tests & Diagnostics
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Track sample collections, check report delivery status, and view verified digital reports.
              </p>
            </div>

            {/* Sub-tabs: Upcoming, Completed, Cancelled */}
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto text-xs font-bold">
              {['upcoming', 'completed', 'cancelled'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setMyTestsSubTab(tab)}
                  className={`px-4 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                    myTestsSubTab === tab
                      ? 'bg-white text-[#0B2854] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Bookings List by SubTab — real LabBooking rows, filtered by
              real LabBookingStatus (pending/scheduled/collected group
              under "upcoming"; completed/cancelled map 1:1). */}
          {bookingsLoading ? (
            <p className="text-xs text-slate-500 py-8 text-center">Loading your bookings…</p>
          ) : bookingsError ? (
            <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-xs max-w-4xl">
              <p className="text-xs text-rose-600">{bookingsError}</p>
            </div>
          ) : (
          <div className="space-y-4 max-w-4xl">
            {myBookings
              .filter((b) => {
                if (myTestsSubTab === 'upcoming') return ['pending', 'scheduled', 'collected'].includes(b.status);
                return b.status === myTestsSubTab;
              })
              .map((booking) => (
                <div
                  key={booking.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col md:flex-row items-start justify-between gap-5"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-[#0FA87A] bg-emerald-50 px-2.5 py-0.5 rounded-md">
                        {booking.id.slice(0, 8)}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full capitalize ${
                          booking.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : booking.status === 'cancelled'
                            ? 'bg-slate-100 text-slate-600 border border-slate-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        ● {booking.status}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#0B2854]">
                      {booking.test?.name}
                    </h3>

                    <p className="text-xs text-slate-500 font-medium">
                      Diagnostic Lab: <span className="font-semibold text-slate-800">{booking.organization?.name}</span>
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-600">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Price</span>
                        <span className="font-bold text-slate-800">₹{Number(booking.test?.price) || 0}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Scheduled</span>
                        <span className="font-bold text-slate-800">
                          {booking.scheduledAt ? new Date(booking.scheduledAt).toLocaleString() : 'Not scheduled yet'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase">Collection Mode</span>
                        <span className="font-bold text-slate-800">{booking.mode === 'home' ? 'Home Collection' : 'Lab Visit'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Right */}
                  <div className="flex flex-col sm:flex-row md:flex-col gap-2 w-full md:w-44 shrink-0 justify-end md:self-center">
                    {booking.resultAvailableAt || booking.resultDocumentId ? (
                      <button
                        onClick={() => setViewingReport(booking)}
                        className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Report</span>
                      </button>
                    ) : booking.status === 'completed' ? (
                      <p className="text-[11px] text-slate-400 text-center">Results not entered yet.</p>
                    ) : (
                      <button
                        onClick={() => setViewingReport(booking)}
                        className="w-full py-2 px-3 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

            {myBookings.filter((b) => {
              if (myTestsSubTab === 'upcoming') return ['pending', 'scheduled', 'collected'].includes(b.status);
              return b.status === myTestsSubTab;
            }).length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <FlaskConical className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#0B2854] mb-1">
                  No {myTestsSubTab} lab tests found
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Browse our diagnostic catalog to schedule a home collection or lab visit.
                </p>
                <button
                  onClick={() => setActiveMainTab('browse')}
                  className="px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Browse Lab Tests
                </button>
              </div>
            )}
          </div>
          )}

        </main>
      ) : (
        /* ═════════════════════════════════════════════════════════════
           SECTION 1 & 2: HERO, SEARCH, QUICK CATEGORIES & POPULAR TESTS
        ═════════════════════════════════════════════════════════════ */
        <>
          {/* ─────────────────────────────────────────────────────────
              HERO / SEARCH SECTION
          ───────────────────────────────────────────────────────── */}
          <section className="w-full bg-white pt-9 pb-8 px-4 sm:px-6 lg:px-8 border-b border-[#E5EAF0]">
            <div className="max-w-[1360px] mx-auto text-left">
              
              {/* Headings */}
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-[#0FA87A] text-xs font-semibold mb-3">
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Book Diagnostic Tests</span>
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B2854] tracking-tight">
                  Book Lab Tests
                </h1>
                <p className="text-sm sm:text-base text-[#64748B] font-normal mt-1.5 mb-7">
                  Find reliable diagnostic tests, compare prices and book sample collection at a time that works for you.
                </p>
              </div>

              {/* Large Unified Search Bar */}
              <div className="w-full bg-white rounded-2xl border border-[#D9E2EC] shadow-md hover:shadow-lg transition-shadow p-2.5 sm:p-3 flex flex-col lg:flex-row items-center gap-3">
                
                {/* Input 1: Search test, package or condition */}
                <div className="relative flex-1 w-full flex items-center px-3.5 py-2.5 border-b lg:border-b-0 lg:border-r border-slate-200">
                  <Search className="w-5 h-5 text-[#0FA87A] mr-3 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search for a test, health package or condition (e.g. CBC, Thyroid, Vitamin D, Diabetes)..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full text-sm font-medium text-[#0B2854] placeholder-slate-400 bg-transparent focus:outline-none"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="text-slate-400 hover:text-slate-600 p-1 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Input 2: Location Selector */}
                <div className="relative w-full lg:w-[280px] px-3.5 py-2.5 border-b lg:border-b-0 lg:border-r border-slate-200">
                  <button
                    type="button"
                    onClick={() => setLocationDropdownOpen(!locationDropdownOpen)}
                    className="w-full flex items-center justify-between text-sm font-medium text-[#0B2854] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <MapPin className="w-4.5 h-4.5 text-[#0FA87A] shrink-0" />
                      <span className="truncate font-semibold text-slate-800">{selectedLocation}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${locationDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {locationDropdownOpen && (
                    <div className="absolute left-0 right-0 top-14 z-40 bg-white border border-slate-200 rounded-xl shadow-xl p-2 text-xs animate-in fade-in zoom-in-95">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 py-1 mb-1">
                        Select Location
                      </div>
                      {['Bhopal, Madhya Pradesh', 'Indore, Madhya Pradesh', 'Delhi NCR, India', 'Mumbai, Maharashtra', 'Bengaluru, Karnataka'].map((city) => (
                        <button
                          key={city}
                          onClick={() => {
                            setSelectedLocation(city);
                            setLocationDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between hover:bg-emerald-50 cursor-pointer ${
                            selectedLocation === city ? 'bg-emerald-50 text-[#0FA87A] font-bold' : 'text-slate-700'
                          }`}
                        >
                          <span>{city}</span>
                          {selectedLocation === city && <Check className="w-3.5 h-3.5 text-[#0FA87A]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Primary CTA Search Button */}
                <button
                  type="button"
                  className="w-full lg:w-auto px-8 h-12 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all shrink-0 cursor-pointer flex items-center justify-center gap-2 active:scale-95"
                >
                  <Search className="w-4 h-4" />
                  <span>Search Tests</span>
                </button>

              </div>

              {/* Quick Categories Horizontal Strip */}
              <div className="flex items-center gap-2 mt-5 overflow-x-auto pb-2 scrollbar-none text-xs">
                <span className="text-slate-400 font-semibold text-[11px] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3" /> Categories:
                </span>
                {categoryOptions.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold shrink-0 cursor-pointer transition-all ${
                      selectedCategory === cat
                        ? 'bg-[#082B55] text-white border-[#082B55] shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

            </div>
          </section>



          {/* ─────────────────────────────────────────────────────────
              SECTION 3 & 4: TWO-COLUMN DISCOVERY LAYOUT & TEST RESULTS
          ───────────────────────────────────────────────────────── */}
          <main className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            
            {/* Mobile Filter Trigger Button */}
            <div className="lg:hidden flex items-center justify-between mb-4 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
              <div>
                <span className="text-xs text-slate-500">Showing</span>
                <span className="text-sm font-bold text-[#0B2854] ml-1.5">{filteredTests.length} Diagnostic Tests</span>
              </div>
              <button
                onClick={() => setMobileFilterOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0FA87A] text-white text-xs font-bold shadow-xs cursor-pointer hover:bg-[#0c8e66] transition-colors"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filters {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ''}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* ══════════════════════════════════════════════════════
                  LEFT STICKY FILTER PANEL (Desktop)
              ══════════════════════════════════════════════════════ */}
              <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 space-y-6 text-left">
                  
                  {/* Filter Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-[#0FA87A]" />
                      <h3 className="text-sm font-bold text-[#0B2854] uppercase tracking-wider">
                        Filter Tests
                      </h3>
                      {activeFiltersCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#0FA87A] text-[10px] font-bold">
                          {activeFiltersCount}
                        </span>
                      )}
                    </div>
                    {activeFiltersCount > 0 && (
                      <button
                        onClick={resetAllFilters}
                        className="text-xs text-[#0FA87A] font-bold hover:underline cursor-pointer"
                      >
                        Reset All
                      </button>
                    )}
                  </div>

                  {/* 1. Collection Mode */}
                  <div>
                    <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                      Collection Method
                    </h4>
                    <div className="space-y-2">
                      {[
                        { id: 'all', label: 'All Modes' },
                        { id: 'home', label: 'Home Collection Available' },
                        { id: 'lab', label: 'Lab Visit' }
                      ].map((item) => (
                        <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]">
                          <input
                            type="radio"
                            name="filterCollection"
                            checked={filterCollection === item.id}
                            onChange={() => setFilterCollection(item.id)}
                            className="w-4 h-4 text-[#0FA87A] accent-[#0FA87A]"
                          />
                          <span className={filterCollection === item.id ? 'font-bold text-[#0B2854]' : ''}>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 2. Sample Type */}
                  <div className="pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                      Sample Type
                    </h4>
                    <div className="space-y-2">
                      {[
                        { id: 'all', label: 'All Sample Types' },
                        { id: 'blood', label: 'Blood Sample' },
                        { id: 'urine', label: 'Urine Sample' }
                      ].map((item) => (
                        <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]">
                          <input
                            type="radio"
                            name="filterTestType"
                            checked={filterTestType === item.id}
                            onChange={() => setFilterTestType(item.id)}
                            className="w-4 h-4 text-[#0FA87A] accent-[#0FA87A]"
                          />
                          <span className={filterTestType === item.id ? 'font-bold text-[#0B2854]' : ''}>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 3. Price Bracket */}
                  <div className="pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                      Price Range
                    </h4>
                    <div className="space-y-2">
                      {[
                        { id: 'all', label: 'All Prices' },
                        { id: 'under500', label: 'Under ₹500' },
                        { id: '500-1000', label: '₹500 – ₹1,000' },
                        { id: '1000-2500', label: '₹1,000 – ₹2,500' },
                        { id: '2500plus', label: '₹2,500+' }
                      ].map((item) => (
                        <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]">
                          <input
                            type="radio"
                            name="filterPrice"
                            checked={filterPrice === item.id}
                            onChange={() => setFilterPrice(item.id)}
                            className="w-4 h-4 text-[#0FA87A] accent-[#0FA87A]"
                          />
                          <span className={filterPrice === item.id ? 'font-bold text-[#0B2854]' : ''}>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 4. Report Delivery Turnaround */}
                  <div className="pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                      Report Turnaround Time
                    </h4>
                    <div className="space-y-2">
                      {[
                        { id: 'all', label: 'Any Delivery Time' },
                        { id: 'sameDay', label: 'Same Day Delivery' },
                        { id: '24h', label: 'Within 24 Hours' }
                      ].map((item) => (
                        <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]">
                          <input
                            type="radio"
                            name="filterReportTime"
                            checked={filterReportTime === item.id}
                            onChange={() => setFilterReportTime(item.id)}
                            className="w-4 h-4 text-[#0FA87A] accent-[#0FA87A]"
                          />
                          <span className={filterReportTime === item.id ? 'font-bold text-[#0B2854]' : ''}>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 5. Lab Rating */}
                  <div className="pt-3 border-t border-slate-100">
                    <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                      Diagnostic Lab Rating
                    </h4>
                    <div className="space-y-2">
                      {[
                        { id: 'all', label: 'All Ratings' },
                        { id: '4.5', label: '4.5+ Stars ★' },
                        { id: '4.0', label: '4.0+ Stars ★' }
                      ].map((item) => (
                        <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]">
                          <input
                            type="radio"
                            name="filterRating"
                            checked={filterRating === item.id}
                            onChange={() => setFilterRating(item.id)}
                            className="w-4 h-4 text-[#0FA87A] accent-[#0FA87A]"
                          />
                          <span className={filterRating === item.id ? 'font-bold text-[#0B2854]' : ''}>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Trust Badge Card */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 text-slate-600">
                    <p className="font-bold text-[#0B2854] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0FA87A]" />
                      <span>Zoheaca Diagnostic Promise</span>
                    </p>
                    <ul className="space-y-1.5 text-[11px] text-slate-500">
                      <li className="flex items-center gap-1.5">✓ 100% NABL Accredited Labs</li>
                      <li className="flex items-center gap-1.5">✓ Barcoded Sealed Vacutainers</li>
                      <li className="flex items-center gap-1.5">✓ Temperature Controlled Transport</li>
                      <li className="flex items-center gap-1.5">✓ Automatic Health Records Sync</li>
                    </ul>
                  </div>

                </div>
              </aside>

              {/* ══════════════════════════════════════════════════════
                  RIGHT TEST RESULTS LIST & CARDS (Section 4)
              ══════════════════════════════════════════════════════ */}
              <section className="lg:col-span-8 xl:col-span-9 space-y-5 text-left">
                
                {/* Result Header & Sort */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#0B2854] tracking-tight">
                      Available Diagnostic Tests
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                      Showing <span className="font-bold text-[#0B2854]">{filteredTests.length}</span> verified diagnostic test{filteredTests.length === 1 ? '' : 's'} in {selectedLocation}
                    </p>
                  </div>

                  {/* Sort Dropdown */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider hidden sm:inline">Sort:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0B2854] focus:outline-none focus:ring-2 focus:ring-[#0FA87A] shadow-xs cursor-pointer"
                    >
                      <option value="recommended">Recommended</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="rating">Highest Rated</option>
                      <option value="fastest">Fastest Report</option>
                    </select>
                  </div>
                </div>

                {/* Test Cards List */}
                {filteredTests.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
                    <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                      <FlaskConical className="w-7 h-7" />
                    </div>
                    <h3 className="text-lg font-bold text-[#0B2854] mb-1">
                      No tests match your criteria
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-5">
                      Try searching with a different test name, resetting price filters, or selecting All Tests.
                    </p>
                    <button
                      onClick={resetAllFilters}
                      className="px-5 py-2.5 rounded-xl bg-[#0FA87A] text-white font-bold text-xs shadow-xs hover:bg-[#0c8e66] transition-colors cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredTests.map((test) => (
                      <article
                        key={test.id}
                        className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0FA87A]/40 shadow-xs hover:shadow-md transition-all duration-250 p-4 sm:p-5 flex flex-col md:flex-row gap-5 items-start justify-between relative overflow-hidden text-left"
                      >
                        
                        {/* Main Info Left */}
                        <div className="flex-1 space-y-3">
                          
                          {/* Test Name, Lab, Rating & Distance */}
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="text-[11px] font-bold text-[#0FA87A] bg-emerald-50 px-2 py-0.5 rounded-md">
                                {test.category}
                              </span>
                              {test.discountPercent > 0 && (
                                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                  {test.discountPercent}% OFF
                                </span>
                              )}
                              {test.homeCollectionAvailable && (
                                <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                                  <Home className="w-3 h-3 text-[#0FA87A]" /> Home Collection
                                </span>
                              )}
                            </div>

                            <h3
                              onClick={() => setDetailsModalTest(test)}
                              className="text-base sm:text-lg font-bold text-[#0B2854] hover:text-[#0FA87A] cursor-pointer transition-colors leading-snug"
                            >
                              {test.name}
                            </h3>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium mt-1">
                              <span className="font-semibold text-slate-800 flex items-center gap-1">
                                <span>{test.labLogo}</span>
                                <span>{test.labName}</span>
                              </span>
                            </div>
                          </div>

                          {/* Short Description */}
                          <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed line-clamp-2">
                            {test.shortDescription}
                          </p>

                          {/* Test Attributes Strip */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                            <div>
                              <span className="text-[10px] text-slate-400 block uppercase">Category</span>
                              <span className="font-semibold text-slate-800">{test.category}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block uppercase">Home Collection</span>
                              <span className="font-semibold text-slate-800">{test.homeCollectionAvailable ? 'Available' : 'Not available'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-400 block uppercase">Report Delivery</span>
                              <span className="font-semibold text-emerald-700">{test.reportTime}</span>
                            </div>
                          </div>

                        </div>

                        {/* Price & Booking Actions Right */}
                        <div className="w-full md:w-56 flex flex-row md:flex-col justify-between items-center md:items-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 md:border-l md:pl-5 border-slate-100 shrink-0 self-stretch">
                          
                          {/* Price Tag */}
                          <div className="text-left md:text-right">
                            <span className="text-[10px] text-slate-400 block uppercase font-semibold">Test Price</span>
                            <div className="flex items-baseline md:justify-end gap-1.5">
                              <span className="text-2xl font-extrabold text-[#0B2854]">
                                ₹{test.discountedPrice}
                              </span>
                            </div>
                            {test.homeCollectionAvailable && (
                              <span className="text-[11px] text-emerald-600 font-semibold block">
                                Home Collection Available
                              </span>
                            )}
                          </div>

                          {/* Buttons */}
                          <div className="flex flex-col gap-2 w-auto sm:w-full md:w-full">
                            <button
                              type="button"
                              onClick={(e) => handleOpenBooking(test, e)}
                              className="w-full py-2.5 px-4 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              <span>Book Test</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailsModalTest(test)}
                              className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
                            >
                              View Details
                            </button>
                          </div>

                        </div>

                      </article>
                    ))}
                  </div>
                )}

              </section>

            </div>
          </main>
        </>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION 5: TEST DETAILS MODAL / SLIDE-IN
      ───────────────────────────────────────────────────────────── */}
      {detailsModalTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto text-left">
            
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white rounded-t-2xl flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">
                    {detailsModalTest.category}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                  {detailsModalTest.name}
                </h3>
                <p className="text-xs text-emerald-100/90 mt-1">
                  Offered by {detailsModalTest.labName}
                </p>
              </div>

              <button
                onClick={() => setDetailsModalTest(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6 text-xs sm:text-sm">
              
              {/* About Test */}
              <div>
                <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wider mb-1.5">
                  About This Test
                </h4>
                <p className="text-slate-600 leading-relaxed">
                  {detailsModalTest.shortDescription}
                </p>
              </div>

              {/* Key Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Report Delivery</span>
                  <span className="font-bold text-emerald-600">{detailsModalTest.reportTime}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Home Collection</span>
                  <span className="font-bold text-[#0FA87A]">{detailsModalTest.homeCollectionAvailable ? 'Available' : 'Not available'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Category</span>
                  <span className="font-bold text-slate-800">{detailsModalTest.category}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400">
                Detailed test parameters and preparation instructions aren't listed for this test yet — confirm with the lab when booking.
              </p>

              {/* Price */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100 flex justify-between text-sm font-extrabold text-[#0B2854]">
                <span>Test Price</span>
                <span className="text-base text-[#0FA87A]">₹{detailsModalTest.discountedPrice}</span>
              </div>

              {/* Lab Details */}
              <div className="text-xs text-slate-500">
                <p className="font-semibold text-slate-700">{detailsModalTest.labName}</p>
                <p>{detailsModalTest.labAddress}</p>
              </div>

            </div>

            {/* Modal Actions */}
            <div className="p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 rounded-b-2xl">
              <button
                type="button"
                onClick={() => setDetailsModalTest(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleOpenBooking(detailsModalTest)}
                className="px-6 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span>Book This Test (₹{detailsModalTest.discountedPrice})</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION 6 TO 12: MULTI-STEP INTERACTIVE BOOKING MODAL
      ───────────────────────────────────────────────────────────── */}
      {bookingTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">
            
            {/* Modal Progress Header */}
            <div className="p-5 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white rounded-t-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">
                  Step {bookingStep} of 4 • Lab Test Booking
                </span>
                <h3 className="text-base font-bold text-white truncate max-w-sm">
                  {bookingTest.name}
                </h3>
              </div>
              <button
                onClick={() => setBookingTest(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Fasting Warning Banner if Applicable */}
            {bookingTest.isFastingRequired && bookingStep < 5 && (
              <div className="p-3 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Fasting Required:</strong> Please do not eat for 8–10 hours before sample collection. Water is allowed.
                </span>
              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                STEP 1: SELECT PATIENT
            ══════════════════════════════════════════════════════════ */}
            {bookingStep === 1 && (
              <div className="p-6 space-y-5 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-[#0B2854] mb-1">
                    Who is this test for?
                  </h4>
                  <p className="text-slate-500">
                    Booking on behalf of a family member isn't supported yet — this test will be booked under your own account.
                  </p>
                </div>

                <div className="p-3 rounded-xl border border-[#0FA87A] bg-emerald-50/70 shadow-xs flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs bg-[#0FA87A] text-white">
                    {(selfMember.name || '?').charAt(0)}
                  </div>
                  <p className="font-bold text-slate-800 text-xs sm:text-sm">{selfMember.name}</p>
                </div>

                {/* Footer Action */}
                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setBookingStep(2)}
                    className="px-6 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <span>Continue to Collection</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                STEP 2: COLLECTION METHOD & DATE/TIME
            ══════════════════════════════════════════════════════════ */}
            {bookingStep === 2 && (
              <div className="p-6 space-y-5 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-[#0B2854] mb-1">
                    How would you like to provide the sample?
                  </h4>
                  <p className="text-slate-500">
                    Choose doorstep sample collection by a certified phlebotomist or walk-in to the diagnostic center.
                  </p>
                </div>

                {/* Two Large Selectable Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setCollectionMethod('home')}
                    className={`p-4 rounded-xl border cursor-pointer transition-all text-left ${
                      collectionMethod === 'home'
                        ? 'border-[#0FA87A] bg-emerald-50/80 shadow-xs ring-2 ring-[#0FA87A]/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Home className="w-5 h-5 text-[#0FA87A]" />
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                        FREE
                      </span>
                    </div>
                    <p className="font-bold text-[#0B2854] text-xs sm:text-sm">Home Collection</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Certified phlebotomist visits your selected location in Bhopal.
                    </p>
                  </div>

                  <div
                    onClick={() => setCollectionMethod('lab')}
                    className={`p-4 rounded-xl border cursor-pointer transition-all text-left ${
                      collectionMethod === 'lab'
                        ? 'border-[#0FA87A] bg-emerald-50/80 shadow-xs ring-2 ring-[#0FA87A]/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Building2 className="w-5 h-5 text-[#0FA87A]" />
                    </div>
                    <p className="font-bold text-[#0B2854] text-xs sm:text-sm">Lab Visit</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Visit {bookingTest.labName} and provide sample during OPD hours.
                    </p>
                  </div>
                </div>

                {/* Date Selector */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Choose Collection Date
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {[
                      { date: '2026-08-28', label: 'Today', sub: '28 Aug' },
                      { date: '2026-08-29', label: 'Tomorrow', sub: '29 Aug' },
                      { date: '2026-08-30', label: 'Sunday', sub: '30 Aug' },
                      { date: '2026-08-31', label: 'Monday', sub: '31 Aug' },
                      { date: '2026-09-01', label: 'Tuesday', sub: '01 Sep' }
                    ].map((d) => (
                      <button
                        key={d.date}
                        type="button"
                        onClick={() => setSelectedDate(d.date)}
                        className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                          selectedDate === d.date
                            ? 'bg-[#0FA87A] text-white border-[#0FA87A] shadow-xs'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-xs font-bold block">{d.label}</span>
                        <span className="text-[10px] opacity-80">{d.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time Slots */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Choose Time Slot
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      '07:00 AM – 08:00 AM',
                      '08:00 AM – 09:00 AM',
                      '09:00 AM – 10:00 AM',
                      '10:00 AM – 11:00 AM',
                      '11:00 AM – 12:00 PM',
                      '04:00 PM – 05:00 PM'
                    ].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedTimeSlot(slot)}
                        className={`p-2 rounded-xl border text-center text-xs font-semibold transition-all cursor-pointer ${
                          selectedTimeSlot === slot
                            ? 'bg-emerald-50 border-[#0FA87A] text-[#0FA87A] font-bold'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setBookingStep(1)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingStep(3)}
                    className="px-6 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <span>Continue to Address</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                STEP 3: PATIENT ADDRESS & CONTACT DETAILS
            ══════════════════════════════════════════════════════════ */}
            {bookingStep === 3 && (
              <div className="p-6 space-y-4 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-[#0B2854] mb-1">
                    {collectionMethod === 'home' ? 'Sample Collection Address' : 'Patient Contact Info'}
                  </h4>
                  <p className="text-slate-500">
                    Phlebotomist will arrive with barcoded sealed equipment at this location.
                  </p>
                </div>

                {collectionMethod === 'home' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Flat, House No, Apartment / Building *</label>
                      <input
                        type="text"
                        required
                        value={addressLine}
                        onChange={(e) => setAddressLine(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">City</label>
                        <input
                          type="text"
                          value={addressCity}
                          onChange={(e) => setAddressCity(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Pincode *</label>
                        <input
                          type="text"
                          value={addressPincode}
                          onChange={(e) => setAddressPincode(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Landmark</label>
                      <input
                        type="text"
                        placeholder="Near market / hospital"
                        value={addressLandmark}
                        onChange={(e) => setAddressLandmark(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Contact Mobile Number *</label>
                      <input
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="font-bold text-[#0B2854]">Lab Walk-In Address:</p>
                    <p className="text-slate-700">{bookingTest.labName}</p>
                    <p className="text-slate-500">{bookingTest.labAddress}</p>
                    <p className="text-emerald-700 font-semibold pt-1">OPD Timings: Mon–Sun 07:00 AM – 08:00 PM</p>
                  </div>
                )}

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setBookingStep(2)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingStep(4)}
                    className="px-6 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Review & Pay</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                STEP 4: SUMMARY & PAYMENT
            ══════════════════════════════════════════════════════════ */}
            {bookingStep === 4 && (
              <div className="p-6 space-y-4 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-[#0B2854] mb-1">
                    Booking Summary & Payment
                  </h4>
                  <p className="text-slate-500">
                    Review booking specifications and complete secure order confirmation.
                  </p>
                </div>

                {/* Summary Card */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>Test Name:</span>
                    <span>{bookingTest.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Patient:</span>
                    <span className="font-semibold">{familyMembers.find((m) => m.id === selectedPatientId)?.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Mode:</span>
                    <span className="font-semibold">{collectionMethod === 'home' ? 'Home Sample Collection' : 'Lab Visit'}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Scheduled Time:</span>
                    <span className="font-semibold">{selectedDate} | {selectedTimeSlot}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Diagnostic Lab:</span>
                    <span className="font-semibold">{bookingTest.labName}</span>
                  </div>
                  
                  {/* Price */}
                  <div className="pt-2 border-t border-slate-200 space-y-1">
                    <div className="flex justify-between text-base font-extrabold text-[#0B2854] pt-1">
                      <span>Test Price:</span>
                      <span className="text-[#0FA87A]">₹{bookingTest.discountedPrice}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Selection */}
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-800">
                  Online payment isn't available for lab bookings yet — you'll pay the lab directly (cash, UPI, or card) at the time of sample collection.
                </div>

                {bookingSubmitError && (
                  <p className="text-xs text-rose-600 font-medium">{bookingSubmitError}</p>
                )}

                {/* Confirm Button */}
                <div className="pt-3 border-t border-slate-100 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setBookingStep(3)}
                    disabled={bookingSubmitting}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold disabled:opacity-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmPayment}
                    disabled={bookingSubmitting}
                    className="px-8 py-3 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold shadow-md hover:shadow-lg flex items-center gap-2 active:scale-95 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <CheckCheck className="w-4 h-4" />
                    <span>{bookingSubmitting ? 'Booking…' : `Confirm Booking (₹${bookingTest.discountedPrice})`}</span>
                  </button>
                </div>

              </div>
            )}

            {/* ══════════════════════════════════════════════════════════
                STEP 5: DIGITAL LAB TEST BOOKING TICKET (Section 12)
            ══════════════════════════════════════════════════════════ */}
            {bookingStep === 5 && confirmedBookingData && (
              <div className="p-6 text-center space-y-5">
                
                {/* Success Animation & Header */}
                <div className="space-y-1">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2 animate-in zoom-in">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-extrabold text-[#0B2854]">
                    Test Booking Requested
                  </h3>
                  <p className="text-xs text-slate-500">
                    Your booking is pending confirmation from the lab. You'll be notified once it's scheduled.
                  </p>
                </div>

                {/* Booking Summary */}
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-5 bg-gradient-to-b from-slate-50 to-white text-left space-y-4 shadow-sm relative">

                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#0FA87A] text-white flex items-center justify-center text-[10px] font-bold">
                        Z
                      </div>
                      <span className="font-extrabold text-[#0B2854] text-sm tracking-tight">Zoheaca Diagnostic Booking</span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#0FA87A] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      #{confirmedBookingData.id?.slice(0, 8)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Test</span>
                      <span className="font-bold text-slate-800">{confirmedBookingData.test?.name || bookingTest.name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Lab</span>
                      <span className="font-bold text-slate-800">{confirmedBookingData.organization?.name || bookingTest.labName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Requested Time</span>
                      <span className="font-bold text-slate-800">
                        {confirmedBookingData.scheduledAt ? new Date(confirmedBookingData.scheduledAt).toLocaleString() : 'To be confirmed'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Collection Mode</span>
                      <span className="font-bold text-emerald-700">{confirmedBookingData.mode === 'home' ? 'Home Collection' : 'Lab Visit'}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Status</span>
                      <span className="text-xs font-bold text-amber-700 capitalize">{confirmedBookingData.status}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Price (pay at collection)</span>
                      <span className="text-xs font-bold text-slate-800">₹{bookingTest?.discountedPrice ?? ''}</span>
                    </div>
                  </div>

                </div>

                {/* Ticket Buttons */}
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingTest(null);
                      setActiveMainTab('my-tests');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs cursor-pointer transition-colors"
                  >
                    Go to My Lab Tests
                  </button>
                </div>

              </div>
            )}

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION 15: INTERACTIVE MEDICAL DOCUMENT REPORT VIEWER
      ───────────────────────────────────────────────────────────── */}
      {viewingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">

            {/* Header Bar */}
            <div className="p-5 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white rounded-t-2xl flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-100" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">Booking Details</h3>
                  <span className="text-[10px] text-emerald-100">#{viewingReport.id?.slice(0, 8)}</span>
                </div>
              </div>
              <button
                onClick={() => setViewingReport(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 text-xs sm:text-sm bg-white">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Test</span>
                  <span className="font-bold text-slate-800">{viewingReport.test?.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Lab</span>
                  <span className="font-bold text-slate-800">{viewingReport.organization?.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Status</span>
                  <span className="font-bold text-slate-800 capitalize">{viewingReport.status}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Scheduled</span>
                  <span className="font-bold text-slate-800">
                    {viewingReport.scheduledAt ? new Date(viewingReport.scheduledAt).toLocaleString() : 'Not scheduled yet'}
                  </span>
                </div>
              </div>

              {/* Digital Lab Report Document Preview (If completed) */}
              {viewingReport.reportDocumentId ? (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-5 h-5 text-emerald-600" />
                      <div>
                        <p className="font-bold text-slate-800 text-xs">Verified Lab Report</p>
                        <p className="text-[10px] text-slate-500">PDF • Digitally Signed by Pathologist</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                      Ready
                    </span>
                  </div>

                  <a
                    href={`/api/pg/records/${viewingReport.reportDocumentId}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors block text-center"
                  >
                    <Download className="w-4 h-4 inline" />
                    <span>Download Signed Medical Report (PDF)</span>
                  </a>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Report results are currently being analyzed by the laboratory. You'll receive a WhatsApp and SMS update once certified.
                  </span>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MOBILE FILTER DRAWER
      ───────────────────────────────────────────────────────────── */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-sm ml-auto bg-white h-full overflow-y-auto p-6 flex flex-col justify-between text-left">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-[#0FA87A]" />
                  <h3 className="text-base font-bold text-[#0B2854]">
                    Filter Lab Tests
                  </h3>
                </div>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-5 text-xs">
                <div>
                  <h4 className="font-bold text-[#0B2854] mb-2 uppercase text-[11px]">Collection Mode</h4>
                  <div className="space-y-2">
                    {['all', 'home', 'lab'].map((c) => (
                      <label key={c} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="mColl"
                          checked={filterCollection === c}
                          onChange={() => setFilterCollection(c)}
                        />
                        <span className="capitalize">{c === 'all' ? 'All Modes' : c === 'home' ? 'Home Collection' : 'Lab Visit'}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-[#0B2854] mb-2 uppercase text-[11px]">Price Bracket</h4>
                  <div className="space-y-2">
                    {['all', 'under500', '500-1000', '1000-2500', '2500plus'].map((p) => (
                      <label key={p} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="mPrice"
                          checked={filterPrice === p}
                          onChange={() => setFilterPrice(p)}
                        />
                        <span>{p === 'all' ? 'All' : p}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex gap-2">
              <button
                onClick={resetAllFilters}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Reset
              </button>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold transition-colors"
              >
                Apply ({filteredTests.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          FOOTER (Consistent Brand Footer)
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-[#082B55] text-white/80 py-10 px-4 sm:px-6 lg:px-8 mt-auto border-t border-[#0D386B]">
        <div className="max-w-[1360px] mx-auto text-left grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 text-xs sm:text-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <ZoheacaLogoMark size="sm" />
              <span className="font-bold text-white text-base">Zoheaca Diagnostics</span>
            </div>
            <p className="text-white/70 text-xs leading-relaxed">
              Book diagnostic tests and lab sample collection through our partner network.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Popular Health Packages
            </h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><button onClick={() => setSelectedCategory('Full Body Checkups')} className="hover:text-white text-left">Comprehensive Full Body Screen</button></li>
              <li><button onClick={() => setSelectedCategory('Thyroid')} className="hover:text-white text-left">Thyroid Function Profile</button></li>
              <li><button onClick={() => setSelectedCategory('Diabetes')} className="hover:text-white text-left">HbA1c & Fasting Glucose</button></li>
              <li><button onClick={() => setSelectedCategory('Vitamins')} className="hover:text-white text-left">Vitamin D & B12 Health Check</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Diagnostic Labs
            </h4>
            <ul className="space-y-2 text-xs text-white/70">
              {[...new Set(tests.map((t) => t.labName).filter(Boolean))].slice(0, 4).map((name) => (
                <li key={name}><span className="hover:text-white">{name}</span></li>
              ))}
              {tests.length === 0 && <li className="text-white/40">No partner labs listed yet</li>}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Helpdesk & Safety
            </h4>
            <p className="text-xs text-white/70 mb-1">
              Sample Collection Queries: <span className="font-bold text-white">+91 (0755) 400-8888</span>
            </p>
            <p className="text-xs text-white/70 mb-3">
              Email: <span className="font-bold text-white">diagnostics@zoheaca.com</span>
            </p>
            <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
              ● 100% NABL Quality Certified
            </span>
          </div>
        </div>

        <div className="max-w-[1360px] mx-auto pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/60">
          <p>© 2026 Zoheaca Health Technologies Inc. All rights reserved.</p>
          <div className="flex gap-4 mt-2 sm:mt-0">
            <Link to="/" className="hover:text-white">Privacy Policy</Link>
            <Link to="/" className="hover:text-white">Terms of Service</Link>
            <Link to="/" className="hover:text-white">NABL Protocol</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
