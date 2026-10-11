import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import { listDoctors } from '../../api/doctors';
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
  ChevronRight,
  ChevronLeft,
  Headphones,
  Stethoscope,
  Building2,
  Award,
  Sparkles,
  Heart,
  HeartPulse,
  Activity,
  ShieldCheck,
  Check,
  Video,
  ArrowRight,
  Filter,
  Quote,
  Maximize2,
  ExternalLink,
  ThumbsUp,
  FileText,
  Zap,
  SlidersHorizontal,
  Compass,
  Sun,
  Moon,
  Sunrise,
  CalendarDays,
  BadgeCheck
} from 'lucide-react';

// Authentic Frosted Glass Grain Texture
const GLASS_TEXTURE_DATA_URI =
  "data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.08'/%3E%3C/svg%3E";

// ── COMPREHENSIVE 4-DAY BOOKING SCHEDULE & SLOTS MATRIX ──
const BOOKING_SCHEDULE_DAYS = [
  { id: 0, label: 'Today', date: '11 Oct', fullDate: 'Today, 11 Oct', availableCount: 14, tag: 'Filling Fast' },
  { id: 1, label: 'Tomorrow', date: '12 Oct', fullDate: 'Tomorrow, 12 Oct', availableCount: 16, tag: 'High Availability' },
  { id: 2, label: 'Mon', date: '13 Oct', fullDate: 'Mon, 13 Oct', availableCount: 18, tag: 'High Availability' },
  { id: 3, label: 'Tue', date: '14 Oct', fullDate: 'Tue, 14 Oct', availableCount: 12, tag: 'Popular Day' },
];

const BOOKING_SLOTS_BY_DAY = {
  0: {
    morning: ['09:00 AM', '09:30 AM', '10:15 AM', '11:00 AM', '11:45 AM'],
    afternoon: ['01:15 PM', '02:00 PM', '02:45 PM', '03:30 PM'],
    evening: ['04:15 PM', '05:00 PM', '05:45 PM', '06:30 PM', '07:15 PM'],
  },
  1: {
    morning: ['09:15 AM', '10:00 AM', '10:45 AM', '11:30 AM', '11:50 AM'],
    afternoon: ['12:30 PM', '01:30 PM', '02:15 PM', '03:00 PM', '03:45 PM'],
    evening: ['04:30 PM', '05:15 PM', '06:00 PM', '06:45 PM', '07:30 PM', '08:00 PM'],
  },
  2: {
    morning: ['08:45 AM', '09:30 AM', '10:15 AM', '11:00 AM', '11:45 AM'],
    afternoon: ['01:00 PM', '01:45 PM', '02:30 PM', '03:15 PM', '03:45 PM'],
    evening: ['04:00 PM', '04:45 PM', '05:30 PM', '06:15 PM', '07:00 PM', '07:30 PM', '08:00 PM'],
  },
  3: {
    morning: ['09:15 AM', '10:00 AM', '10:45 AM', '11:30 AM'],
    afternoon: ['01:30 PM', '02:15 PM', '03:00 PM', '03:45 PM'],
    evening: ['04:30 PM', '05:00 PM', '05:45 PM', '06:30 PM'],
  },
};

// ── 1. VERIFIED DOCTOR ROSTER ──
const FALLBACK_DOCTORS = [
  {
    id: 'doc-1',
    name: 'Dr. Marcus Vance',
    specialty: 'Chief Medical Officer',
    category: 'physician',
    rating: 5.0,
    reviewsCount: 1420,
    experience: '18+ Yrs Exp.',
    experienceYears: 18,
    fee: 850,
    availability: 'Available Today',
    availableSlots: ['09:30 AM', '11:30 AM', '02:30 PM', '03:45 PM', '05:00 PM'],
    degree: 'MD, PhD, FACS (Johns Hopkins)',
    degrees: 'MD, PhD - Senior Clinical Fellow',
    hospital: 'Zoheaca Central Medical Institute',
    location: 'Central Medical District',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Dedicated senior physician focusing on comprehensive clinical evaluations, preventive screening protocols, and complex surgical care coordination.',
    bio: 'Dedicated senior physician focusing on comprehensive clinical evaluations, preventive screening protocols, and complex surgical care coordination.',
    verified: true,
    image: '/vigen-doctor-hero.jpg',
    avatar: '/vigen-doctor-hero.jpg',
    cutoutImage: '/vigen-doctor-hero.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, German, French',
    regNo: 'NMC-88201',
    treatments: ['Executive Health Audit', 'Preventive Diagnostics', 'Surgical Coordination'],
    symptoms: ['Complex Evaluation', 'Chronic Care', 'Second Opinion'],
  },
  {
    id: 'doc-2',
    name: 'Dr. Ananya Sharma',
    specialty: 'Senior Cardiologist',
    category: 'cardio',
    rating: 4.95,
    reviewsCount: 1240,
    experience: '12+ Yrs Exp.',
    experienceYears: 12,
    fee: 650,
    availability: 'Available Today',
    availableSlots: ['10:00 AM', '11:45 AM', '02:15 PM', '04:30 PM', '06:00 PM'],
    degree: 'MBBS, MD (Cardiology)',
    degrees: 'MBBS, MD - Gold Medalist',
    hospital: 'Apollo Heart Centre',
    location: 'Indiranagar, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Senior Consultant Interventional Cardiologist specializing in preventive heart checkups, ECG evaluation, and coronary management.',
    bio: 'Senior Consultant Interventional Cardiologist specializing in preventive heart checkups, ECG evaluation, and coronary management.',
    verified: true,
    image: '/doctor-ananya-sharma-hd.jpg',
    avatar: '/doctor-ananya-sharma-hd.jpg',
    cutoutImage: '/doctor-ananya-fullbody.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, Hindi, Kannada',
    regNo: 'KMC-48291',
    treatments: ['Preventive Cardiology', 'ECG & Echo Diagnostics', 'Hypertension Protocol'],
    symptoms: ['Chest Pain', 'High Blood Pressure', 'Palpitations', 'Breathlessness'],
  },
  {
    id: 'doc-3',
    name: 'Dr. Rahul Verma',
    specialty: 'Orthopedic Surgeon',
    category: 'orthopedic',
    rating: 4.9,
    reviewsCount: 980,
    experience: '16+ Yrs Exp.',
    experienceYears: 16,
    fee: 750,
    availability: 'Available Today',
    availableSlots: ['09:00 AM', '11:15 AM', '01:45 PM', '04:00 PM', '05:30 PM'],
    degree: 'MS (Ortho), DNB, MCh (UK)',
    degrees: 'MS (Ortho), MCh Joint Care',
    hospital: 'Fortis Bone & Joint Hospital',
    location: 'Koramangala, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Specialist in robotic knee preservation, sports injuries, arthroscopy, and spine mobility restoration.',
    bio: 'Specialist in robotic knee preservation, sports injuries, arthroscopy, and spine mobility restoration.',
    verified: true,
    image: '/doctor-kunal-verma-hd.jpg',
    avatar: '/doctor-kunal-verma-hd.jpg',
    cutoutImage: '/doctor-rahul-fullbody.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, Hindi, Telugu',
    regNo: 'NMC-61902',
    treatments: ['Arthroscopy', 'Knee Mobility Restoration', 'Spine Ergonomics'],
    symptoms: ['Joint Pain', 'Back Pain', 'Fractures', 'Arthritis', 'Sprain'],
  },
  {
    id: 'doc-4',
    name: 'Dr. Priya Nair',
    specialty: 'Clinical Dermatologist',
    category: 'derma',
    rating: 5.0,
    reviewsCount: 1210,
    experience: '11+ Yrs Exp.',
    experienceYears: 11,
    fee: 600,
    availability: 'Available Today',
    availableSlots: ['09:30 AM', '11:00 AM', '01:30 PM', '03:45 PM', '05:15 PM'],
    degree: 'MD (DVL), FAAD (USA)',
    degrees: 'MD (Dermatology), FAAD',
    hospital: 'Max Derma Speciality Institute',
    location: 'Whitefield, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Expert clinical dermatologist focusing on acne scar revision, laser rejuvenation, scalp therapies, and eczema care.',
    bio: 'Expert clinical dermatologist focusing on acne scar revision, laser rejuvenation, scalp therapies, and eczema care.',
    verified: true,
    image: '/doctor-priya-nair-hd.jpg',
    avatar: '/doctor-priya-nair-hd.jpg',
    cutoutImage: '/doctor-priya-fullbody.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, Hindi, Malayalam',
    regNo: 'NMC-83145',
    treatments: ['Skin Rejuvenation', 'PRP Scalp Therapy', 'Acne Solutions'],
    symptoms: ['Acne & Pimples', 'Hair Fall', 'Skin Rash', 'Fungal Infection'],
  },
  {
    id: 'doc-5',
    name: 'Dr. Amit Patel',
    specialty: 'Internal Medicine',
    category: 'physician',
    rating: 4.9,
    reviewsCount: 1840,
    experience: '14+ Yrs Exp.',
    experienceYears: 14,
    fee: 500,
    availability: 'Available Today',
    availableSlots: ['09:00 AM', '10:30 AM', '12:00 PM', '03:00 PM', '06:30 PM'],
    degree: 'MBBS, MD (Internal Medicine)',
    degrees: 'MBBS, MD (Medicine)',
    hospital: 'Manipal Hospital',
    location: 'Old Airport Road, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Compassionate primary physician focusing on chronic lifestyle diseases, diabetes control, and acute fever diagnostics.',
    bio: 'Compassionate primary physician focusing on chronic lifestyle diseases, diabetes control, and acute fever diagnostics.',
    verified: true,
    image: '/doctor-amit-patel-hd.jpg',
    avatar: '/doctor-amit-patel-hd.jpg',
    cutoutImage: '/doctor-amit-fullbody.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, Hindi, Gujarati',
    regNo: 'KMC-72910',
    treatments: ['Diabetes Reversal', 'Preventive Screenings', 'Fever & Infection Care'],
    symptoms: ['Fever', 'Cough & Cold', 'Fatigue', 'Diabetes', 'Blood Pressure'],
  },
  {
    id: 'doc-6',
    name: 'Dr. Neha Mehta',
    specialty: 'Obstetrics & Gynecology',
    category: 'gynecology',
    rating: 5.0,
    reviewsCount: 1530,
    experience: '13+ Yrs Exp.',
    experienceYears: 13,
    fee: 700,
    availability: 'Available Today',
    availableSlots: ['10:15 AM', '11:45 AM', '02:00 PM', '04:15 PM', '05:45 PM'],
    degree: 'MBBS, MS (OBG), FICOG',
    degrees: 'MBBS, MS (OBG)',
    hospital: 'Cloudnine Women Hospital',
    location: 'Jayanagar, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Specialist in high-risk pregnancy management, PCOS/PCOD hormonal balancing, and minimally invasive laparoscopic surgery.',
    bio: 'Specialist in high-risk pregnancy management, PCOS/PCOD hormonal balancing, and minimally invasive laparoscopic surgery.',
    verified: true,
    image: '/doctor-neha-mehta-hd.jpg',
    avatar: '/doctor-neha-mehta-hd.jpg',
    cutoutImage: '/doctor-neha-fullbody.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, Hindi, Marathi',
    regNo: 'MMC-39104',
    treatments: ['High-Risk Maternity', 'PCOS Management', 'Laparoscopic Care'],
    symptoms: ['Irregular Periods', 'PCOS / PCOD', 'Pregnancy Care', 'Pelvic Pain'],
  },
  {
    id: 'doc-7',
    name: 'Dr. Rohan Das',
    specialty: 'Pediatric Specialist',
    category: 'pediatric',
    rating: 4.9,
    reviewsCount: 1120,
    experience: '10+ Yrs Exp.',
    experienceYears: 10,
    fee: 550,
    availability: 'Available Today',
    availableSlots: ['09:30 AM', '11:15 AM', '01:00 PM', '03:30 PM', '05:00 PM'],
    degree: 'MBBS, MD (Pediatrics), DNB',
    degrees: 'MBBS, MD (Pediatrics)',
    hospital: 'Aster CMI Children Hospital',
    location: 'Hebbal, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Dedicated child specialist providing developmental assessments, vaccination schedules, and pediatric asthma care.',
    bio: 'Dedicated child specialist providing developmental assessments, vaccination schedules, and pediatric asthma care.',
    verified: true,
    image: '/doctor-rohan-das-hd.jpg',
    avatar: '/doctor-rohan-das-hd.jpg',
    cutoutImage: '/doctor-rohan-fullbody.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, Hindi, Bengali',
    regNo: 'KMC-55912',
    treatments: ['Child Vaccination', 'Pediatric Nutrition', 'Growth Milestone Checks'],
    symptoms: ['Child Fever', 'Vaccination', 'Infant Nutrition', 'Growth Delay'],
  },
  {
    id: 'doc-8',
    name: 'Dr. Vivek Rao',
    specialty: 'Senior Neurologist',
    category: 'neurology',
    rating: 4.95,
    reviewsCount: 760,
    experience: '18+ Yrs Exp.',
    experienceYears: 18,
    fee: 900,
    availability: 'Available Today',
    availableSlots: ['11:00 AM', '01:30 PM', '03:00 PM', '04:30 PM', '06:00 PM'],
    degree: 'MBBS, MD, DM (Neurology)',
    degrees: 'MBBS, MD, DM (Neuro)',
    hospital: 'Fortis Brain & Spine Centre',
    location: 'Bannerghatta, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    about: 'Renowned neurologist with deep expertise in migraine care, epilepsy, stroke rehabilitation, and neuropathy evaluation.',
    bio: 'Renowned neurologist with deep expertise in migraine care, epilepsy, stroke rehabilitation, and neuropathy evaluation.',
    verified: true,
    image: '/doctor-vivek-rao-hd.jpg',
    avatar: '/doctor-vivek-rao-hd.jpg',
    cutoutImage: '/doctor-vivek-rao-hd.jpg',
    consultationModes: ['video', 'clinic'],
    languages: 'English, Hindi, Kannada',
    regNo: 'KMC-19804',
    treatments: ['Migraine Therapy', 'Epilepsy Diagnostics', 'Neuropathy Management'],
    symptoms: ['Migraine', 'Stroke Care', 'Dizziness', 'Seizures', 'Nerve Pain'],
  }
];

const CATEGORY_TABS = [
  { id: 'all', label: 'All Specialists' },
  { id: 'cardio', label: 'Cardiology' },
  { id: 'derma', label: 'Dermatology' },
  { id: 'orthopedic', label: 'Orthopedics' },
  { id: 'physician', label: 'General Medicine' },
  { id: 'gynecology', label: 'Gynecology' },
  { id: 'pediatric', label: 'Pediatrics' },
  { id: 'neurology', label: 'Neurology' },
];

const LOCATIONS = [
  'Bengaluru, India',
  'Delhi NCR, India',
  'Mumbai, India',
  'Hyderabad, India',
  'Chennai, India',
  'Kolkata, India',
];

export default function FindDoctors() {
  const navigate = useNavigate();

  // Search & Filter States
  const [doctors, setDoctors] = useState(FALLBACK_DOCTORS);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('Bengaluru, India');
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [consultationMode, setConsultationMode] = useState('all'); // 'all' | 'clinic' | 'video'
  const [sortBy, setSortBy] = useState('rating'); // 'rating' | 'experience' | 'fee_asc'

  // ── 1. Selection & Booking Modal States ──
  const [selectedDoctor, setSelectedDoctor] = useState(() => FALLBACK_DOCTORS[0]);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(2026, 9, 1)); // October 2026
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => new Date(2026, 9, 11)); // Oct 11, 2026
  const [slotFilter, setSlotFilter] = useState('all'); // 'all' | 'morning' | 'afternoon' | 'evening'
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('10:15 AM');
  const [selectedConsultationType, setSelectedConsultationType] = useState('clinic'); // 'clinic' | 'video'
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [viewingProfileDoctor, setViewingProfileDoctor] = useState(null);

  // Booking Form States
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [bookingFor, setBookingFor] = useState('self'); // 'self' | 'family'
  const [bookingReason, setBookingReason] = useState('General Consultation');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [confirmedBookingData, setConfirmedBookingData] = useState(null);

  // ── Interactive Calendar & Slot Helpers ──
  const TODAY_DATE = useMemo(() => new Date(2026, 9, 11), []);

  const formatDisplayDate = (d) => {
    if (!d) return '';
    const isToday = d.toDateString() === TODAY_DATE.toDateString();
    const formatted = d.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return isToday ? `Today, ${d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}` : formatted;
  };

  // Realistic deterministic slot generator based on day & date
  const getSlotsForDate = (date) => {
    if (!date) return { morning: [], afternoon: [], evening: [], total: 0 };
    const day = date.getDay(); // 0: Sun, 1: Mon, ...
    const dateNum = date.getDate();

    const morning = (dateNum % 2 === 0)
      ? ['09:00 AM', '09:45 AM', '10:30 AM', '11:15 AM']
      : ['09:15 AM', '10:00 AM', '10:45 AM', '11:30 AM', '11:55 AM'];

    const afternoon = (day === 0)
      ? ['01:30 PM', '02:15 PM', '03:00 PM']
      : ['12:45 PM', '01:30 PM', '02:15 PM', '03:00 PM', '03:45 PM'];

    const evening = (day === 0)
      ? ['04:30 PM', '05:15 PM', '06:00 PM', '06:45 PM']
      : ['04:15 PM', '05:00 PM', '05:45 PM', '06:30 PM', '07:15 PM', '08:00 PM'];

    const total = morning.length + afternoon.length + evening.length;
    return { morning, afternoon, evening, total };
  };

  // Open booking modal with fresh defaults
  const handleOpenBooking = (doc) => {
    const targetDoc = doc || selectedDoctor || FALLBACK_DOCTORS[0];
    setSelectedDoctor(targetDoc);
    setBookingDoctor(targetDoc);
    const initialDate = new Date(2026, 9, 11);
    setSelectedCalendarDate(initialDate);
    setCalendarMonth(new Date(2026, 9, 1));
    setSlotFilter('all');
    setSelectedTimeSlot('10:15 AM');
    setSelectedConsultationType('clinic');
    setBookingReason('General Consultation');
    setBookingNotes('');
    setBookingFor('self');
    setBookingSuccess(false);
    setConfirmedBookingData(null);
  };

  const locationRef = useRef(null);

  // Click outside to close location dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (locationRef.current && !locationRef.current.contains(event.target)) {
        setLocationDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered Doctors Calculation
  const filteredDoctors = useMemo(() => {
    let result = [...doctors];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (doc) =>
          doc.name.toLowerCase().includes(q) ||
          doc.specialty.toLowerCase().includes(q) ||
          doc.hospital.toLowerCase().includes(q) ||
          doc.location.toLowerCase().includes(q)
      );
    }

    if (activeTab !== 'all') {
      result = result.filter((doc) => doc.category === activeTab);
    }

    if (consultationMode !== 'all') {
      result = result.filter((doc) => doc.consultationModes?.includes(consultationMode));
    }

    if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'experience') {
      result.sort((a, b) => (b.experienceYears || 0) - (a.experienceYears || 0));
    } else if (sortBy === 'fee_asc') {
      result.sort((a, b) => a.fee - b.fee);
    }

    return result;
  }, [doctors, searchTerm, activeTab, consultationMode, sortBy]);

  // Handle booking submission
  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (!patientName.trim() || !patientPhone.trim()) {
      alert('Please fill in your name and phone number.');
      return;
    }
    const bookingId = `ZH-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmedBookingData({
      bookingId,
      doctor: bookingDoctor,
      date: formatDisplayDate(selectedCalendarDate),
      time: selectedTimeSlot,
      consultationType: selectedConsultationType,
      bookingReason,
      bookingNotes: bookingNotes.trim(),
      bookingFor,
      patientName,
      patientPhone,
      fee: bookingDoctor.fee,
    });
    setBookingSuccess(true);
  };

  return (
    <div className="min-h-screen bg-[#F6FAF8] text-[#0B2545] font-sans antialiased selection:bg-[#0FA87A]/25 selection:text-[#076648] flex flex-col">

      {/* ─────────────────────────────────────────────────────────────
          1. ZOHEACA SIGNATURE GREEN NAVBAR
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="find-doctors" theme="green" onBookAppointment={() => handleOpenBooking(selectedDoctor)} />

      {/* ─────────────────────────────────────────────────────────────
          2. FULL-SCREEN HERO IMAGE WITH FROSTED GLASS BACKGROUND TEXTURE
             - Doctor image fills full screen (h-[calc(100vh-68px)])
             - Prismatic frosted glass acrylic sheets & specular light sheens
             - Transparent gradient typography floating across glass
             - Floating Frosted Glass Search Console
      ───────────────────────────────────────────────────────────── */}
      <section className="relative isolate w-full h-[calc(100vh-68px)] min-h-[680px] max-h-[960px] flex flex-col justify-between overflow-hidden border-b border-emerald-200/50">

        {/* ── FULL SCREEN DOCTOR BACKGROUND IMAGE WITH FROSTED GLASS TEXTURES ── */}
        <div className="absolute inset-0 w-full h-full z-0 select-none pointer-events-none overflow-hidden">
          {/* Base Doctor Full Screen Visual with Smooth Pure Scale/Fade Entrance */}
          <motion.img
            src="/vigen-doctor-hero.jpg"
            alt="Chief Medical Officer"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full object-cover object-[center_top] sm:object-[center_12%] md:object-[82%_12%] lg:object-[88%_10%] xl:object-[90%_10%] filter saturate-[1.06] contrast-[1.03]"
          />

          {/* Authentic Frosted Glass Acrylic Surface Layer with Micro-Texture */}
          <div
            className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-30"
            style={{ backgroundImage: `url("${GLASS_TEXTURE_DATA_URI}")` }}
          />

          {/* Prismatic Diagonal Glass Light Refraction & Specular Glare */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/20 via-transparent to-white/10 pointer-events-none" />
          <div className="absolute -top-[40%] -left-[30%] w-[180%] h-[180%] bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.45)_0%,transparent_60%)] pointer-events-none" />

          {/* Subtle Emerald Glass Refraction Bloom */}
          <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-[#0FA87A]/10 rounded-full blur-3xl pointer-events-none" />

          {/* Smooth Bottom Floor Fade to Directory */}
          <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[#F6FAF8] via-[#F6FAF8]/60 to-transparent pointer-events-none" />
        </div>

        {/* ── 1. Top Specification & Filter Pills (Sliding in at 0.35s) ── */}
        <div className="w-full pt-5 px-4 sm:px-6 lg:px-12 max-w-[1380px] mx-auto relative z-20">
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 p-2.5 sm:p-3 rounded-3xl bg-white/40 backdrop-blur-xl border border-white/70 shadow-[0_8px_32px_rgba(15,168,122,0.06),inset_0_1px_2px_rgba(255,255,255,0.85)]"
          >
            {/* Category Filter Pills in Glass */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {CATEGORY_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-tight transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#0FA87A] text-white shadow-[0_4px_16px_rgba(15,168,122,0.35)]'
                        : 'bg-white/60 hover:bg-white text-slate-700 hover:text-[#0C8F68] border border-white/70 backdrop-blur-md'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Right: Signature Swatches & Accreditation Badge */}
            <div className="flex items-center gap-4 self-end md:self-auto">
              <div className="hidden sm:flex items-center rounded-full overflow-hidden border border-white/80 shadow-2xs p-0.5 bg-white/50 backdrop-blur-md">
                <div className="w-5 h-2.5 rounded-full bg-[#0B2545] mr-1" title="#0B2545" />
                <div className="w-5 h-2.5 rounded-full bg-[#0FA87A] mr-1" title="#0FA87A" />
                <div className="w-5 h-2.5 rounded-full bg-[#A7F3D0] mr-1" title="#A7F3D0" />
                <div className="w-5 h-2.5 rounded-full bg-white" title="#FFFFFF" />
              </div>

              <div className="px-3.5 py-1 rounded-full bg-emerald-500/15 backdrop-blur-md border border-emerald-400/30 text-[11px] font-black text-[#076648] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0FA87A] animate-ping" />
                <span>NMC Certified Medical Care</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* ── Center Stage: Transparent Text & Glassmorphism Directly Over Full Screen Doctor ── */}
        <div className="w-full px-4 sm:px-6 lg:px-12 max-w-[1380px] mx-auto py-4 sm:py-6 relative z-20 flex-1 flex flex-col justify-center">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">

            {/* Left: Compact Frosted Glass Panel with Smooth One-by-One Cascade */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 text-left"
            >
              <div className="p-5 sm:p-7 rounded-[32px] bg-white/20 sm:bg-white/25 backdrop-blur-md border border-white/60 shadow-[0_16px_40px_rgba(11,37,69,0.06),inset_0_1px_2px_rgba(255,255,255,0.85)] relative overflow-hidden max-w-[460px]">

                {/* Subtle Inner Emerald Glow */}
                <div className="absolute -top-16 -left-16 w-44 h-44 bg-[#0FA87A]/15 rounded-full blur-3xl pointer-events-none" />

                {/* 1. Micro Brand Badge (at 0.75s) */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 text-[#076648] text-[10px] sm:text-[11px] font-black uppercase tracking-wider mb-3"
                >
                  <Sparkles className="w-3 h-3 text-[#0FA87A]" />
                  <span>World-Class Healthcare</span>
                </motion.div>

                {/* 2. Glass Circular Quote Mark (at 0.9s) */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.85, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0C8F68] to-[#0FA87A] text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 mb-3 border border-white/40"
                >
                  <Quote className="w-4.5 h-4.5 fill-white text-white" />
                </motion.div>

                {/* 3. Transparent Gradient Typography - Lines Reveal One-by-One */}
                <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-black text-[#0B2545] tracking-tight leading-[1.14]">
                  <motion.span
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 1.05, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block"
                  >
                    Our clinic{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-teal-500 underline decoration-3 underline-offset-8 decoration-[#0FA87A]">
                      will restore
                    </span>
                  </motion.span>{' '}
                  <br />
                  <motion.span
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block"
                  >
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-teal-500 underline decoration-3 underline-offset-8 decoration-[#0FA87A]">
                      your health
                    </span>
                  </motion.span>{' '}
                  <br />
                  <motion.span
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 1.35, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-block"
                  >
                    at the highest level
                  </motion.span>
                </h1>

                {/* 4. Subtitle Description (at 1.5s) */}
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 1.5, ease: [0.16, 1, 0.3, 1] }}
                  className="text-xs sm:text-sm text-slate-700 font-medium mt-3 leading-relaxed max-w-sm"
                >
                  Experience board-certified precision, advanced surgical treatment, and immediate video & in-person consultations with distinguished doctors.
                </motion.p>

                {/* 5. Glass Proof Badge (at 1.65s) */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 1.65, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-4 pt-3 border-t border-slate-200/60 flex items-center gap-4 text-xs font-bold text-slate-700"
                >
                  <div className="flex items-center gap-1.5 text-[#0FA87A]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>100% Board Certified</span>
                  </div>
                  <span className="text-slate-300">•</span>
                  <div className="flex items-center gap-1.5 text-amber-500">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>4.9 / 5.0 Rated</span>
                  </div>
                </motion.div>

              </div>
            </motion.div>

            {/* Right: Floating Glass Cards (Social Proof & Brand Box) - Revealed One-by-One */}
            <div className="lg:col-span-7 flex flex-col items-start lg:items-end gap-3.5 text-right self-end">
              {/* 6. Floating Glass Pill: Live 24/7 Status (at 1.8s) */}
              <motion.div
                initial={{ opacity: 0, x: 25, y: 8 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.55, delay: 1.8, ease: [0.16, 1, 0.3, 1] }}
                className="px-4 py-2 rounded-2xl bg-white/45 backdrop-blur-xl border border-white/70 shadow-[0_8px_30px_rgba(0,0,0,0.06)] flex items-center gap-2.5"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#0FA87A]"></span>
                </span>
                <span className="text-xs font-black text-[#0B2545] tracking-tight uppercase">500+ Specialists Available Today</span>
              </motion.div>

              {/* 7. Floating Patient Social Proof in Glass (at 1.95s) */}
              <motion.div
                initial={{ opacity: 0, x: 25, y: 8 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.55, delay: 1.95, ease: [0.16, 1, 0.3, 1] }}
                className="p-3.5 rounded-3xl bg-white/45 backdrop-blur-xl border border-white/70 shadow-[0_12px_36px_rgba(15,168,122,0.1)] flex items-center gap-3.5"
              >
                <div className="flex items-center -space-x-2.5">
                  {[
                    '/doctor-ananya-sharma-hd.jpg',
                    '/doctor-priya-nair-hd.jpg',
                    '/doctor-kunal-verma-hd.jpg',
                    '/doctor-amit-patel-hd.jpg',
                  ].map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt="Verified Patient"
                      className="w-9 h-9 rounded-full border-2 border-white object-cover shadow-xs"
                    />
                  ))}
                </div>
                <div className="text-left">
                  <span className="block text-sm font-black text-[#0B2545] tracking-tight">100K+ Patients</span>
                  <span className="block text-[11px] text-[#0C8F68] font-bold">Treated with Excellence</span>
                </div>
              </motion.div>

              {/* 8. Frosted Glass "Book Appointment" Doctor Card (at 2.1s) */}
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.65, delay: 2.1, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => handleOpenBooking(selectedDoctor)}
                className="w-72 sm:w-80 rounded-[30px] bg-white/45 backdrop-blur-2xl border border-white/80 shadow-[0_20px_50px_rgba(11,37,69,0.12),inset_0_1px_3px_rgba(255,255,255,0.95)] hover:bg-white/60 hover:scale-[1.02] transition-all duration-300 cursor-pointer text-left relative overflow-hidden group p-4 sm:p-5"
              >
                {/* Doctor Glass Background Preview Header */}
                <div className="relative h-28 rounded-2xl overflow-hidden mb-3.5 border border-white/60">
                  <img
                    src={selectedDoctor?.image || '/vigen-doctor-hero.jpg'}
                    alt={selectedDoctor?.name || 'Doctor'}
                    className="w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B2545]/85 via-black/20 to-transparent" />
                  
                  {/* Glass Next Slot Live Pill */}
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#0FA87A]/90 backdrop-blur-md text-white text-[10px] font-black tracking-tight flex items-center gap-1 shadow-xs border border-white/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    <span>Next Slot Today</span>
                  </div>

                  <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-black/40 backdrop-blur-md text-white text-[10px] font-bold border border-white/20 flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{selectedDoctor?.rating || '5.0'}</span>
                  </div>

                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white">
                    <div>
                      <div className="text-xs font-black tracking-tight drop-shadow-sm">{selectedDoctor?.name || 'Dr. Marcus Vance'}</div>
                      <div className="text-[10px] text-emerald-200 font-semibold">{selectedDoctor?.specialty || 'Chief Medical Officer'}</div>
                    </div>
                    <div className="text-xs font-black bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/30">
                      ₹{selectedDoctor?.fee || 500}
                    </div>
                  </div>
                </div>

                {/* Instant Book CTA Pill */}
                <div className="flex items-center justify-between py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#0C8F68] to-[#0FA87A] text-white shadow-md shadow-emerald-600/25 group-hover:shadow-emerald-600/40 transition-shadow">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    <span className="text-xs font-black tracking-tight">Book Appointment</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </motion.div>

            </div>

          </div>

        </div>

        {/* ── 9. Bottom: Floating Frosted Glass Search Console (at 2.25s) ── */}
        <div className="w-full px-4 sm:px-6 lg:px-12 max-w-[1380px] mx-auto pb-5 relative z-30">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 2.25, ease: [0.16, 1, 0.3, 1] }}
            className="p-2.5 sm:p-3 rounded-3xl sm:rounded-full bg-white/55 backdrop-blur-2xl border border-white/80 shadow-[0_20px_60px_rgba(11,37,69,0.12),inset_0_1px_3px_rgba(255,255,255,0.95)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-left"
          >
            {/* Search Input Field */}
            <div className="flex-1 px-4 py-1.5 flex items-center gap-3">
              <Search className="w-4 h-4 text-[#0FA87A] shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by doctor name, specialty, symptom, or hospital..."
                className="w-full bg-transparent font-bold text-xs sm:text-sm text-[#0B2545] placeholder:text-slate-400 focus:outline-hidden"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="text-slate-400 hover:text-black cursor-pointer p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="hidden md:block w-px h-7 bg-slate-200/80" />

            {/* Mode Toggle */}
            <div className="flex items-center gap-1 px-2 shrink-0">
              {[
                { id: 'all', label: 'All Modes' },
                { id: 'clinic', label: 'In-Clinic' },
                { id: 'video', label: '4K Video' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setConsultationMode(mode.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    consultationMode === mode.id
                      ? 'bg-[#0FA87A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-black bg-white/60'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <div className="hidden md:block w-px h-7 bg-slate-200/80" />

            {/* Location Selector */}
            <div className="relative px-3 py-1 shrink-0" ref={locationRef}>
              <button
                type="button"
                onClick={() => setLocationDropdownOpen(!locationDropdownOpen)}
                className="flex items-center gap-2 text-xs font-bold text-[#0B2545] hover:text-[#0FA87A] transition cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#0FA87A] shrink-0" />
                <span>{selectedLocation}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {locationDropdownOpen && (
                <div className="absolute right-0 bottom-12 md:bottom-auto md:top-11 z-50 bg-white/95 backdrop-blur-xl border border-emerald-100 rounded-2xl shadow-2xl p-2 w-52 text-xs">
                  <span className="block px-3 py-1 text-[10px] font-bold uppercase text-slate-400">Locations</span>
                  {LOCATIONS.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => {
                        setSelectedLocation(loc);
                        setLocationDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl transition cursor-pointer ${
                        selectedLocation === loc ? 'bg-emerald-50 font-bold text-[#0FA87A]' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Action Search Button */}
            <button
              type="button"
              onClick={() => {
                const listSec = document.getElementById('doctors-roster-section');
                if (listSec) listSec.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-7 py-2.5 rounded-full bg-gradient-to-r from-[#0C8F68] to-[#0FA87A] hover:brightness-105 text-white font-black text-xs uppercase tracking-wider shadow-[0_8px_25px_rgba(15,168,122,0.35)] transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
            >
              <span>Search</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        </div>

      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. HIGH-PREMIUM DOCTOR DIRECTORY ROSTER (FROSTED GLASS CARDS)
      ───────────────────────────────────────────────────────────── */}
      <section id="doctors-roster-section" className="w-full py-16 px-4 sm:px-6 lg:px-12 max-w-[1380px] mx-auto text-left flex-1">

        {/* Section Header with Refined Filter Tabs */}
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-5 mb-10 pb-6 border-b border-slate-200/60">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[#076648] text-[11px] font-black uppercase tracking-wider mb-2.5">
              <Sparkles className="w-3 h-3 text-[#0FA87A]" />
              <span>Certified Clinical Specialists</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0B2545] tracking-tight">
              World-Class Medical Practitioners
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Showing <strong>{filteredDoctors.length}</strong> practitioners available for in-clinic and HD video consultation today.
            </p>
          </div>

          {/* Quick Sort Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/60">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider px-2">Sort:</span>
            {[
              { id: 'rating', label: 'Highest Rated ★' },
              { id: 'experience', label: 'Experience' },
              { id: 'fee_asc', label: 'Fee: Low to High' },
            ].map((sortOption) => (
              <button
                key={sortOption.id}
                type="button"
                onClick={() => setSortBy(sortOption.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  sortBy === sortOption.id
                    ? 'bg-white text-[#0FA87A] shadow-xs'
                    : 'text-slate-600 hover:text-black'
                }`}
              >
                {sortOption.label}
              </button>
            ))}
          </div>
        </div>

        {/* Modern Doctors Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredDoctors.map((doc) => {
            const isFeatured = doc.id === 'doc-1';

            return (
              <div
                key={doc.id}
                className={`group relative rounded-[32px] bg-white border transition-all duration-300 p-3.5 sm:p-4 flex flex-col justify-between overflow-hidden hover:-translate-y-2 ${
                  isFeatured
                    ? 'border-emerald-300 ring-2 ring-emerald-500/20 shadow-[0_16px_40px_rgba(15,168,122,0.12)]'
                    : 'border-slate-200/80 hover:border-emerald-400 shadow-[0_6px_24px_rgba(11,37,69,0.04)] hover:shadow-[0_20px_45px_rgba(15,168,122,0.12)]'
                }`}
              >
                {/* Top Subtle Shimmer Accent */}
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#0FA87A]/0 to-transparent group-hover:via-[#0FA87A] transition-all duration-500" />

                <div>
                  {/* Photo in Modern Portrait Studio Canvas */}
                  <div className="w-full h-64 rounded-[24px] bg-gradient-to-b from-[#F2FAF6] via-[#E6F7F0] to-[#D8F3E5] overflow-hidden relative flex items-center justify-center">
                    <img
                      src={doc.image}
                      alt={doc.name}
                      className="w-full h-full object-cover object-top group-hover:scale-106 transition-transform duration-700 ease-out"
                      onError={(e) => {
                        e.currentTarget.src = '/doctor-ananya-sharma-hd.jpg';
                      }}
                    />

                    {/* Image Soft Shadow Vignette */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />

                    {/* Verified NMC Status Chip */}
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-white text-[10px] font-black tracking-wider uppercase border border-white/20 flex items-center gap-1.5 shadow-sm">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>NMC Certified</span>
                    </div>

                    {/* Rating Pill Badge */}
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[#0B2545] text-xs font-black shadow-xs flex items-center gap-1 border border-white/80">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{doc.rating}</span>
                      <span className="text-[10px] text-slate-400 font-semibold">({doc.reviewsCount})</span>
                    </div>

                    {/* Next Available Slot Pill Over Photo */}
                    <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-emerald-500/90 backdrop-blur-md text-white text-[10px] font-black tracking-tight flex items-center gap-1.5 shadow-sm border border-white/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      <span>Available Today</span>
                    </div>

                    {/* Mode Tag */}
                    <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-white/20 backdrop-blur-md text-white text-[10px] font-bold border border-white/30 flex items-center gap-1">
                      <Video className="w-2.5 h-2.5 text-emerald-300" />
                      <span>Video & Clinic</span>
                    </div>
                  </div>

                  {/* Doctor Info */}
                  <div className="pt-3.5">
                    <h3
                      onClick={() => setViewingProfileDoctor(doc)}
                      className="text-lg font-black text-[#0B2545] tracking-tight group-hover:text-[#0FA87A] transition-colors cursor-pointer truncate"
                      title={doc.name}
                    >
                      {doc.name}
                    </h3>

                    {/* Specialty & Degree */}
                    <div className="flex items-center gap-1.5 mt-1 text-xs font-bold text-[#0C8F68] truncate">
                      <Stethoscope className="w-3.5 h-3.5 text-[#0FA87A] shrink-0" />
                      <span className="truncate">{doc.specialty}</span>
                      {doc.degree && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="text-slate-500 font-semibold truncate text-[11px]">{doc.degrees || doc.degree}</span>
                        </>
                      )}
                    </div>

                    {/* Hospital & Location */}
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium mt-1 truncate">
                      <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{doc.hospital}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-400 truncate">{doc.city}</span>
                    </div>
                  </div>

                  {/* Metrics Strip */}
                  <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                      <Award className="w-3.5 h-3.5 text-[#0FA87A]" />
                      <span>{doc.experience}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-bold uppercase mr-1">Fee:</span>
                      <span className="text-sm font-black text-[#0FA87A]">₹{doc.fee}</span>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingProfileDoctor(doc)}
                    className="w-10 h-10 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-600 hover:text-[#0FA87A] flex items-center justify-center transition cursor-pointer shrink-0 shadow-2xs"
                    title="View Doctor Profile"
                  >
                    <User className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenBooking(doc)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#0C8F68] to-[#0FA87A] hover:brightness-105 text-white text-xs font-black tracking-tight transition cursor-pointer shadow-md shadow-emerald-600/20 hover:shadow-emerald-600/35 flex items-center justify-center gap-1.5 group/btn"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Book Appointment</span>
                    <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" />
                  </button>
                </div>

              </div>
            );
          })}
        </div>

      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. MIDNIGHT NAVY BRAND FOOTER
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-[#00132B] text-white py-12 px-4 sm:px-6 lg:px-12 text-left mt-auto border-t border-[#042145]">
        <div className="max-w-[1380px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-400">
          <div>
            <div className="mb-2">
              <ZoheacaLogo to="/" size="sm" textColor="text-white" />
            </div>
            <p className="text-slate-400 max-w-sm">
              Your trusted partner in healthcare. Access verified specialists, secure records, and instant medical care.
            </p>
          </div>

          <div className="flex items-center gap-6 font-semibold text-slate-300">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/hospitals" className="hover:text-white">Hospitals</Link>
            <Link to="/contact" className="hover:text-white">Emergency 24/7</Link>
            <Link to="/help-center" className="hover:text-white">Support</Link>
          </div>

          <div>
            © {new Date().getFullYear()} Zoheaca Healthcare. All rights reserved.
          </div>
        </div>
      </footer>

      {/* ─────────────────────────────────────────────────────────────
          5. MODERN STUDIO GLASS APPOINTMENT BOOKING MODAL WITH CALENDAR
             - Two-Column Studio Glassmorphic Layout
             - Left Column: Doctor spotlight, Consultation Mode Switcher, and full Interactive Visual Calendar
             - Right Column: Dynamic Available Slots Matrix, Modern Glass Patient Form, Security Trust Badge, and Emerald CTA
             - Verified Glass Boarding Pass Confirmation on Submit
      ───────────────────────────────────────────────────────────── */}
      {bookingDoctor && (
        <div
          onClick={() => {
            setBookingDoctor(null);
            setBookingSuccess(false);
            setConfirmedBookingData(null);
          }}
          className="fixed inset-0 z-50 bg-[#0B2545]/50 backdrop-blur-lg flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
        >
          {/* Ambient Specular Refraction Glows */}
          <div className="fixed top-1/4 left-1/4 w-[480px] h-[480px] bg-[#0FA87A]/30 rounded-full blur-[110px] pointer-events-none -z-10" />
          <div className="fixed bottom-1/4 right-1/4 w-[480px] h-[480px] bg-[#0284C7]/25 rounded-full blur-[130px] pointer-events-none -z-10" />

          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-[32px] sm:rounded-[36px] max-w-4xl w-full bg-white/35 backdrop-blur-2xl shadow-[0_32px_100px_rgba(11,37,69,0.35),inset_0_1.5px_2px_rgba(255,255,255,0.95)] border border-white/60 text-left relative overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200"
          >
            {/* Authentic Subtle Noise Glass Texture */}
            <div
              className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-20"
              style={{ backgroundImage: `url("${GLASS_TEXTURE_DATA_URI}")` }}
            />

            {/* ── Sleek Glass Top Navigation Strip ── */}
            <div className="relative px-6 py-4 border-b border-white/40 flex items-center justify-between shrink-0 bg-white/30 backdrop-blur-xl z-10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0FA87A] to-[#0C8F68] text-white flex items-center justify-center shadow-xs">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#076648]">
                      Verified Clinical Booking
                    </span>
                  </div>
                  <h3 className="text-base font-black text-[#0B2545] tracking-tight leading-none mt-0.5">
                    Consultation Desk
                  </h3>
                </div>
              </div>

              {/* Close Button in Frosted Glass Pill */}
              <button
                type="button"
                onClick={() => {
                  setBookingDoctor(null);
                  setBookingSuccess(false);
                  setConfirmedBookingData(null);
                }}
                className="w-8 h-8 rounded-full bg-white/40 hover:bg-white/70 text-slate-700 backdrop-blur-md border border-white/50 flex items-center justify-center cursor-pointer transition shadow-2xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ── Modal Content: Confirmation vs 2-Column Glass Form ── */}
            {bookingSuccess && confirmedBookingData ? (
              /* ── Luxury Glass Booking Confirmation Pass ── */
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-center animate-in zoom-in-95 duration-200 relative z-10">
                <div className="w-16 h-16 rounded-full bg-emerald-100/95 backdrop-blur-md text-[#076648] flex items-center justify-center mx-auto shadow-inner ring-4 ring-emerald-400/30">
                  <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/15 backdrop-blur-md border border-emerald-500/30 text-[#076648] text-[11px] font-black uppercase tracking-wider mb-2 shadow-2xs mx-auto">
                    <span className="w-2 h-2 rounded-full bg-[#0FA87A] animate-pulse" />
                    <span>Reservation Confirmed</span>
                  </div>
                  <h3 className="text-2xl font-black text-[#0B2545] mt-1">
                    You're All Set with {confirmedBookingData.doctor.name}
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 font-medium">
                    An official confirmation pass with appointment instructions has been dispatched via SMS & WhatsApp.
                  </p>
                </div>

                {/* Glass Digital Appointment Pass */}
                <div className="max-w-md mx-auto rounded-3xl bg-white/40 backdrop-blur-2xl border border-white/60 p-5 shadow-[0_20px_60px_rgba(11,37,69,0.15),inset_0_1px_2px_rgba(255,255,255,0.9)] text-left relative overflow-hidden">
                  <div className="flex items-center justify-between border-b border-dashed border-white/60 pb-3 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-[#0FA87A] text-white flex items-center justify-center text-[10px] font-black">
                        ZH
                      </div>
                      <span className="text-xs font-black text-[#0B2545]">Zoheaca Clinical Pass</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-700 bg-white/60 backdrop-blur-md border border-white/70 px-2 py-0.5 rounded-md">
                      {confirmedBookingData.bookingId}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium">Doctor</span>
                      <strong className="text-slate-900 font-bold">{confirmedBookingData.doctor.name}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium">Department / Hospital</span>
                      <span className="text-slate-800 text-right font-medium">
                        {confirmedBookingData.doctor.specialty} • {confirmedBookingData.doctor.hospital}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium">Consultation Format</span>
                      <span className="inline-flex items-center gap-1.5 font-black text-[#076648] bg-emerald-500/15 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-emerald-400/40">
                        {confirmedBookingData.consultationType === 'clinic' ? <Building2 className="w-3 h-3 text-[#076648]" /> : <Video className="w-3 h-3 text-[#076648]" />}
                        {confirmedBookingData.consultationType === 'clinic' ? 'In-Clinic OPD' : 'HD Video Consult'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium">Scheduled Date & Time</span>
                      <strong className="text-[#076648] font-black">
                        {confirmedBookingData.date} • {confirmedBookingData.time}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium">Patient</span>
                      <span className="text-slate-900 font-semibold">{confirmedBookingData.patientName} ({confirmedBookingData.patientPhone})</span>
                    </div>
                    {confirmedBookingData.bookingNotes && (
                      <div className="flex items-start justify-between gap-3 border-t border-white/60 pt-2">
                        <span className="text-slate-600 font-medium shrink-0">Details / Notes</span>
                        <span className="text-slate-900 text-right font-medium italic text-[11px] leading-snug break-words max-w-[240px]">
                          "{confirmedBookingData.bookingNotes}"
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-white/60 pt-2 mt-2">
                      <span className="text-slate-600 font-medium">Consultation Fee</span>
                      <strong className="text-[#0B2545] font-black text-sm">₹{confirmedBookingData.fee} <span className="text-[10px] text-emerald-700 font-semibold">(Pre-authorized)</span></strong>
                    </div>
                  </div>
                </div>

                <div className="max-w-md mx-auto flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingDoctor(null);
                      setBookingSuccess(false);
                      setConfirmedBookingData(null);
                    }}
                    className="flex-1 py-3 rounded-full bg-[#0FA87A] hover:bg-[#0C8F68] text-white text-xs font-black tracking-wide cursor-pointer transition shadow-md shadow-emerald-600/25"
                  >
                    Done & Return
                  </button>
                </div>
              </div>
            ) : (
              /* ── 2-Column Pure Glass Studio Form ── */
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/40 overflow-y-auto relative z-10">
                {/* ── Left Column: Doctor Spotlight + Mode + Calendar ── */}
                <div className="lg:col-span-5 p-5 sm:p-6 bg-white/20 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-white/40 flex flex-col space-y-4">
                  {/* 1. Doctor Spotlight Mini Glass Card */}
                  <div className="p-3.5 rounded-2xl bg-white/40 backdrop-blur-xl border border-white/60 shadow-[0_8px_24px_rgba(11,37,69,0.06),inset_0_1px_1px_rgba(255,255,255,0.85)] flex items-center gap-3">
                    <img
                      src={bookingDoctor.image || '/vigen-doctor-hero.jpg'}
                      alt={bookingDoctor.name}
                      className="w-14 h-14 rounded-xl object-cover border border-white/70 shadow-2xs shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-black text-[#0B2545] truncate">
                          {bookingDoctor.name}
                        </h4>
                        <span className="text-[10px] font-black text-emerald-950 bg-emerald-500/15 backdrop-blur-md px-2 py-0.5 rounded-full border border-emerald-400/40 shrink-0">
                          ₹{bookingDoctor.fee}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#076648] font-bold truncate mt-0.5">
                        {bookingDoctor.specialty}
                      </p>
                      <p className="text-[10px] text-slate-600 truncate font-medium">
                        {bookingDoctor.hospital}
                      </p>
                    </div>
                  </div>

                  {/* 2. Mode Selector: In-Clinic vs Video */}
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5">
                      Consultation Mode
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/30 backdrop-blur-md border border-white/50 shadow-inner">
                      <button
                        type="button"
                        onClick={() => setSelectedConsultationType('clinic')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          selectedConsultationType === 'clinic'
                            ? 'bg-white/80 backdrop-blur-md text-[#0B2545] font-black shadow-xs'
                            : 'text-slate-700 hover:text-slate-900 hover:bg-white/30'
                        }`}
                      >
                        <Building2 className={`w-3.5 h-3.5 ${selectedConsultationType === 'clinic' ? 'text-[#0FA87A]' : 'text-slate-500'}`} />
                        <span>In-Clinic Visit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedConsultationType('video')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          selectedConsultationType === 'video'
                            ? 'bg-white/80 backdrop-blur-md text-[#0B2545] font-black shadow-xs'
                            : 'text-slate-700 hover:text-slate-900 hover:bg-white/30'
                        }`}
                      >
                        <Video className={`w-3.5 h-3.5 ${selectedConsultationType === 'video' ? 'text-[#0FA87A]' : 'text-slate-500'}`} />
                        <span>Video Consult</span>
                      </button>
                    </div>
                  </div>

                  {/* 3. Interactive Visual Calendar */}
                  <div className="p-4 rounded-2xl bg-white/40 backdrop-blur-xl border border-white/60 shadow-[0_8px_24px_rgba(11,37,69,0.06),inset_0_1px_1px_rgba(255,255,255,0.85)] flex-1 flex flex-col justify-between">
                    <div>
                      {/* Calendar Month Header */}
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                            Choose Date
                          </span>
                          <h4 className="text-xs font-black text-[#0B2545] capitalize">
                            {calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                          </h4>
                        </div>

                        {/* Month Nav Arrows */}
                        <div className="flex items-center gap-1 bg-white/40 backdrop-blur-md p-0.5 rounded-xl border border-white/50">
                          {(() => {
                            const canGoPrev =
                              calendarMonth.getFullYear() > 2026 ||
                              (calendarMonth.getFullYear() === 2026 && calendarMonth.getMonth() > 9);
                            return (
                              <button
                                type="button"
                                disabled={!canGoPrev}
                                onClick={() => {
                                  if (canGoPrev) {
                                    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
                                  }
                                }}
                                className={`w-6 h-6 rounded-lg flex items-center justify-center transition cursor-pointer ${
                                  canGoPrev ? 'hover:bg-white/80 text-slate-700 shadow-2xs' : 'text-slate-300 cursor-not-allowed'
                                }`}
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => {
                              setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
                            }}
                            className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-white/80 text-slate-700 shadow-2xs transition cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Weekday Labels */}
                      <div className="grid grid-cols-7 gap-1 text-center mb-1">
                        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wkd) => (
                          <span key={wkd} className="text-[10px] font-bold text-slate-500 uppercase">
                            {wkd}
                          </span>
                        ))}
                      </div>

                      {/* Month Days Grid */}
                      {(() => {
                        const cYear = calendarMonth.getFullYear();
                        const cMonth = calendarMonth.getMonth();
                        const firstDayIndex = new Date(cYear, cMonth, 1).getDay();
                        const totalDays = new Date(cYear, cMonth + 1, 0).getDate();

                        const cells = [];
                        for (let i = 0; i < firstDayIndex; i++) {
                          cells.push(<div key={`empty-${i}`} className="h-8" />);
                        }

                        for (let d = 1; d <= totalDays; d++) {
                          const dateObj = new Date(cYear, cMonth, d);
                          const isPast = dateObj < new Date(2026, 9, 11);
                          const isSelected =
                            selectedCalendarDate &&
                            dateObj.toDateString() === selectedCalendarDate.toDateString();
                          const isToday = dateObj.toDateString() === TODAY_DATE.toDateString();

                          cells.push(
                            <button
                              key={`day-${d}`}
                              type="button"
                              disabled={isPast}
                              onClick={() => {
                                setSelectedCalendarDate(dateObj);
                                const available = getSlotsForDate(dateObj);
                                setSelectedTimeSlot(available.morning[0] || '10:00 AM');
                              }}
                              className={`h-8 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition relative group ${
                                isPast
                                  ? 'text-slate-400/50 cursor-not-allowed opacity-40'
                                  : isSelected
                                  ? 'bg-gradient-to-tr from-[#0C8F68] to-[#0FA87A] text-white font-black shadow-md shadow-emerald-500/35 ring-2 ring-emerald-300 scale-105'
                                  : 'text-slate-800 hover:bg-white/70 hover:text-[#0C8F68] cursor-pointer'
                              }`}
                            >
                              <span>{d}</span>
                              {!isPast && !isSelected && (
                                <span className="w-1 h-1 rounded-full bg-emerald-500" />
                              )}
                              {isToday && !isSelected && (
                                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400" />
                              )}
                            </button>
                          );
                        }

                        return <div className="grid grid-cols-7 gap-1">{cells}</div>;
                      })()}
                    </div>

                    {/* Calendar Selection Footer */}
                    <div className="mt-3 pt-2.5 border-t border-white/40 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 flex items-center gap-1 font-medium">
                        <CalendarDays className="w-3 h-3 text-[#0FA87A]" />
                        <span>{formatDisplayDate(selectedCalendarDate)}</span>
                      </span>
                      <span className="text-emerald-950 font-bold bg-emerald-500/15 backdrop-blur-md px-2 py-0.5 rounded-full border border-emerald-400/40 text-[10px]">
                        {getSlotsForDate(selectedCalendarDate).total} Slots Open
                      </span>
                    </div>
                  </div>
                </div>

                {/* ── Right Column: Slots Matrix + Modern Glass Form ── */}
                <div className="lg:col-span-7 p-5 sm:p-6 bg-white/25 backdrop-blur-xl flex flex-col justify-between space-y-4">
                  <form onSubmit={handleBookingSubmit} className="space-y-4">
                    {/* 1. Time Slots Section with Period Tabs */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#0FA87A]" />
                          <span>Select Available Time Slot</span>
                        </label>

                        {/* Period Filter Tabs */}
                        <div className="flex items-center gap-1 bg-white/40 backdrop-blur-md p-0.5 rounded-xl text-[10px] font-bold border border-white/50">
                          {[
                            { id: 'all', label: 'All' },
                            { id: 'morning', label: 'Morning', icon: Sunrise },
                            { id: 'afternoon', label: 'Afternoon', icon: Sun },
                            { id: 'evening', label: 'Evening', icon: Moon },
                          ].map((period) => {
                            const Icon = period.icon;
                            return (
                              <button
                                key={period.id}
                                type="button"
                                onClick={() => setSlotFilter(period.id)}
                                className={`px-2 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                                  slotFilter === period.id
                                    ? 'bg-white/90 text-slate-900 shadow-2xs font-black'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {Icon && <Icon className="w-2.5 h-2.5 text-[#0FA87A]" />}
                                <span>{period.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Dynamic Slots Grid */}
                      {(() => {
                        const daySlots = getSlotsForDate(selectedCalendarDate);
                        let displaySlots = [];
                        if (slotFilter === 'morning') displaySlots = daySlots.morning;
                        else if (slotFilter === 'afternoon') displaySlots = daySlots.afternoon;
                        else if (slotFilter === 'evening') displaySlots = daySlots.evening;
                        else displaySlots = [...daySlots.morning, ...daySlots.afternoon, ...daySlots.evening];

                        return (
                          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-2xl bg-white/30 backdrop-blur-xl border border-white/50 shadow-[inset_0_1px_2px_rgba(255,255,255,0.7)]">
                            {displaySlots.map((slot) => {
                              const isSlotSelected = selectedTimeSlot === slot;
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => setSelectedTimeSlot(slot)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                                    isSlotSelected
                                      ? 'bg-[#0FA87A] text-white shadow-md shadow-emerald-500/30 ring-2 ring-emerald-300 font-black'
                                      : 'bg-white/55 hover:bg-white/85 text-slate-800 border border-white/60 shadow-2xs'
                                  }`}
                                >
                                  {isSlotSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                  <span>{slot}</span>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>

                    {/* 2. Patient Booking Details */}
                    <div className="space-y-3 pt-1">
                      {/* Booking For Switcher */}
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                          Patient Information
                        </span>
                        <div className="flex items-center gap-1 bg-white/40 backdrop-blur-md p-0.5 rounded-lg text-[10px] font-bold border border-white/50">
                          <button
                            type="button"
                            onClick={() => setBookingFor('self')}
                            className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                              bookingFor === 'self'
                                ? 'bg-white/90 text-slate-900 shadow-2xs font-black'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            For Myself
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookingFor('family')}
                            className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                              bookingFor === 'family'
                                ? 'bg-white/90 text-slate-900 shadow-2xs font-black'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Family Member
                          </button>
                        </div>
                      </div>

                      {/* Name & Phone Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                            <User className="w-3 h-3 text-[#0FA87A]" />
                            <span>Full Name</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={patientName}
                            onChange={(e) => setPatientName(e.target.value)}
                            placeholder="e.g. Rahul Sharma"
                            className="w-full px-3 py-2 rounded-xl border border-white/70 bg-white/45 backdrop-blur-md text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] focus:bg-white/75 focus:ring-2 focus:ring-emerald-200/50 transition shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                            <Phone className="w-3 h-3 text-[#0FA87A]" />
                            <span>Phone Number</span>
                          </label>
                          <div className="flex rounded-xl border border-white/70 bg-white/45 backdrop-blur-md overflow-hidden focus-within:border-[#0FA87A] focus-within:bg-white/75 focus-within:ring-2 focus-within:ring-emerald-200/50 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)]">
                            <span className="px-2.5 py-2 text-xs font-bold text-slate-600 bg-white/60 border-r border-white/60 flex items-center select-none">
                              +91
                            </span>
                            <input
                              type="tel"
                              required
                              value={patientPhone}
                              onChange={(e) => setPatientPhone(e.target.value)}
                              placeholder="98765 43210"
                              className="w-full px-2.5 py-2 text-xs font-semibold focus:outline-none bg-transparent text-slate-900 placeholder:text-slate-400"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Quick Reason Pills */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                          <HeartPulse className="w-3 h-3 text-[#0FA87A]" />
                          <span>Purpose / Reason</span>
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            'General Consultation',
                            'Follow-up Visit',
                            'Prescription Refill',
                            'Report Review',
                            'Second Opinion',
                          ].map((reason) => (
                            <button
                              key={reason}
                              type="button"
                              onClick={() => setBookingReason(reason)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                bookingReason === reason
                                  ? 'bg-emerald-500/20 backdrop-blur-md text-[#076648] border border-emerald-400/60 font-black shadow-2xs'
                                  : 'bg-white/45 hover:bg-white/75 text-slate-700 border border-white/60'
                              }`}
                            >
                              {reason}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Details / Message for Doctor */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <FileText className="w-3 h-3 text-[#0FA87A]" />
                            <span>Additional Details / Symptoms</span>
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">Write anything for the doctor</span>
                        </label>
                        <textarea
                          rows={2}
                          value={bookingNotes}
                          onChange={(e) => setBookingNotes(e.target.value)}
                          placeholder={`Write any symptoms, medical history, medications, or questions for ${bookingDoctor?.name || 'the doctor'}...`}
                          className="w-full px-3 py-2 rounded-xl border border-white/70 bg-white/45 backdrop-blur-md text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A] focus:bg-white/75 focus:ring-2 focus:ring-emerald-200/50 transition shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] resize-none"
                        />
                      </div>
                    </div>

                    {/* 3. Assurance Trust Micro-bar */}
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 backdrop-blur-md border border-emerald-400/35 flex items-center gap-2 text-[10px] text-emerald-950 font-medium">
                      <ShieldCheck className="w-4 h-4 text-[#0FA87A] shrink-0" />
                      <span>
                        <strong>ABDM Verified:</strong> Zero pre-payment fee. Reschedule anytime with instant WhatsApp confirmation.
                      </span>
                    </div>

                    {/* 4. Glass Submit CTA Button */}
                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#0C8F68] to-[#0FA87A] hover:brightness-105 active:scale-[0.99] text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/35 border border-emerald-300/30 transition cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Confirm Appointment</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                      <span>₹{bookingDoctor.fee}</span>
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          6. DOCTOR PROFILE MODAL
      ───────────────────────────────────────────────────────────── */}
      {viewingProfileDoctor && (
        <div
          onClick={() => setViewingProfileDoctor(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-[32px] max-w-md w-full p-6 bg-white shadow-2xl border border-emerald-100 text-left relative animate-in zoom-in-95 duration-200"
          >
            <button
              type="button"
              onClick={() => setViewingProfileDoctor(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-4">
              <img
                src={viewingProfileDoctor.image}
                alt={viewingProfileDoctor.name}
                className="w-16 h-16 rounded-2xl object-cover border border-emerald-100"
              />
              <div>
                <h3 className="text-base font-black text-[#0B2545]">{viewingProfileDoctor.name}</h3>
                <p className="text-xs text-[#0FA87A] font-bold">{viewingProfileDoctor.specialty}</p>
                <div className="flex items-center gap-1.5 mt-1 text-xs">
                  <span className="font-bold text-amber-500">★ {viewingProfileDoctor.rating}</span>
                  <span className="text-slate-400">({viewingProfileDoctor.reviewsCount} reviews)</span>
                </div>
              </div>
            </div>

            <div className="my-4 pt-4 border-t border-slate-100 space-y-3 text-xs">
              <div>
                <span className="block font-bold text-[#0B2545]">Clinical Summary</span>
                <p className="text-slate-500 mt-0.5 leading-relaxed">{viewingProfileDoctor.about}</p>
              </div>

              <div>
                <span className="block font-bold text-[#0B2545]">Credentials & Affiliation</span>
                <p className="text-slate-500 mt-0.5">{viewingProfileDoctor.degree} • {viewingProfileDoctor.hospital}</p>
              </div>

              {viewingProfileDoctor.treatments && (
                <div>
                  <span className="block font-bold text-[#0B2545]">Focus Treatments</span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {viewingProfileDoctor.treatments.map((t) => (
                      <span key={t} className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#076648] text-[10px] font-bold">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                handleOpenBooking(viewingProfileDoctor);
                setViewingProfileDoctor(null);
              }}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#0C8F68] to-[#0FA87A] text-white text-xs font-black uppercase tracking-wider shadow-md hover:brightness-105 transition cursor-pointer"
            >
              Book Consultation
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
