import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import MoreDropdown from '../../components/navbar/MoreDropdown';
import ZoheacaLogo, { ZoheacaLogoMark } from '../../components/brand/ZoheacaLogo';
import { listOrganizations } from '../../api/organizations';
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
  Bed,
  Ambulance,
  Activity,
  AlertCircle,
  Share2,
  SlidersHorizontal,
  Compass,
  ArrowRight,
  Filter,
  CheckCircle,
  ExternalLink,
  Info,
  Layers,
  Map,
  BadgeCheck,
  Pill,
  HeartPulse,
  Syringe,
  Microscope,
  Baby,
  Brain,
  Bone,
  Eye,
  Crosshair,
  FileCheck2,
  PhoneCall
} from 'lucide-react';

// ── 1. REALISTIC & CURATED BHOPAL HOSPITALS DATA ──
// Real organizations, fetched from PostgreSQL (see useEffect below) and
// mapped into the shape this page's existing filter/sort/render logic
// already expects. Only fields that genuinely exist on the real
// Organization model are populated — everything else (rating, reviews,
// ICU/bed counts, accreditation, facility/insurance lists, photos, "key
// doctors") has no backing anywhere in Postgres and is left null/empty
// rather than fabricated. Real orgs are consistently much thinner than
// the previous mock data — that's honest, not a bug.
function toHospitalCardShape(org) {
  return {
    id: org._id || org.id,
    name: org.name,
    type: org.type === 'hospital' ? 'Hospital' : 'Clinic',
    category: org.type === 'hospital' ? 'Hospital' : 'Clinic',
    rating: null,
    reviewsCount: null,
    distanceKm: null,
    distanceText: null,
    area: org.city || '',
    city: org.city || '',
    state: org.state || '',
    pincode: '',
    fullAddress: org.address || [org.city, org.state, org.country].filter(Boolean).join(', '),
    bedsCount: org.bedCapacity || 0,
    icuBedsCount: null,
    doctorsCount: null,
    establishedYear: null,
    accreditation: [],
    isVerified: !!org.verified,
    isEmergency24x7: false,
    isICUAvailable: false,
    image: null,
    badgeText: org.verified ? 'Verified Facility' : '',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    shortDescription: '',
    specialities: Array.isArray(org.departments) ? org.departments : [],
    facilities: [],
    insuranceAccepted: [],
    emergencyPhone: '',
    opdTimings: '',
    consultationFee: null,
    keyDoctors: [],
  };
}

// ── 2. FILTER CONSTANTS ──
const SPECIALITIES_LIST = [
  'All Specialities',
  'Cardiology',
  'Neurology',
  'Oncology',
  'Orthopedics',
  'Nephrology',
  'Gastroenterology',
  'Pediatrics',
  'Pulmonology',
  'Urology',
  'General Surgery'
];

const HOSPITAL_TYPES = [
  'All Types',
  'Super-Speciality',
  'Multi-Speciality',
  'Government / Apex Institute',
  'Trust / Medical College'
];

const DISTANCE_OPTIONS = [
  { id: 'all', label: 'Any Distance', maxKm: 999 },
  { id: '2km', label: 'Within 2 km', maxKm: 2 },
  { id: '5km', label: 'Within 5 km', maxKm: 5 },
  { id: '10km', label: 'Within 10 km', maxKm: 10 }
];

const RATING_OPTIONS = [
  { id: 'all', label: 'All Ratings', minStar: 0 },
  { id: '4.8', label: '4.8 & Above ★', minStar: 4.8 },
  { id: '4.5', label: '4.5 & Above ★', minStar: 4.5 },
  { id: '4.0', label: '4.0 & Above ★', minStar: 4.0 }
];

const FACILITIES_LIST = [
  '24/7 Emergency',
  'ICU / Critical Care',
  'In-house Pharmacy',
  'Blood Bank',
  'Ambulance',
  'Cath Lab',
  '3T MRI & CT'
];

const INSURANCE_LIST = [
  'Ayushman Bharat (PMJAY)',
  'CGHS / ECHS',
  'Star Health',
  'HDFC ERGO',
  'Care Health Insurance',
  'ICICI Lombard',
  'Niva Bupa'
];

const SORT_OPTIONS = [
  { id: 'recommended', label: 'Sort by: Recommended' },
  { id: 'rating-desc', label: 'Highest Rated' },
  { id: 'distance-asc', label: 'Nearest First' },
  { id: 'beds-desc', label: 'Most Bed Capacity' }
];

const CITIES = [
  'Bhopal, Madhya Pradesh',
  'Indore, Madhya Pradesh',
  'Delhi NCR, India',
  'Mumbai, Maharashtra',
  'Bengaluru, Karnataka',
  'Hyderabad, Telangana',
  'Kolkata, West Bengal'
];

export default function Hospitals() {
  const navigate = useNavigate();

  // ── States ──
  const [mobileFilterDrawerOpen, setMobileFilterDrawerOpen] = useState(false);

  // Search & Location
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('Bhopal, Madhya Pradesh');
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const cityRef = useRef(null);

  // Filters
  const [selectedSpeciality, setSelectedSpeciality] = useState('All Specialities');
  const [selectedType, setSelectedType] = useState('All Types');
  const [selectedDistance, setSelectedDistance] = useState('all');
  const [selectedRating, setSelectedRating] = useState('all');
  const [selectedFacilities, setSelectedFacilities] = useState([]);
  const [selectedInsurances, setSelectedInsurances] = useState([]);
  const [only24x7Emergency, setOnly24x7Emergency] = useState(false);
  const [onlyICUAvailable, setOnlyICUAvailable] = useState(false);

  // Sorting
  const [selectedSort, setSelectedSort] = useState('recommended');
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const sortRef = useRef(null);

  // Modals
  const [viewHospitalModal, setViewHospitalModal] = useState(null);
  const [bookingHospital, setBookingHospital] = useState(null);
  const [bookingSpeciality, setBookingSpeciality] = useState('');
  const [bookingDate, setBookingDate] = useState('2026-08-27');
  const [bookingSlot, setBookingSlot] = useState('10:00 AM - 11:00 AM');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [consultType, setConsultType] = useState('OPD Consultation');
  const [bookingSuccessData, setBookingSuccessData] = useState(null);

  // Real organizations
  const [hospitals, setHospitals] = useState([]);
  const [hospitalsLoading, setHospitalsLoading] = useState(true);
  const [hospitalsError, setHospitalsError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setHospitalsLoading(true);
    setHospitalsError(null);
    listOrganizations({ limit: 100 })
      .then((res) => {
        if (cancelled) return;
        setHospitals((res.organizations || []).map(toHospitalCardShape));
      })
      .catch((err) => {
        if (cancelled) return;
        setHospitalsError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setHospitals([]);
      })
      .finally(() => { if (!cancelled) setHospitalsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (cityRef.current && !cityRef.current.contains(e.target)) {
        setCityDropdownOpen(false);
      }
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── FILTERING & SORTING LOGIC ──
  // Real organizations have none of the rating/distance/facility/insurance/
  // emergency/ICU data the old mock relied on — applying those filters
  // against always-empty real fields would silently zero out every result
  // the moment a user touched one (a trap, not a real "no matches"). Only
  // search, speciality (real departments, usually empty today), and type
  // (the real hospital/clinic enum) filter against real data; the rest are
  // left as inert controls until that data genuinely exists.
  const filteredHospitals = useMemo(() => {
    return hospitals.filter((hospital) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesName = hospital.name.toLowerCase().includes(q);
        const matchesArea = (hospital.area || '').toLowerCase().includes(q);
        const matchesAddress = (hospital.fullAddress || '').toLowerCase().includes(q);
        const matchesSpec = hospital.specialities.some((s) => s.toLowerCase().includes(q));
        if (!matchesName && !matchesArea && !matchesAddress && !matchesSpec) {
          return false;
        }
      }

      if (selectedSpeciality !== 'All Specialities' && !hospital.specialities.includes(selectedSpeciality)) {
        return false;
      }

      if (selectedType !== 'All Types') {
        if (selectedType === 'Super-Speciality' && hospital.type !== 'Hospital') return false;
        if (selectedType === 'Multi-Speciality' && hospital.type !== 'Hospital') return false;
        if (selectedType === 'Government / Apex Institute' && hospital.type !== 'Hospital') return false;
        if (selectedType === 'Trust / Medical College' && hospital.type !== 'Hospital') return false;
      }

      return true;
    }).sort((a, b) => {
      if (selectedSort === 'beds-desc') return (b.bedsCount || 0) - (a.bedsCount || 0);
      // No real rating/distance data to sort "recommended"/"rating"/
      // "distance" by — fall back to name so the order is at least stable.
      return a.name.localeCompare(b.name);
    });
  }, [
    hospitals,
    searchTerm,
    selectedSpeciality,
    selectedType,
    selectedSort
  ]);

  // Reset Filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSpeciality('All Specialities');
    setSelectedType('All Types');
    setSelectedDistance('all');
    setSelectedRating('all');
    setSelectedFacilities([]);
    setSelectedInsurances([]);
    setOnly24x7Emergency(false);
    setOnlyICUAvailable(false);
    setSelectedSort('recommended');
  };

  const activeFilterCount =
    (searchTerm ? 1 : 0) +
    (selectedSpeciality !== 'All Specialities' ? 1 : 0) +
    (selectedType !== 'All Types' ? 1 : 0) +
    (selectedDistance !== 'all' ? 1 : 0) +
    (selectedRating !== 'all' ? 1 : 0) +
    selectedFacilities.length +
    selectedInsurances.length +
    (only24x7Emergency ? 1 : 0) +
    (onlyICUAvailable ? 1 : 0);

  // Toggle Facility Checkbox
  const toggleFacility = (fac) => {
    setSelectedFacilities((prev) =>
      prev.includes(fac) ? prev.filter((item) => item !== fac) : [...prev, fac]
    );
  };

  // Toggle Insurance Checkbox
  const toggleInsurance = (ins) => {
    setSelectedInsurances((prev) =>
      prev.includes(ins) ? prev.filter((item) => item !== ins) : [...prev, ins]
    );
  };

  // Booking Handler
  const handleStartBooking = (hospital, e) => {
    e?.stopPropagation();
    setBookingHospital(hospital);
    setBookingSpeciality(hospital.specialities[0] || 'General Medicine');
    setBookingSuccessData(null);
  };

  // Booking a facility directly (pick any speciality/date/time slot,
  // no specific doctor) has no PostgreSQL equivalent — real appointments
  // are always booked against one doctor's specific open slot (see
  // FindDoctors.jsx, already wired to the real booking flow). Say so
  // honestly instead of fabricating a token number and a fake confirmation.
  const handleSubmitBooking = (e) => {
    e.preventDefault();
    setBookingSuccessData({ unsupported: true, hospitalName: bookingHospital?.name });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col antialiased">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR (Zoheaca Futuristic Green Theme)
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar
        activePage="hospitals"
        theme="green"
        onBookAppointment={() => hospitals[0] && handleStartBooking(hospitals[0])}
      />

      {/* ─────────────────────────────────────────────────────────────
          2. SPACIOUS HERO & SEARCH SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full bg-white pt-9 pb-8 px-4 sm:px-6 lg:px-8 border-b border-[#E5EAF0]">
        <div className="max-w-[1360px] mx-auto text-left">
          
          {/* Hero Headings */}
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#076648] text-xs font-semibold mb-3">
              <Building2 className="w-3.5 h-3.5 text-[#0FA87A]" />
              <span>Verified Hospital Discovery</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B2854] tracking-tight">
              Find the right hospital for you
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] font-normal mt-1.5 mb-7">
              Search hospitals, compare facilities, and book appointments with ease.
            </p>
          </div>

          {/* Large Horizontal Search Bar Container */}
          <div className="w-full bg-white rounded-2xl border border-[#D9E2EC] shadow-md hover:shadow-lg transition-shadow p-2.5 sm:p-3 flex flex-col lg:flex-row items-center gap-3">
            
            {/* Input 1: Search hospital, speciality or treatment */}
            <div className="relative flex-1 w-full flex items-center px-3.5 py-2.5 border-b lg:border-b-0 lg:border-r border-slate-200">
              <Search className="w-5 h-5 text-[#0FA87A] mr-3 shrink-0" />
              <input
                type="text"
                placeholder="Search hospital, speciality or treatment..."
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

            {/* Input 2: Location Selector Dropdown */}
            <div className="relative w-full lg:w-[280px] px-3.5 py-2.5 border-b lg:border-b-0 lg:border-r border-slate-200" ref={cityRef}>
              <button
                type="button"
                onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
                className="w-full flex items-center justify-between text-sm font-medium text-[#0B2854] cursor-pointer"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <MapPin className="w-4.5 h-4.5 text-[#0FA87A] shrink-0" />
                  <span className="truncate font-semibold text-slate-800">{selectedCity}</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${cityDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {cityDropdownOpen && (
                <div className="absolute left-0 right-0 top-14 z-40 bg-white border border-slate-200 rounded-xl shadow-xl p-2 text-xs animate-in fade-in zoom-in-95">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 py-1 mb-1">
                    Select Location
                  </div>
                  {CITIES.map((city) => (
                    <button
                      key={city}
                      onClick={() => {
                        setSelectedCity(city);
                        setCityDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between hover:bg-emerald-50/70 cursor-pointer transition-colors ${
                        selectedCity === city ? 'bg-emerald-50 text-[#0FA87A] font-bold' : 'text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{city}</span>
                      </div>
                      {selectedCity === city && <Check className="w-3.5 h-3.5 text-[#0FA87A]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input 3: Speciality Quick Filter */}
            <div className="w-full lg:w-[220px] px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 w-full">
                <Stethoscope className="w-4.5 h-4.5 text-[#0FA87A] shrink-0" />
                <select
                  value={selectedSpeciality}
                  onChange={(e) => setSelectedSpeciality(e.target.value)}
                  className="w-full text-sm font-medium text-[#0B2854] bg-transparent focus:outline-none cursor-pointer truncate"
                >
                  {SPECIALITIES_LIST.map((spec) => (
                    <option key={spec} value={spec} className="py-1">
                      {spec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Primary Search CTA Button */}
            <button
              type="button"
              className="w-full lg:w-auto px-8 h-12 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all shrink-0 cursor-pointer flex items-center justify-center gap-2 active:scale-95"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>

          </div>

          {/* Compact Filter Chips Under Search Bar */}
          <div className="flex items-center gap-2.5 mt-5 overflow-x-auto pb-2 scrollbar-none text-xs">
            <span className="text-slate-400 font-semibold text-[11px] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3" /> Quick Filter:
            </span>

            {/* Speciality Chip */}
            <div className="relative shrink-0">
              <select
                value={selectedSpeciality}
                onChange={(e) => setSelectedSpeciality(e.target.value)}
                className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer appearance-none pr-7 transition-colors ${
                  selectedSpeciality !== 'All Specialities'
                    ? 'bg-[#0FA87A] text-white border-[#0FA87A]'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <option value="All Specialities">Speciality: All</option>
                {SPECIALITIES_LIST.slice(1).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <ChevronDown className={`w-3 h-3 absolute right-2.5 top-2.5 pointer-events-none ${selectedSpeciality !== 'All Specialities' ? 'text-white' : 'text-slate-400'}`} />
            </div>

            {/* Hospital Type Chip */}
            <div className="relative shrink-0">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer appearance-none pr-7 transition-colors ${
                  selectedType !== 'All Types'
                    ? 'bg-[#0FA87A] text-white border-[#0FA87A]'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <option value="All Types">Hospital Type: All</option>
                {HOSPITAL_TYPES.slice(1).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <ChevronDown className={`w-3 h-3 absolute right-2.5 top-2.5 pointer-events-none ${selectedType !== 'All Types' ? 'text-white' : 'text-slate-400'}`} />
            </div>

            {/* Distance Chip */}
            <button
              onClick={() => setSelectedDistance(selectedDistance === '5km' ? 'all' : '5km')}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold shrink-0 cursor-pointer transition-colors flex items-center gap-1.5 ${
                selectedDistance === '5km'
                  ? 'bg-[#0FA87A] text-white border-[#0FA87A]'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <span>Distance &lt; 5 km</span>
              {selectedDistance === '5km' && <X className="w-3 h-3" />}
            </button>

            {/* Rating Chip */}
            <button
              onClick={() => setSelectedRating(selectedRating === '4.8' ? 'all' : '4.8')}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold shrink-0 cursor-pointer transition-colors flex items-center gap-1.5 ${
                selectedRating === '4.8'
                  ? 'bg-[#0FA87A] text-white border-[#0FA87A]'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span>4.8+ Stars</span>
              {selectedRating === '4.8' && <X className="w-3 h-3" />}
            </button>

            {/* Insurance Chip */}
            <button
              onClick={() => toggleInsurance('Ayushman Bharat (PMJAY)')}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold shrink-0 cursor-pointer transition-colors flex items-center gap-1.5 ${
                selectedInsurances.includes('Ayushman Bharat (PMJAY)')
                  ? 'bg-[#0FA87A] text-white border-[#0FA87A]'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#0FA87A]" />
              <span>Ayushman Bharat</span>
              {selectedInsurances.includes('Ayushman Bharat (PMJAY)') && <X className="w-3 h-3" />}
            </button>

            {/* 24/7 Emergency Chip */}
            <button
              onClick={() => setOnly24x7Emergency(!only24x7Emergency)}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold shrink-0 cursor-pointer transition-colors flex items-center gap-1.5 ${
                only24x7Emergency
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
              <span>24/7 Emergency Open</span>
              {only24x7Emergency && <X className="w-3 h-3" />}
            </button>

            {/* Clear All Reset */}
            {activeFilterCount > 0 && (
              <button
                onClick={handleResetFilters}
                className="px-3 py-1 text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline shrink-0 ml-auto cursor-pointer"
              >
                Reset All ({activeFilterCount})
              </button>
            )}
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. MAIN TWO-COLUMN HOSPITAL DISCOVERY AREA
      ───────────────────────────────────────────────────────────── */}
      <main className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Mobile Filter Drawer Button */}
        <div className="lg:hidden flex items-center justify-between mb-4 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <span className="text-xs text-slate-500">Showing</span>
            <span className="text-sm font-bold text-[#0B2854] ml-1.5">{filteredHospitals.length} Hospitals</span>
          </div>
          <button
            onClick={() => setMobileFilterDrawerOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ══════════════════════════════════════════════════════════
              LEFT: STICKY FILTER SIDEBAR (Desktop & Tablet)
          ══════════════════════════════════════════════════════════ */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 space-y-6 text-left">
              
              {/* Filter Sidebar Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#0FA87A]" />
                  <h3 className="text-sm font-bold text-[#0B2854] uppercase tracking-wider">
                    Filters
                  </h3>
                  {activeFilterCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#076648] text-[10px] font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                {activeFilterCount > 0 && (
                  <button
                    onClick={handleResetFilters}
                    className="text-xs text-[#0FA87A] font-bold hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* 1. Distance Filter */}
              <div>
                <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                  Distance
                </h4>
                <div className="space-y-2">
                  {DISTANCE_OPTIONS.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer group hover:text-[#0FA87A]"
                    >
                      <input
                        type="radio"
                        name="distance"
                        checked={selectedDistance === item.id}
                        onChange={() => setSelectedDistance(item.id)}
                        className="w-4 h-4 text-[#0FA87A] border-slate-300 focus:ring-[#0FA87A]"
                      />
                      <span className={selectedDistance === item.id ? 'font-bold text-[#0B2854]' : ''}>
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 2. Hospital Type Filter */}
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                  Hospital Type
                </h4>
                <div className="space-y-2">
                  {HOSPITAL_TYPES.map((type) => (
                    <label
                      key={type}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer group hover:text-[#0FA87A]"
                    >
                      <input
                        type="radio"
                        name="hospitalType"
                        checked={selectedType === type}
                        onChange={() => setSelectedType(type)}
                        className="w-4 h-4 text-[#0FA87A] border-slate-300 focus:ring-[#0FA87A]"
                      />
                      <span className={selectedType === type ? 'font-bold text-[#0B2854]' : ''}>
                        {type}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 3. Specialities Filter */}
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                  Specialities
                </h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                  {SPECIALITIES_LIST.map((spec) => (
                    <label
                      key={spec}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A] py-0.5"
                    >
                      <input
                        type="radio"
                        name="specialityFilter"
                        checked={selectedSpeciality === spec}
                        onChange={() => setSelectedSpeciality(spec)}
                        className="w-4 h-4 text-[#0FA87A] border-slate-300 focus:ring-[#0FA87A]"
                      />
                      <span className={selectedSpeciality === spec ? 'font-bold text-[#0B2854]' : ''}>
                        {spec}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 4. Facilities Checkboxes */}
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                  Facilities
                </h4>
                <div className="space-y-2">
                  {FACILITIES_LIST.map((fac) => (
                    <label
                      key={fac}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedFacilities.includes(fac)}
                        onChange={() => toggleFacility(fac)}
                        className="w-4 h-4 rounded text-[#0FA87A] border-slate-300 focus:ring-[#0FA87A]"
                      />
                      <span className={selectedFacilities.includes(fac) ? 'font-bold text-[#0B2854]' : ''}>
                        {fac}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 5. Rating Filter */}
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                  Rating
                </h4>
                <div className="space-y-2">
                  {RATING_OPTIONS.map((rat) => (
                    <label
                      key={rat.id}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]"
                    >
                      <input
                        type="radio"
                        name="ratingFilter"
                        checked={selectedRating === rat.id}
                        onChange={() => setSelectedRating(rat.id)}
                        className="w-4 h-4 text-[#0FA87A] border-slate-300 focus:ring-[#0FA87A]"
                      />
                      <span className={selectedRating === rat.id ? 'font-bold text-[#0B2854]' : ''}>
                        {rat.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 6. Insurance Accepted */}
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2.5">
                  Insurance Accepted
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                  {INSURANCE_LIST.map((ins) => (
                    <label
                      key={ins}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-[#0FA87A]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedInsurances.includes(ins)}
                        onChange={() => toggleInsurance(ins)}
                        className="w-4 h-4 rounded text-[#0FA87A] border-slate-300 focus:ring-[#0FA87A]"
                      />
                      <span className={selectedInsurances.includes(ins) ? 'font-bold text-[#0B2854]' : ''}>
                        {ins}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 24/7 Emergency Support Banner */}
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50/60 border border-emerald-100 text-left">
                <div className="flex items-center gap-2 text-[#0B2854] font-bold text-xs mb-1">
                  <PhoneCall className="w-4 h-4 text-[#0FA87A]" />
                  <span>24x7 Medical Helpline</span>
                </div>
                <p className="text-[11px] text-slate-600 mb-2">
                  Need immediate ambulance or ICU bed availability in Bhopal?
                </p>
                <a
                  href="tel:108"
                  className="inline-flex items-center justify-center w-full py-1.5 bg-[#0FA87A] text-white text-xs font-bold rounded-lg hover:bg-[#0c8e66] transition-colors"
                >
                  Dial 108 / (0755) 400-9999
                </a>
              </div>

            </div>
          </aside>

          {/* ══════════════════════════════════════════════════════════
              RIGHT: HOSPITAL DISCOVERY RESULTS LIST
          ══════════════════════════════════════════════════════════ */}
          <section className="lg:col-span-8 xl:col-span-9 space-y-5 text-left">
            
            {/* Header: Title, Result Count, Sort Dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2854] tracking-tight">
                  Hospitals in Bhopal
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                  Showing <span className="font-bold text-[#0B2854]">{filteredHospitals.length}</span> verified hospital{filteredHospitals.length === 1 ? '' : 's'} matching your criteria
                </p>
              </div>

              {/* Sort by Dropdown */}
              <div className="relative" ref={sortRef}>
                <button
                  type="button"
                  onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-[#0B2854] hover:bg-slate-50 cursor-pointer shadow-xs transition-colors"
                >
                  <span>{SORT_OPTIONS.find((s) => s.id === selectedSort)?.label}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${sortDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {sortDropdownOpen && (
                  <div className="absolute right-0 top-12 z-30 w-56 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 text-xs animate-in fade-in zoom-in-95">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          setSelectedSort(opt.id);
                          setSortDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between hover:bg-emerald-50 cursor-pointer transition-colors ${
                          selectedSort === opt.id ? 'bg-emerald-50 text-[#0FA87A] font-bold' : 'text-slate-700'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selectedSort === opt.id && <Check className="w-3.5 h-3.5 text-[#0FA87A]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Hospital Cards List */}
            {filteredHospitals.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
                <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                  <Building2 className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-[#0B2854] mb-1">
                  No hospitals match your criteria
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-5">
                  Try adjusting your distance radius, removing speciality filters, or clearing your search term.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-xs shadow-xs cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredHospitals.map((hospital) => (
                  <article
                    key={hospital.id}
                    className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-emerald-300/70 shadow-xs hover:shadow-lg transition-all duration-250 p-4 sm:p-5 flex flex-col md:flex-row gap-5 items-start relative overflow-hidden"
                  >
                    
                    {/* Left: Facility identity block */}
                    <div className="relative w-full md:w-56 lg:w-64 h-48 sm:h-52 md:h-auto md:self-stretch rounded-xl overflow-hidden shrink-0 bg-slate-100 flex flex-col items-center justify-center gap-2">
                      <Building2 className="w-10 h-10 text-slate-300" />
                      {hospital.isVerified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[10px] font-extrabold text-[#0B2854] shadow-xs border border-slate-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Verified</span>
                        </span>
                      )}
                      {hospital.bedsCount > 0 && (
                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5" />
                          <span>{hospital.bedsCount} beds</span>
                        </span>
                      )}
                    </div>

                    {/* Right: Hospital Comprehensive Information */}
                    <div className="flex-1 w-full flex flex-col justify-between space-y-3.5 text-left">
                      
                      {/* Top Row: Name, Verified Badge, Rating, Location */}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <h3
                            onClick={() => setViewHospitalModal(hospital)}
                            className="text-base sm:text-lg font-bold text-[#0B2854] hover:text-[#0FA87A] cursor-pointer transition-colors leading-snug"
                          >
                            {hospital.name}
                          </h3>
                          {hospital.isVerified && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#076648] text-[10px] font-extrabold border border-emerald-200 shrink-0">
                              <BadgeCheck className="w-3.5 h-3.5 fill-[#0FA87A] text-white" />
                              <span>Verified</span>
                            </span>
                          )}
                          {hospital.isEmergency24x7 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                              <span>24/7 Emergency</span>
                            </span>
                          )}
                        </div>

                        {/* Location Row */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                          {(hospital.area || hospital.city) && (
                            <span className="flex items-center gap-1 text-slate-700">
                              <MapPin className="w-3.5 h-3.5 text-[#0FA87A] shrink-0" />
                              <span>{[hospital.area, hospital.city].filter(Boolean).join(', ')}</span>
                            </span>
                          )}
                          {hospital.isVerified && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70 text-emerald-700 font-semibold">
                                <CheckCircle className="w-3.5 h-3.5" /> Verified
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Specialities Badges */}
                      <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Key Specialities
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {hospital.specialities.slice(0, 5).map((spec) => (
                            <span
                              key={spec}
                              className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium transition-colors"
                            >
                              {spec}
                            </span>
                          ))}
                          {hospital.specialities.length > 5 && (
                            <span className="px-2 py-1 rounded-lg bg-emerald-50 text-[#076648] text-[10px] font-bold">
                              +{hospital.specialities.length - 5} more
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom Actions Row: View Hospital & Book Appointment */}
                      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-end gap-3">
                        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                          <button
                            type="button"
                            onClick={() => setViewHospitalModal(hospital)}
                            className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold transition-colors cursor-pointer hover:border-emerald-300"
                          >
                            View Hospital
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleStartBooking(hospital, e)}
                            className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Book Appointment</span>
                          </button>
                        </div>
                      </div>

                    </div>

                  </article>
                ))}
              </div>
            )}

          </section>

        </div>
      </main>

      {/* ─────────────────────────────────────────────────────────────
          4. MOBILE FILTER DRAWER (When opened on mobile/small screen)
      ───────────────────────────────────────────────────────────── */}
      {mobileFilterDrawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-sm ml-auto bg-white h-full overflow-y-auto p-6 flex flex-col justify-between text-left">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-[#0FA87A]" />
                  <h3 className="text-base font-bold text-[#0B2854]">
                    Filter Hospitals
                  </h3>
                </div>
                <button
                  onClick={() => setMobileFilterDrawerOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Filters in Drawer */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2">
                    Distance
                  </h4>
                  <div className="space-y-2">
                    {DISTANCE_OPTIONS.map((item) => (
                      <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700">
                        <input
                          type="radio"
                          name="mobileDistance"
                          checked={selectedDistance === item.id}
                          onChange={() => setSelectedDistance(item.id)}
                          className="w-4 h-4 text-[#0FA87A]"
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2">
                    Hospital Type
                  </h4>
                  <div className="space-y-2">
                    {HOSPITAL_TYPES.map((type) => (
                      <label key={type} className="flex items-center gap-2.5 text-xs text-slate-700">
                        <input
                          type="radio"
                          name="mobileType"
                          checked={selectedType === type}
                          onChange={() => setSelectedType(type)}
                          className="w-4 h-4 text-[#0FA87A]"
                        />
                        <span>{type}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wide mb-2">
                    Facilities
                  </h4>
                  <div className="space-y-2">
                    {FACILITIES_LIST.map((fac) => (
                      <label key={fac} className="flex items-center gap-2.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={selectedFacilities.includes(fac)}
                          onChange={() => toggleFacility(fac)}
                          className="w-4 h-4 rounded text-[#0FA87A]"
                        />
                        <span>{fac}</span>
                      </label>
                    ))}
                  </div>
                </div>

              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-4 border-t border-slate-200 mt-6 flex gap-3">
              <button
                onClick={handleResetFilters}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </button>
              <button
                onClick={() => setMobileFilterDrawerOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-xs"
              >
                Apply ({filteredHospitals.length})
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          5. VIEW HOSPITAL DETAILS MODAL
      ───────────────────────────────────────────────────────────── */}
      {viewHospitalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto text-left">
            
            {/* Modal Header Banner */}
            <div className="relative w-full bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white p-5 sm:p-6">
              <button
                onClick={() => setViewHospitalModal(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-bold">
                  {viewHospitalModal.category}
                </span>
                {viewHospitalModal.isVerified && (
                  <span className="text-emerald-100 text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-white leading-tight">
                {viewHospitalModal.name}
              </h3>
              {viewHospitalModal.fullAddress && (
                <p className="text-xs text-emerald-100 mt-0.5">{viewHospitalModal.fullAddress}</p>
              )}
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5 text-xs sm:text-sm">

              {viewHospitalModal.bedsCount > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Bed Capacity</span>
                  <span className="text-base font-bold text-[#0B2854]">{viewHospitalModal.bedsCount}</span>
                </div>
              )}

              {viewHospitalModal.specialities.length > 0 ? (
                <div>
                  <h4 className="text-xs font-bold text-[#0B2854] uppercase tracking-wider mb-2">
                    Departments
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {viewHospitalModal.specialities.map((spec) => (
                      <div key={spec} className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-100 text-slate-700 text-xs font-medium flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0FA87A] shrink-0" />
                        <span className="truncate">{spec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-slate-400 text-xs">No department information on file yet.</p>
              )}

              <div className="pt-1">
                <Link
                  to="/find-doctors"
                  className="block w-full text-center py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold"
                >
                  Find a doctor at this facility
                </Link>
              </div>

            </div>

            {/* Modal Bottom Actions */}
            <div className="p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setViewHospitalModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const h = viewHospitalModal;
                  setViewHospitalModal(null);
                  handleStartBooking(h);
                }}
                className="px-6 py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Appointment</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          6. BOOK APPOINTMENT MODAL (Interactive Flow)
      ───────────────────────────────────────────────────────────── */}
      {bookingHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto text-left">
            
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white flex items-center justify-between rounded-t-2xl">
              <div>
                <span className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">
                  Schedule Hospital Visit
                </span>
                <h3 className="text-base font-bold text-white truncate max-w-xs">
                  {bookingHospital.name}
                </h3>
              </div>
              <button
                onClick={() => {
                  setBookingHospital(null);
                  setBookingSuccessData(null);
                }}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            {bookingSuccessData ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-50 text-[#0FA87A] flex items-center justify-center mx-auto mb-2">
                  <Calendar className="w-9 h-9" />
                </div>
                <h3 className="text-xl font-extrabold text-[#0B2854]">
                  Not supported yet
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Booking a facility directly isn't available — appointments are booked with a specific doctor's real open slot. Use <Link to="/find-doctors" className="font-semibold text-[#0FA87A] underline">Find Doctors</Link> to see {bookingSuccessData.hospitalName}'s real availability and book a real slot.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setBookingHospital(null);
                    setBookingSuccessData(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking} className="p-6 space-y-4 text-xs">
                
                {/* 1. Select Speciality / Department */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Select Speciality / Department
                  </label>
                  <select
                    value={bookingSpeciality}
                    onChange={(e) => setBookingSpeciality(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#0FA87A]"
                  >
                    {bookingHospital.specialities.map((spec) => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>

                {/* 2. Select Consultation Type */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Consultation Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {['OPD Consultation', 'Priority / Emergency', 'Diagnostic Check', 'Video Consult'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setConsultType(type)}
                        className={`p-2 rounded-lg border text-left font-semibold transition-colors cursor-pointer ${
                          consultType === type
                            ? 'bg-emerald-50 border-[#0FA87A] text-[#0FA87A]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Preferred Date & Time Slot */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Appointment Date
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#0FA87A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Time Slot
                    </label>
                    <select
                      value={bookingSlot}
                      onChange={(e) => setBookingSlot(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#0FA87A]"
                    >
                      <option value="09:00 AM - 10:00 AM">09:00 AM - 10:00 AM</option>
                      <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                      <option value="11:30 AM - 12:30 PM">11:30 AM - 12:30 PM</option>
                      <option value="02:00 PM - 03:00 PM">02:00 PM - 03:00 PM</option>
                      <option value="04:00 PM - 05:00 PM">04:00 PM - 05:00 PM</option>
                      <option value="06:00 PM - 07:00 PM">06:00 PM - 07:00 PM</option>
                    </select>
                  </div>
                </div>

                {/* 4. Patient Information */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Patient Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Johnson"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#0FA87A]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="10-digit mobile"
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#0FA87A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Patient Age
                      </label>
                      <input
                        type="number"
                        placeholder="Years"
                        value={patientAge}
                        onChange={(e) => setPatientAge(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#0FA87A]"
                      />
                    </div>
                  </div>
                </div>

                {/* Submit CTA */}
                <div className="pt-3">
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Confirm Hospital Appointment</span>
                  </button>
                  <p className="text-[10px] text-slate-400 text-center mt-2">
                    Instant confirmation • Zero booking fee • Free cancellation
                  </p>
                </div>

              </form>
            )}

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          7. FOOTER (Consistent Brand Footer)
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white/80 py-10 px-4 sm:px-6 lg:px-8 mt-auto border-t border-slate-800">
        <div className="max-w-[1360px] mx-auto text-left grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 text-xs sm:text-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <ZoheacaLogoMark size="sm" />
              <span className="font-bold text-white text-base">Zoheaca Healthcare</span>
            </div>
            <p className="text-white/70 text-xs leading-relaxed">
              Empowering patients across India to discover top accredited hospitals, compare bed capabilities, and book verified clinical appointments.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Hospital Search
            </h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><Link to="/hospitals" className="hover:text-white">Super-Speciality Hospitals in Bhopal</Link></li>
              <li><Link to="/hospitals" className="hover:text-white">24/7 Emergency & ICU Care</Link></li>
              <li><Link to="/hospitals" className="hover:text-white">Ayushman Bharat Empanelled</Link></li>
              <li><Link to="/hospitals" className="hover:text-white">Organ Transplant Centres</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Popular Specialities
            </h4>
            <ul className="space-y-2 text-xs text-white/70">
              <li><Link to="/find-doctors" className="hover:text-white">Cardiology & Heart Care</Link></li>
              <li><Link to="/find-doctors" className="hover:text-white">Neurology & Spine Care</Link></li>
              <li><Link to="/find-doctors" className="hover:text-white">Orthopedics & Joint Care</Link></li>
              <li><Link to="/find-doctors" className="hover:text-white">Medical & Surgical Oncology</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-3">
              Emergency Helplines
            </h4>
            <p className="text-xs text-white/70 mb-2">
              National Emergency: <span className="font-bold text-white">108</span>
            </p>
            <p className="text-xs text-white/70 mb-3">
              Zoheaca Care Desk: <span className="font-bold text-white">+91 (0755) 400-9999</span>
            </p>
            <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
              ● All Systems Operational
            </span>
          </div>
        </div>

        <div className="max-w-[1360px] mx-auto pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/60">
          <p>© 2026 Zoheaca Health Technologies Inc. All rights reserved.</p>
          <div className="flex gap-4 mt-2 sm:mt-0">
            <Link to="/" className="hover:text-white">Privacy Policy</Link>
            <Link to="/" className="hover:text-white">Terms of Service</Link>
            <Link to="/" className="hover:text-white">NABH Compliance</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
