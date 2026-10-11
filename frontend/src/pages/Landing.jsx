import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from 'framer-motion';
import gsap from 'gsap';
import PatientNavbar from '../components/navbar/PatientNavbar';
import HealthChronicle3D from '../components/landing/HealthChronicle3D';
import { useHomeData, HomeDataProvider } from '../services/home/HomeDataProvider';
import { listDiscoveryCities } from '../api/discovery';
import { resolveDoctorPortrait, generateDoctorAvatarSvg } from '../utils/doctorAvatar';
import ZoheacaLogo, { ZoheacaLogoMark } from '../components/brand/ZoheacaLogo';
import {
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Search,
  MapPin,
  Stethoscope,
  Building2,
  FlaskConical,
  Sparkles,
  Check,
  CheckCircle2,
  Plus,
  PlusCircle,
  MinusCircle,
  Star,
  Navigation,
  Layers,
  HeartPulse,
  Calendar,
  UserCheck,
  ArrowRight,
  FileText,
  Send,
  Heart,
  ShieldCheck,
  Pill,
  Activity,
  Users,
  Package,
  CreditCard,
  HelpCircle,
  PhoneCall,
  Info,
  Folder,
  Handshake,
  Play,
  Minus,
  TrendingUp,
  Clock,
  Zap,
  Award,
  Shield,
  Video,
  Shuffle,
  Radio,
  Crosshair,
  Compass,
  Bed,
  AlertCircle,
  Bot,
  Brain,
  Thermometer,
  Lock,
  Wifi,
  Battery,
  Globe,
  ArrowUpRight
} from 'lucide-react';

/**
 * Scroll-driven horizontal (Left → Right) text reveal heading component
 * Uses native background-clip: text with direct CSS variable updates on scroll.
 * Unfilled state: light gray (#CBD5E1)
 * Filled state: 100% original deep navy (#0B2854)
 */
function ScrollFillHeading({ children, className = '', as: Tag = 'h2' }) {
  const elRef = useRef(null);

  useEffect(() => {
    let ticking = false;

    const update = () => {
      const el = elRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      const start = vh * 0.92;
      const end = vh * 0.48;

      let progress = 0;
      if (rect.top <= end) {
        progress = 1;
      } else if (rect.top >= start) {
        progress = 0;
      } else {
        progress = (start - rect.top) / (start - end);
      }

      const percent = (progress * 100).toFixed(1);
      el.style.setProperty('--fill-p', `${percent}%`);
      if (progress >= 0.99) {
        el.style.webkitTextFillColor = 'currentColor';
        el.style.backgroundImage = 'none';
      } else {
        el.style.webkitTextFillColor = 'transparent';
        el.style.backgroundImage = 'linear-gradient(to right, #0B2545 0%, #0B2545 var(--fill-p, 0%), #CBD5E1 var(--fill-p, 0%), #CBD5E1 100%)';
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    update();
    const t1 = setTimeout(update, 50);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      clearTimeout(t1);
    };
  }, []);

  return (
    <Tag
      ref={elRef}
      className={`inline-block font-extrabold select-none ${className}`}
      style={{
        fontFamily: '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        fontWeight: 800,
        backgroundImage: 'linear-gradient(to right, #0B2545 0%, #0B2545 var(--fill-p, 0%), #CBD5E1 var(--fill-p, 0%), #CBD5E1 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        color: '#0B2545',
        display: 'inline-block',
      }}
    >
      {children}
    </Tag>
  );
}

/**
 * Bottom-up smooth reveal animation on scroll for "Zoheaca" (entire text all at once)
 * The entire text starts at translateY(55px) & opacity 0, then smoothly slides up to translateY(0) & opacity 1
 * Uses premium cubic-bezier ease-out.
 */
function StaggeredLettersZoheaca({ text = 'Zoheaca', className = '' }) {
  const containerRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`inline-block font-black tracking-tight leading-none select-none text-[#DCE5ED] transition-all ${className}`}
      style={{
        transform: inView ? 'translate3d(0, 0, 0)' : 'translate3d(0, 60px, 0)',
        opacity: inView ? 1 : 0,
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        transitionDuration: '1600ms',
        willChange: 'transform, opacity',
      }}
      aria-label={text}
    >
      {text}
    </div>
  );
}

/**
 * Animated number counter component (counts up on scroll into view)
 */
function AnimatedCounter({ end, suffix = '', inView, duration = 1600, startDelay = 0 }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;

    let startTime = null;
    let animationFrame;
    let delayTimeout;

    const startAnimation = () => {
      const animate = (currentTime) => {
        if (!startTime) startTime = currentTime;
        const progress = Math.min((currentTime - startTime) / duration, 1);

        // Premium easeOutExpo deceleration curve
        const easedProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        setCount(Math.floor(easedProgress * end));

        if (progress < 1) {
          animationFrame = requestAnimationFrame(animate);
        } else {
          setCount(end);
        }
      };

      animationFrame = requestAnimationFrame(animate);
    };

    if (startDelay > 0) {
      delayTimeout = setTimeout(startAnimation, startDelay);
    } else {
      startAnimation();
    }

    return () => {
      if (delayTimeout) clearTimeout(delayTimeout);
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, [inView, end, duration, startDelay]);

  return (
    <span>
      {count}
      {suffix}
    </span>
  );
}

/**
 * Scroll-driven continuous word-by-word progressive text reveal paragraph component
 * Naturally wraps words across all screen sizes while progressively revealing Left → Right on scroll.
 * Unfilled state: light gray (#CBD5E1) - exact same fadeaway tone as ScrollFillHeading
 * Filled state: deep navy (#0B2545)
 */
function ScrollFillParagraph({ text = '', className = '' }) {
  const containerRef = useRef(null);
  const words = text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    let animationFrameId = null;

    const update = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;

      // Start reveal when paragraph enters bottom 90% of viewport
      // Complete 100% fill when it reaches upper 22% of viewport
      const start = vh * 0.90;
      const end = vh * 0.22;

      let totalProgress = 0;
      if (rect.top <= end) {
        totalProgress = 1;
      } else if (rect.top >= start) {
        totalProgress = 0;
      } else {
        totalProgress = (start - rect.top) / (start - end);
      }

      const totalWords = words.length;
      const wordElements = containerRef.current.querySelectorAll('.scroll-fill-word');

      wordElements.forEach((el, index) => {
        // Smoothly overlapping window for seamless, silk-smooth reading reveal
        const overlap = 3.2;
        const wordStart = index / (totalWords + 1);
        const wordEnd = Math.min((index + overlap) / (totalWords + 1), 1);

        let wordProgress = 0;
        if (totalProgress >= wordEnd) {
          wordProgress = 1;
        } else if (totalProgress <= wordStart) {
          wordProgress = 0;
        } else {
          wordProgress = (totalProgress - wordStart) / (wordEnd - wordStart);
        }

        const percent = (wordProgress * 100).toFixed(2);
        el.style.setProperty('--fill-p', `${percent}%`);
      });
    };

    const onScroll = () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });

    update();
    const t1 = setTimeout(update, 50);
    const t2 = setTimeout(update, 200);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true });
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [words.length]);

  return (
    <p
      ref={containerRef}
      className={`leading-[1.58] select-none ${className}`}
      style={{
        fontFamily: '"Outfit", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {words.map((word, idx) => (
        <span
          key={idx}
          className="scroll-fill-word inline-block mr-[0.28em]"
          style={{
            backgroundImage: 'linear-gradient(to right, #0B2545 0%, #0B2545 var(--fill-p, 0%), #CBD5E1 var(--fill-p, 0%), #CBD5E1 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          {word}
        </span>
      ))}
    </p>
  );
}

// ── Elite Hero Framer Motion Variants ──
const heroStaggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

const heroFadeUp = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.85,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

// ── Doctor Showcase Section Framer Motion Variants ──
const doctorSectionContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const doctorFadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

const doctorChipPop = {
  hidden: { opacity: 0, scale: 0.88, y: 14 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 380,
      damping: 24,
    },
  },
};

const doctorCardPop = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

const doctorOrbitEntrance = {
  hidden: { opacity: 0, scale: 0.92, y: 24 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.85,
      ease: [0.16, 1, 0.3, 1],
      delay: 0.15,
    },
  },
};

// ── High Quality Dynamic Entrance Variants for How Zoheaca Works Cards ──
const worksZigzagVariants = [
  // Card 01 (Find): Smooth fluid entrance
  {
    hidden: { opacity: 0, y: 55, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.85,
        ease: [0.19, 1, 0.22, 1],
        delay: 0.08,
      },
    },
  },
  // Card 02 (Book): Smooth fluid entrance
  {
    hidden: { opacity: 0, y: 55, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.85,
        ease: [0.19, 1, 0.22, 1],
        delay: 0.18,
      },
    },
  },
  // Card 03 (Visit): Smooth fluid entrance
  {
    hidden: { opacity: 0, y: 55, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.85,
        ease: [0.19, 1, 0.22, 1],
        delay: 0.28,
      },
    },
  },
  // Card 04 (Manage): Smooth fluid entrance
  {
    hidden: { opacity: 0, y: 55, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.85,
        ease: [0.19, 1, 0.22, 1],
        delay: 0.38,
      },
    },
  },
];

const ICON_MAP = {
  HeartPulse,
  Stethoscope,
  Sparkles,
  Users,
  Activity,
  Brain,
  Building2,
  Award,
  Clock,
  FlaskConical,
  ShieldCheck,
  Zap,
  CheckCircle2,
};

const resolveIcon = (iconOrName) => {
  if (typeof iconOrName === 'function') return iconOrName;
  if (typeof iconOrName === 'string' && ICON_MAP[iconOrName]) return ICON_MAP[iconOrName];
  return Stethoscope;
};

function LandingContent() {
  const navigate = useNavigate();
  const {
    heroStats = [],
    trustMetrics = {},
    tabPlaceholders = {},
    trendingChips = [],
    searchSuggestions = {},
    specialistDisciplines = [],
    aboutStats = [],
    worksSteps = [],
    ecosystemDoctors = [],
    testimonials = [],
    faqs = [],
    partnerLogos = [],
    isDemo,
    isLoading,
  } = useHomeData();

  const [activeTab, setActiveTab] = useState('doctors');
  const [selectedSpecialistIndex, setSelectedSpecialistIndex] = useState(0);
  const [selectedConsultType, setSelectedConsultType] = useState('video');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('Today, 4:30 PM');
  const [isDoctorStudioHovered, setIsDoctorStudioHovered] = useState(false);

  // ── Auto-motion cycle for Doctor Spotlight & Clinical Details ──
  useEffect(() => {
    if (isDoctorStudioHovered || !specialistDisciplines.length) return;
    const interval = setInterval(() => {
      setSelectedSpecialistIndex((prev) => {
        const next = (prev + 1) % specialistDisciplines.length;
        if (specialistDisciplines[next]?.availableSlots?.length > 0) {
          setSelectedTimeSlot(specialistDisciplines[next].availableSlots[0]);
        }
        return next;
      });
    }, 5500);
    return () => clearInterval(interval);
  }, [isDoctorStudioHovered, specialistDisciplines]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);

  // Real Discovery* cities, straight from Postgres — the dropdown only
  // ever lists cities the provider-discovery catalogue actually covers
  // (Part 13: never silently search a city with no real data). Growing
  // coverage to more cities is a data insert, not a change here.
  const [discoveryCities, setDiscoveryCities] = useState([]);
  useEffect(() => {
    listDiscoveryCities()
      .then((cities) => {
        setDiscoveryCities(cities);
        if (cities.length > 0) setSelectedLocation(`${cities[0].displayName}, India`);
      })
      .catch(() => {});
  }, []);

  const [servicesInView, setServicesInView] = useState(false);
  const [aboutInView, setAboutInView] = useState(false);

  const [worksInView, setWorksInView] = useState(false);
  const [activeWorkCard, setActiveWorkCard] = useState(null);
  const [faqInView, setFaqInView] = useState(false);
  const [blogInView, setBlogInView] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const locationRef = useRef(null);
  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);
  const servicesRef = useRef(null);
  const aboutRef = useRef(null);
  const worksRef = useRef(null);
  const faqRef = useRef(null);
  const blogRef = useRef(null);

  // Horizontal Pinned Scroll Animation Controls with buttery smooth, zero-lag GPU spring physics
  const aboutPinRef = useRef(null);
  const { scrollYProgress: aboutScrollProgress } = useScroll({
    target: aboutPinRef,
    offset: ['start start', 'end end'],
  });
  const aboutSmoothProgress = useSpring(aboutScrollProgress, {
    stiffness: 240,
    damping: 30,
    mass: 0.1,
    restDelta: 0.0005,
  });
  const aboutX = useTransform(aboutSmoothProgress, [0.08, 0.92], ['0%', '-50%']);

  const worksPinRef = useRef(null);
  const { scrollYProgress: worksScrollProgress } = useScroll({
    target: worksPinRef,
    offset: ['start start', 'end end'],
  });
  const worksSmoothProgress = useSpring(worksScrollProgress, {
    stiffness: 240,
    damping: 30,
    mass: 0.1,
    restDelta: 0.0005,
  });
  const worksX = useTransform(worksSmoothProgress, [0.08, 0.92], ['0%', '-50%']);

  // Cycling placeholder example searches on focus when input is empty
  useEffect(() => {
    if (!isSearchFocused || searchQuery.trim() !== '') {
      return;
    }
    const timer = setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % 4);
    }, 2500);
    return () => clearInterval(timer);
  }, [isSearchFocused, searchQuery, activeTab]);

  // Handle outside clicks to close location dropdown & live search results
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (locationRef.current && !locationRef.current.contains(e.target)) {
        setLocationDropdownOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const locations = discoveryCities.map((c) => `${c.displayName}, India`);

  // Scroll Reveal Observer for "Find the care you need" Section
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setServicesInView(true);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    if (servicesRef.current) {
      observer.observe(servicesRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Scroll Reveal for "About Us" Section (As soon as seen, immediately glides to top center with smooth animation)
  // Scroll Observer for "About Us" Section (Smooth, non-blocking IntersectionObserver)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAboutInView(true);
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    if (aboutRef.current) {
      observer.observe(aboutRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  // Scroll Reveal Observer for "How Zoheaca works" Section
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setWorksInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    if (worksRef.current) {
      observer.observe(worksRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Scroll Reveal Observer for "Frequently Asked Questions" Section
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setFaqInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    if (faqRef.current) {
      observer.observe(faqRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Scroll Reveal Observer for "Health Blogs & Insights" Section
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setBlogInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    if (blogRef.current) {
      observer.observe(blogRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const handleSearch = (e) => {
    e?.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery) params.append('query', searchQuery);
    if (selectedLocation) params.append('location', selectedLocation);
    if (activeTab === 'hospitals') {
      navigate(`/search/hospitals?${params.toString()}`);
    } else if (activeTab === 'labs') {
      navigate(`/search/labs?${params.toString()}`);
    } else {
      navigate(`/search/doctors?${params.toString()}`);
    }
  };

  const tabs = [
    {
      id: 'doctors',
      label: 'Doctors',
      icon: Stethoscope,
      placeholder: 'Search doctors, specialties, hospitals or tests',
    },
    {
      id: 'hospitals',
      label: 'Hospitals',
      icon: Building2,
      placeholder: 'Search hospitals, clinics or medical centers',
    },
    {
      id: 'labs',
      label: 'Labs & Tests',
      icon: FlaskConical,
      placeholder: 'Search lab tests, diagnostics, MRI, Blood tests',
    },
  ];

  const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0];

  const popularChips = (trendingChips && trendingChips.length > 0) ? trendingChips : [
    { label: 'Cardiologist', tab: 'doctors' },
    { label: 'Pediatrician', tab: 'doctors' },
    { label: 'Dermatologist', tab: 'doctors' },
    { label: 'Full Body Checkup', tab: 'labs' },
    { label: 'Apollo Hospital', tab: 'hospitals' },
    { label: 'MRI Brain Scan', tab: 'labs' },
    { label: 'Orthopedic Surgeon', tab: 'doctors' },
  ];

  const currentTabSuggestions = searchSuggestions[activeTab] || searchSuggestions.doctors || [];
  const filteredSuggestions = searchQuery.trim()
    ? currentTabSuggestions.filter((item) =>
        item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.specialty?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.hospital?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tag?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : currentTabSuggestions.slice(0, 3);

  return (
    <div className="w-full min-h-screen bg-white flex flex-col font-sans selection:bg-emerald-100">
      <PatientNavbar activePage="" theme="green" />

      {/* ── 1. Premium Rounded Healthcare Hero Section (Single Viewport Fit) ── */}
      <section className="relative z-40 w-full px-2 sm:px-4 lg:px-6 pt-2 sm:pt-3 pb-4 bg-[#f4fbf8] flex flex-col items-center">

        {/* ── Outer Hero Container with Premium Mint/Green Gradient & Rounded Corners ── */}
        <div className="relative w-full max-w-[1400px] rounded-[28px] sm:rounded-[38px] lg:rounded-[44px] flex flex-col justify-between px-4 sm:px-6 lg:px-7 pt-4 sm:pt-6 lg:pt-7 pb-7 sm:pb-9 lg:pb-11 select-none shadow-xl shadow-emerald-900/8"
          style={{ background: 'radial-gradient(ellipse 80% 90% at 75% 50%, #b8edd9 0%, #d4f2e7 20%, #e8f8f2 45%, #f0faf6 65%, #f7fdf9 100%)' }}
        >
          {/* Background Clipped Decorative Layer (contains glows, waves and rings without clipping search dropdowns) */}
          <div className="absolute inset-0 rounded-[28px] sm:rounded-[38px] lg:rounded-[44px] overflow-hidden pointer-events-none -z-0">
            {/* ── Premium Mint Atmospheric Layered Radial Glows ── */}
            <div className="absolute -top-16 -right-16 w-[500px] h-[500px] rounded-full blur-[100px]" style={{ background: 'radial-gradient(circle, rgba(16,168,122,0.22) 0%, rgba(16,168,122,0.06) 60%, transparent 100%)' }} />
            <div className="absolute top-1/4 right-1/4 w-[380px] h-[380px] rounded-full blur-[80px]" style={{ background: 'radial-gradient(circle, rgba(16,168,122,0.18) 0%, transparent 70%)' }} />
            <div className="absolute bottom-0 left-0 w-[500px] h-[300px] rounded-full blur-[90px]" style={{ background: 'radial-gradient(ellipse, rgba(16,168,122,0.12) 0%, transparent 70%)' }} />
            <div className="absolute top-0 left-1/3 w-[320px] h-[200px] rounded-full blur-[60px]" style={{ background: 'radial-gradient(ellipse, rgba(255,255,255,0.7) 0%, transparent 80%)' }} />

            {/* ── Large Flowing Organic Wave Shape ── */}
            <div className="absolute inset-0">
              <svg className="absolute bottom-0 left-0 w-full h-[55%] opacity-40" viewBox="0 0 1440 320" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M0,160 C200,240 400,80 600,160 C800,240 1000,80 1200,140 C1320,175 1400,200 1440,200 L1440,320 L0,320 Z" fill="rgba(16,168,122,0.08)" />
                <path d="M0,200 C180,130 380,280 600,200 C820,120 1060,260 1300,190 L1440,180 L1440,320 L0,320 Z" fill="rgba(16,168,122,0.06)" />
              </svg>
            </div>

            {/* ── Hairline Decorative Vectors, Dots & Medical Pluses ── */}
            <div className="absolute inset-0">
              {/* Dot grid left */}
              <div className="absolute top-20 left-8 grid grid-cols-4 gap-[7px] opacity-25">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span key={i} className="w-[5px] h-[5px] rounded-full bg-emerald-700/60" />
                ))}
              </div>
              {/* Dot grid mid-right */}
              <div className="absolute top-[48%] right-[34%] grid grid-cols-4 gap-[7px] opacity-20">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span key={i} className="w-[5px] h-[5px] rounded-full bg-emerald-700/50" />
                ))}
              </div>

              {/* Medical Plus accents */}
              <Plus className="absolute top-[22%] left-[34%] w-5 h-5 text-emerald-600/35" />
              <Plus className="absolute top-[38%] right-[26%] w-4 h-4 text-emerald-500/25" />
              <Plus className="absolute bottom-[28%] left-[24%] w-4 h-4 text-emerald-600/30" />

              {/* Concentric Medical Rings around doctor area — mint/green strokes matching Image 2 */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1440 780" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
                {/* Large dashed outer ring */}
                <circle cx="1060" cy="370" r="295" stroke="rgba(16,168,122,0.18)" strokeWidth="1.2" strokeDasharray="7 7" />
                {/* Medium solid ring */}
                <circle cx="1060" cy="370" r="210" stroke="rgba(16,168,122,0.14)" strokeWidth="1" />
                {/* Inner ring */}
                <circle cx="1060" cy="370" r="140" stroke="rgba(16,168,122,0.12)" strokeWidth="1" />
              </svg>

              {/* Subtle ambient arc across hero */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1440 780" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
                <path
                  d="M 120 180 Q 720 380 1320 220"
                  stroke="rgba(16,168,122,0.20)"
                  strokeWidth="1.2"
                  strokeDasharray="4 6"
                  fill="none"
                />
              </svg>
            </div>
          </div>

          {/* ── 2. Main Hero Two-Sided Content (Left: Content, Right: Doctor) ── */}
          <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center w-full max-w-[1300px] mx-auto my-auto py-2 sm:py-3 lg:py-4">

            {/* ── LEFT COLUMN: Headline & CTA & Trust Card (52-55%) ── */}
            <motion.div
              variants={heroStaggerContainer}
              initial="hidden"
              animate="visible"
              className="lg:col-span-7 relative flex flex-col items-start text-left z-20 pr-0 lg:pr-4 -mt-2 sm:-mt-4 lg:-mt-7 xl:-mt-8"
            >
              {/* Ambient Defocused Backlight Aura behind typography */}
              <div
                aria-hidden="true"
                className="absolute -top-16 -left-12 w-[520px] h-[360px] rounded-full pointer-events-none -z-10"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(16, 168, 122, 0.22) 0%, rgba(37, 99, 235, 0.08) 50%, transparent 70%)',
                  filter: 'blur(64px)',
                }}
              />

              {/* Subtle top-left dots pattern matching reference */}
              <div className="flex gap-2 mb-3 opacity-30 select-none pointer-events-none">
                <div className="flex flex-col gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                </div>
              </div>

              {/* Pill badge: YOUR HEALTH. OUR PRIORITY. • 24/7 Verified Care */}
              <motion.div
                variants={heroFadeUp}
                className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-[#10B981]/30 shadow-xs mb-5 sm:mb-6"
              >
                <span className="w-2 h-2 rounded-full bg-[#059669]" />
                <span className="text-[11px] sm:text-xs font-extrabold tracking-wider text-[#059669] uppercase font-['Urbanist',sans-serif]">
                  YOUR HEALTH. OUR PRIORITY.
                </span>
                <span className="text-slate-300 font-bold">•</span>
                <span className="text-[11px] sm:text-xs font-medium text-slate-500">
                  24/7 Verified Care
                </span>
              </motion.div>

              {/* Main Confident Healthcare Headline */}
              <motion.h1
                variants={heroFadeUp}
                className="relative text-3xl sm:text-4xl md:text-5xl lg:text-[54px] xl:text-[62px] 2xl:text-[68px] font-extrabold tracking-[-0.035em] leading-[1.08] mb-4 sm:mb-5 font-['Urbanist',sans-serif]"
              >
                <span className="text-shimmer-navy block w-fit whitespace-nowrap">
                  Compassionate Care.
                </span>
                <span className="text-shimmer-emerald block w-fit mt-1 sm:mt-1.5 whitespace-nowrap">
                  Advanced Excellence.
                </span>
              </motion.h1>

              {/* Supporting Subtitle */}
              <motion.p
                variants={heroFadeUp}
                className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl mb-7 sm:mb-8"
              >
                Connect with trusted doctors, book appointments instantly and manage your healthcare journey with confidence.
              </motion.p>

              {/* Action Buttons with Micro-interactions */}
              <motion.div variants={heroFadeUp} className="flex flex-wrap items-center gap-4 mb-7 sm:mb-9">
                {/* Primary Button */}
                <motion.div
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                >
                  <Link
                    to="/find-doctors"
                    className="px-7 sm:px-8 py-3.5 sm:py-4 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-base shadow-[0_10px_25px_-5px_rgba(15,168,122,0.38)] hover:shadow-[0_14px_30px_-5px_rgba(15,168,122,0.48)] transition-all flex items-center gap-2.5 cursor-pointer group"
                  >
                    <Calendar className="w-5 h-5 transition-transform group-hover:scale-110" />
                    <span>Book Appointment</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </motion.div>

                {/* Secondary Button */}
                <motion.div
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                >
                  <Link
                    to="/contact"
                    className="px-7 sm:px-8 py-3.5 sm:py-4 rounded-full bg-white hover:bg-slate-50 text-[#0A192F] font-bold text-base border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-md transition-all flex items-center gap-2.5 cursor-pointer group"
                  >
                    <PhoneCall className="w-4 h-4 text-[#10B981] transition-transform group-hover:scale-110" />
                    <span>Talk to an Expert</span>
                  </Link>
                </motion.div>
              </motion.div>

              {/* Single Glassy Capsule Trust Card matching reference image */}
              <motion.div
                variants={heroFadeUp}
                whileHover={{ y: -2, transition: { duration: 0.2 } }}
                className="bg-white/80 backdrop-blur-md rounded-full border border-white/90 shadow-[0_10px_35px_-5px_rgba(0,0,0,0.05),0_2px_10px_rgba(0,0,0,0.02)] px-5 sm:px-6 py-3.5 inline-flex items-center gap-4 sm:gap-5"
              >
                {/* Left: Overlapping Avatars + 12K Badge */}
                <div className="flex items-center -space-x-2.5 shrink-0">
                  <img
                    src="/avatar-vikram.jpg"
                    alt="Patient"
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-white shadow-xs"
                  />
                  <img
                    src="/avatar-ananya.jpg"
                    alt="Doctor"
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-white shadow-xs"
                  />
                  <img
                    src="/patient-david-kim.jpg"
                    alt="Patient"
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-white shadow-xs"
                  />
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#D1FAE5] border-2 border-white flex items-center justify-center text-[#059669] font-extrabold text-xs tracking-tight shadow-xs">
                    12K
                  </div>
                </div>

                {/* Right: Text & Rating */}
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-base sm:text-[17px] font-extrabold text-[#0A192F] tracking-tight">
                      Trusted by 185K+ patients
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#10B981] inline-block shrink-0" />
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5">
                    <span className="text-xs sm:text-sm font-bold text-slate-800">4.8/5</span>
                    <span className="text-xs text-slate-500 font-medium">rating</span>
                    <div className="flex text-amber-400 gap-0.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    </div>
                    <span className="text-xs text-slate-300">|</span>
                    <span className="text-xs text-slate-400 font-normal">100% verified</span>
                  </div>
                </div>
              </motion.div>

            </motion.div>

            {/* ── RIGHT COLUMN: Clean Hero Doctor Presentation ── */}
            <div className="lg:col-span-5 relative flex items-end justify-center lg:justify-end z-20 min-h-[440px] sm:min-h-[500px] lg:min-h-[560px]">

              {/* Right edge vertical text strip matching Image 2 */}
              <div className="hidden xl:flex absolute -right-4 2xl:-right-8 bottom-[24%] flex-col items-center gap-1.5 z-30 opacity-60 select-none pointer-events-none">
                <span className="text-[9px] font-bold tracking-[0.24em] text-emerald-700/70 uppercase" style={{ writingMode: 'vertical-rl' }}>People</span>
                <span className="w-px h-4 bg-emerald-600/30" />
                <span className="text-[9px] font-bold tracking-[0.24em] text-emerald-700/70 uppercase" style={{ writingMode: 'vertical-rl' }}>Technology</span>
                <span className="w-px h-4 bg-emerald-600/30" />
                <span className="text-[9px] font-bold tracking-[0.24em] text-emerald-700/70 uppercase" style={{ writingMode: 'vertical-rl' }}>A Healthier World</span>
              </div>

              {/* Clean Doctor Presentation Container */}
              <div className="relative flex items-end justify-center w-full max-w-[380px] sm:max-w-[460px] lg:max-w-[520px] xl:max-w-[580px] 2xl:max-w-[620px]">
                <img
                  src="/doctor-hero-blended.png"
                  alt="Zoheaca Doctor"
                  className="relative w-full max-h-[480px] lg:max-h-[520px] xl:max-h-[560px] h-auto object-contain object-bottom drop-shadow-[0_24px_40px_rgba(16,168,122,0.18)] pointer-events-none select-none [mask-image:linear-gradient(to_bottom,black_88%,transparent_100%)]"
                />
              </div>

            </div>

          </div>

          {/* ── 4. Integrated Glassmorphism Search Section (Inside Bottom of Hero Container) ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            className="relative z-30 w-full max-w-[1280px] mx-auto -mt-2 sm:-mt-4 lg:-mt-6 xl:-mt-8 mb-2 sm:mb-3 bg-white/75 backdrop-blur-xl border border-white/90 rounded-[28px] sm:rounded-[32px] px-5 sm:px-8 pt-5 sm:pt-6 pb-5 sm:pb-6 shadow-[0_20px_50px_rgba(0,0,0,0.06),0_2px_12px_rgba(0,0,0,0.03),inset_0_1px_2px_rgba(255,255,255,0.95)] transition-all duration-300 shrink-0 select-none"
          >
            {/* Centered Category Tabs with Smooth Sliding Pill Indicator */}
            <div className="flex items-center justify-center gap-2 sm:gap-3 mb-5 sm:mb-6 overflow-x-auto no-scrollbar">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-2 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 whitespace-nowrap cursor-pointer rounded-full outline-none focus:outline-none focus-visible:outline-none focus:ring-0 select-none ${
                      isActive
                        ? 'text-[#0FA87A]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeHeroSearchTab"
                        className="absolute inset-0 bg-[#EBF9F3] border border-[#10B981]/30 rounded-full shadow-xs -z-0"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}
                    <Icon
                      className={`w-4 h-4 relative z-10 transition-colors duration-200 ${
                        isActive ? 'text-[#0FA87A]' : 'text-slate-400'
                      }`}
                    />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Controls Form */}
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-center gap-3 sm:gap-3.5">
              {/* 1. Search Input Field */}
              <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={currentTab.placeholder}
                  className="w-full h-12 sm:h-[50px] pl-11 pr-4 rounded-2xl bg-white/80 hover:bg-white focus:bg-white backdrop-blur-md border border-white/95 hover:border-slate-300/80 focus:border-[#0FA87A] text-slate-800 placeholder:text-slate-400 text-xs sm:text-sm font-normal outline-none transition shadow-[0_2px_10px_rgba(0,0,0,0.03),inset_0_1px_1px_rgba(255,255,255,0.8)] focus:ring-2 focus:ring-[#0FA87A]/15"
                />
              </div>

              {/* 2. Location Selector with Dropdown */}
              <div className="relative w-full sm:w-[220px] md:w-[230px] shrink-0" ref={locationRef}>
                <button
                  type="button"
                  onClick={() => setLocationDropdownOpen(!locationDropdownOpen)}
                  className="w-full h-12 sm:h-[50px] px-4 rounded-2xl bg-white/80 hover:bg-white focus:bg-white backdrop-blur-md border border-white/95 hover:border-slate-300/80 text-slate-800 text-xs sm:text-sm font-medium flex items-center justify-between transition shadow-[0_2px_10px_rgba(0,0,0,0.03),inset_0_1px_1px_rgba(255,255,255,0.8)] cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus:border-[#0FA87A] focus:ring-2 focus:ring-[#0FA87A]/15"
                >
                  <div className="flex items-center gap-2 truncate">
                    <MapPin className="w-4 h-4 text-[#0FA87A] shrink-0" />
                    <span className="truncate text-slate-700">{selectedLocation}</span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      locationDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Location Dropdown Menu */}
                {locationDropdownOpen && (
                  <div className="absolute left-0 right-0 top-14 z-50 bg-white/95 backdrop-blur-xl border border-white/90 rounded-2xl shadow-[0_20px_40px_-10px_rgba(0,0,0,0.12)] p-1.5 animate-in fade-in zoom-in-95">
                    <div className="text-[10px] font-semibold text-slate-400 px-3 py-1 uppercase tracking-wider">
                      Select Location
                    </div>
                    {locations.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => {
                          setSelectedLocation(loc);
                          setLocationDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 text-xs rounded-xl text-left transition cursor-pointer outline-none focus:outline-none ${
                          selectedLocation === loc
                            ? 'bg-emerald-50 text-[#0FA87A] font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{loc}</span>
                        {selectedLocation === loc && <Check className="w-3.5 h-3.5 text-[#0FA87A]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Search Action Button */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                className="w-full sm:w-[130px] h-12 sm:h-[50px] rounded-2xl bg-gradient-to-r from-[#0FA87A] to-[#0ba074] hover:from-[#0ea273] hover:to-[#098b63] text-white font-semibold text-xs sm:text-sm shadow-[0_8px_20px_-4px_rgba(15,168,122,0.4)] hover:shadow-[0_10px_24px_-4px_rgba(15,168,122,0.5)] transition-all flex items-center justify-center shrink-0 cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-[#0FA87A]/25"
              >
                Search
              </motion.button>
            </form>
          </motion.div>

          {/* ── 5. Hero Stats & Trust Metrics Glass Ribbon (Fills first screen with vibrant credibility) ── */}
          <div className="relative z-20 w-full max-w-[1300px] mx-auto mt-4 sm:mt-6 pt-3.5 border-t border-emerald-900/10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {(Array.isArray(heroStats) ? heroStats : []).map((stat, idx) => {
                const StatIcon = resolveIcon(stat.icon || stat.iconName);
                const colorClasses = {
                  emerald: 'bg-emerald-50 text-[#0FA87A] border-emerald-100/60',
                  blue: 'bg-emerald-50 text-[#006591] border-emerald-100/60',
                  amber: 'bg-amber-50 text-amber-600 border-amber-100/60',
                  teal: 'bg-teal-50 text-teal-600 border-teal-100/60',
                }[stat.color || 'emerald'] || 'bg-emerald-50 text-[#0FA87A] border-emerald-100/60';

                return (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-2xs">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs border ${colorClasses}`}>
                      <StatIcon className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="text-lg sm:text-xl font-black text-[#0B2545] tracking-tight leading-none">{stat.value}</div>
                      <div className="text-[11px] sm:text-xs text-slate-600 font-semibold mt-0.5">{stat.label}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </section>

      {/* ── 5. "Find the care you need" Section (Clean White Background with Scroll Motion) ── */}
      <section ref={servicesRef} className="relative z-30 w-full bg-white py-16 sm:py-20 px-4 sm:px-6 lg:px-10 overflow-hidden border-t border-slate-100">

        <div className="max-w-[1420px] mx-auto relative z-10">

          {/* Section Header with Scroll-Driven Text Fill */}
          <div className="mb-10 sm:mb-12 text-left">
            <ScrollFillHeading className="text-3xl sm:text-4xl lg:text-[46px] xl:text-[52px] font-extrabold tracking-[-0.035em] leading-[1.12]">
              Find the care you need
            </ScrollFillHeading>
            <p className="text-sm sm:text-base text-[#556987] font-normal mt-2.5 max-w-2xl leading-relaxed">
              Choose from a wide range of healthcare services tailored for you.
            </p>
          </div>

          {/* 4 Staggered Animated Service Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7 lg:gap-8">

            {/* Card 1: Find a Doctor */}
            <div className={`group relative bg-white rounded-[28px] p-7 sm:p-8 border border-slate-200/85 hover:border-emerald-400/90 shadow-sm hover:shadow-[0_24px_48px_-10px_rgba(16,168,122,0.24),0_10px_20px_-5px_rgba(11,37,69,0.06)] hover:-translate-y-3.5 hover:scale-[1.04] hover:z-20 transition-all duration-300 ease-out flex flex-col justify-between h-[300px] sm:h-[315px] lg:h-[320px] overflow-hidden cursor-pointer ${servicesInView ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-14 scale-95'}`}>

              {/* Soft Ambient Backlight Aura (Gentle Shine) */}
              <div className="absolute -inset-1 rounded-[30px] bg-gradient-to-r from-emerald-400/20 via-teal-300/25 to-emerald-400/20 opacity-0 group-hover:opacity-75 blur-md transition-opacity duration-300 pointer-events-none -z-10" />

              {/* Background Layer: 1st Page Hero Radial Gradient on Hover */}
              <div
                className="absolute inset-0 rounded-[28px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out pointer-events-none -z-0"
                style={{
                  background: 'radial-gradient(ellipse 85% 95% at 75% 50%, #b8edd9 0%, #d4f2e7 25%, #e8f8f2 50%, #f0faf6 75%, #f7fdf9 100%)',
                }}
              />

              {/* Delicate Specular Shining Light Glint */}
              <div
                className="absolute top-0 right-0 w-52 h-52 rounded-full blur-2xl opacity-0 group-hover:opacity-60 transition-opacity duration-400 pointer-events-none -z-0"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(16,168,122,0.22) 45%, transparent 70%)' }}
              />

              {/* Subtle Top-Edge Specular Glass Gleam */}
              <div className="absolute inset-x-0 top-0 h-[45%] rounded-t-[28px] bg-gradient-to-b from-white/55 via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-0" />

              {/* Subtle Delicate Light Sweep on Hover */}
              <div className="absolute inset-0 rounded-[28px] overflow-hidden pointer-events-none z-0">
                <div className="absolute top-0 bottom-0 left-0 w-[55%] bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-[360%] transition-transform duration-1000 ease-out pointer-events-none" />
              </div>

              {/* Card Header & Description */}
              <div className="relative z-10 max-w-[62%]">
                <h3 className="text-xl sm:text-[22px] font-bold text-[#0B2854] tracking-tight group-hover:text-[#0A7A58] transition-colors duration-200">
                  Find a Doctor
                </h3>
                <p className="text-sm text-[#556987] font-normal mt-2.5 leading-relaxed">
                  Consult with expert doctors across specialties.
                </p>
              </div>

              {/* Lower-left CTA */}
              <div className="relative z-10 mt-auto">
                <Link
                  to="/find-doctors"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0FA87A] group-hover:text-[#0A7A58] transition-all"
                >
                  <span>Explore doctors</span>
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">→</span>
                </Link>
              </div>

              {/* Top-Right Circular Arrow Button */}
              <div className="absolute top-6 right-6 w-9 h-9 rounded-full bg-slate-50 border border-slate-200/80 text-[#0FA87A] shadow-2xs group-hover:bg-[#0FA87A] group-hover:text-white group-hover:border-[#0FA87A] group-hover:scale-110 group-hover:shadow-md group-hover:shadow-emerald-700/30 flex items-center justify-center transition-all duration-300 z-10">
                <svg className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 17L17 7M17 7H7M17 7V17" />
                </svg>
              </div>

              {/* Seamless Transparent Doctor Cutout with Pop-out lift & zoom */}
              <img
                src="/card-doctor-transparent.png"
                alt="Find a Doctor"
                className="absolute -bottom-1 -right-1 w-38 h-38 sm:w-44 sm:h-44 object-contain object-bottom pointer-events-none group-hover:scale-115 group-hover:-translate-y-3 transition-all duration-300 drop-shadow-md z-10"
              />
            </div>

            {/* Card 2: Find a Hospital */}
            <div className={`group relative bg-white rounded-[28px] p-7 sm:p-8 border border-slate-200/85 hover:border-emerald-400/90 shadow-sm hover:shadow-[0_24px_48px_-10px_rgba(16,168,122,0.24),0_10px_20px_-5px_rgba(11,37,69,0.06)] hover:-translate-y-3.5 hover:scale-[1.04] hover:z-20 transition-all duration-300 ease-out flex flex-col justify-between h-[300px] sm:h-[315px] lg:h-[320px] overflow-hidden cursor-pointer ${servicesInView ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-14 scale-95'}`}>

              {/* Soft Ambient Backlight Aura (Gentle Shine) */}
              <div className="absolute -inset-1 rounded-[30px] bg-gradient-to-r from-emerald-400/20 via-teal-300/25 to-emerald-400/20 opacity-0 group-hover:opacity-75 blur-md transition-opacity duration-300 pointer-events-none -z-10" />

              {/* Background Layer: 1st Page Hero Radial Gradient on Hover */}
              <div
                className="absolute inset-0 rounded-[28px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out pointer-events-none -z-0"
                style={{
                  background: 'radial-gradient(ellipse 85% 95% at 75% 50%, #b8edd9 0%, #d4f2e7 25%, #e8f8f2 50%, #f0faf6 75%, #f7fdf9 100%)',
                }}
              />

              {/* Delicate Specular Shining Light Glint */}
              <div
                className="absolute top-0 right-0 w-52 h-52 rounded-full blur-2xl opacity-0 group-hover:opacity-60 transition-opacity duration-400 pointer-events-none -z-0"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(16,168,122,0.22) 45%, transparent 70%)' }}
              />

              {/* Subtle Top-Edge Specular Glass Gleam */}
              <div className="absolute inset-x-0 top-0 h-[45%] rounded-t-[28px] bg-gradient-to-b from-white/55 via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-0" />

              {/* Subtle Delicate Light Sweep on Hover */}
              <div className="absolute inset-0 rounded-[28px] overflow-hidden pointer-events-none z-0">
                <div className="absolute top-0 bottom-0 left-0 w-[55%] bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-[360%] transition-transform duration-1000 ease-out pointer-events-none" />
              </div>

              {/* Card Header & Description */}
              <div className="relative z-10 max-w-[62%]">
                <h3 className="text-xl sm:text-[22px] font-bold text-[#0B2854] tracking-tight group-hover:text-[#0A7A58] transition-colors duration-200">
                  Find a Hospital
                </h3>
                <p className="text-sm text-[#556987] font-normal mt-2.5 leading-relaxed">
                  Discover top hospitals and clinics near you.
                </p>
              </div>

              {/* Lower-left CTA */}
              <div className="relative z-10 mt-auto">
                <Link
                  to="/hospitals"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0FA87A] group-hover:text-[#0A7A58] transition-all"
                >
                  <span>Explore hospitals</span>
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">→</span>
                </Link>
              </div>

              {/* Top-Right Circular Arrow Button */}
              <div className="absolute top-6 right-6 w-9 h-9 rounded-full bg-slate-50 border border-slate-200/80 text-[#0FA87A] shadow-2xs group-hover:bg-[#0FA87A] group-hover:text-white group-hover:border-[#0FA87A] group-hover:scale-110 group-hover:shadow-md group-hover:shadow-emerald-700/30 flex items-center justify-center transition-all duration-300 z-10">
                <svg className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 17L17 7M17 7H7M17 7V17" />
                </svg>
              </div>

              {/* Seamless Transparent Hospital 3D Cutout with Pop-out lift & zoom */}
              <img
                src="/card-hospital-transparent.png"
                alt="Find a Hospital"
                className="absolute -bottom-1 -right-1 w-38 h-38 sm:w-44 sm:h-44 object-contain object-bottom pointer-events-none group-hover:scale-115 group-hover:-translate-y-3 transition-all duration-300 drop-shadow-md z-10"
              />
            </div>

            {/* Card 3: Lab Tests */}
            <div className={`group relative bg-white rounded-[28px] p-7 sm:p-8 border border-slate-200/85 hover:border-emerald-400/90 shadow-sm hover:shadow-[0_24px_48px_-10px_rgba(16,168,122,0.24),0_10px_20px_-5px_rgba(11,37,69,0.06)] hover:-translate-y-3.5 hover:scale-[1.04] hover:z-20 transition-all duration-300 ease-out flex flex-col justify-between h-[300px] sm:h-[315px] lg:h-[320px] overflow-hidden cursor-pointer ${servicesInView ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-14 scale-95'}`}>

              {/* Soft Ambient Backlight Aura (Gentle Shine) */}
              <div className="absolute -inset-1 rounded-[30px] bg-gradient-to-r from-emerald-400/20 via-teal-300/25 to-emerald-400/20 opacity-0 group-hover:opacity-75 blur-md transition-opacity duration-300 pointer-events-none -z-10" />

              {/* Background Layer: 1st Page Hero Radial Gradient on Hover */}
              <div
                className="absolute inset-0 rounded-[28px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out pointer-events-none -z-0"
                style={{
                  background: 'radial-gradient(ellipse 85% 95% at 75% 50%, #b8edd9 0%, #d4f2e7 25%, #e8f8f2 50%, #f0faf6 75%, #f7fdf9 100%)',
                }}
              />

              {/* Delicate Specular Shining Light Glint */}
              <div
                className="absolute top-0 right-0 w-52 h-52 rounded-full blur-2xl opacity-0 group-hover:opacity-60 transition-opacity duration-400 pointer-events-none -z-0"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(16,168,122,0.22) 45%, transparent 70%)' }}
              />

              {/* Subtle Top-Edge Specular Glass Gleam */}
              <div className="absolute inset-x-0 top-0 h-[45%] rounded-t-[28px] bg-gradient-to-b from-white/55 via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-0" />

              {/* Subtle Delicate Light Sweep on Hover */}
              <div className="absolute inset-0 rounded-[28px] overflow-hidden pointer-events-none z-0">
                <div className="absolute top-0 bottom-0 left-0 w-[55%] bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-[360%] transition-transform duration-1000 ease-out pointer-events-none" />
              </div>

              {/* Card Header & Description */}
              <div className="relative z-10 max-w-[62%]">
                <h3 className="text-xl sm:text-[22px] font-bold text-[#0B2854] tracking-tight group-hover:text-[#0A7A58] transition-colors duration-200">
                  Lab Tests
                </h3>
                <p className="text-sm text-[#556987] font-normal mt-2.5 leading-relaxed">
                  Book diagnostic tests and packages with ease.
                </p>
              </div>

              {/* Lower-left CTA */}
              <div className="relative z-10 mt-auto">
                <Link
                  to="/patient/lab-tests"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0FA87A] group-hover:text-[#0A7A58] transition-all"
                >
                  <span>Explore labs</span>
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">→</span>
                </Link>
              </div>

              {/* Top-Right Circular Arrow Button */}
              <div className="absolute top-6 right-6 w-9 h-9 rounded-full bg-slate-50 border border-slate-200/80 text-[#0FA87A] shadow-2xs group-hover:bg-[#0FA87A] group-hover:text-white group-hover:border-[#0FA87A] group-hover:scale-110 group-hover:shadow-md group-hover:shadow-emerald-700/30 flex items-center justify-center transition-all duration-300 z-10">
                <svg className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 17L17 7M17 7H7M17 7V17" />
                </svg>
              </div>

              {/* Seamless Transparent Microscope Cutout with Pop-out lift & zoom */}
              <img
                src="/card-lab-transparent.png"
                alt="Lab Tests"
                className="absolute -bottom-1 -right-1 w-38 h-38 sm:w-44 sm:h-44 object-contain object-bottom pointer-events-none group-hover:scale-115 group-hover:-translate-y-3 transition-all duration-300 drop-shadow-md z-10"
              />
            </div>

            {/* Card 4: AI Health Assistant */}
            <div className={`group relative bg-white rounded-[28px] p-7 sm:p-8 border border-slate-200/85 hover:border-emerald-400/90 shadow-sm hover:shadow-[0_24px_48px_-10px_rgba(16,168,122,0.24),0_10px_20px_-5px_rgba(11,37,69,0.06)] hover:-translate-y-3.5 hover:scale-[1.04] hover:z-20 transition-all duration-300 ease-out flex flex-col justify-between h-[300px] sm:h-[315px] lg:h-[320px] overflow-hidden cursor-pointer ${servicesInView ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-14 scale-95'}`}>

              {/* Soft Ambient Backlight Aura (Gentle Shine) */}
              <div className="absolute -inset-1 rounded-[30px] bg-gradient-to-r from-emerald-400/20 via-teal-300/25 to-emerald-400/20 opacity-0 group-hover:opacity-75 blur-md transition-opacity duration-300 pointer-events-none -z-10" />

              {/* Background Layer: 1st Page Hero Radial Gradient on Hover */}
              <div
                className="absolute inset-0 rounded-[28px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out pointer-events-none -z-0"
                style={{
                  background: 'radial-gradient(ellipse 85% 95% at 75% 50%, #b8edd9 0%, #d4f2e7 25%, #e8f8f2 50%, #f0faf6 75%, #f7fdf9 100%)',
                }}
              />

              {/* Delicate Specular Shining Light Glint */}
              <div
                className="absolute top-0 right-0 w-52 h-52 rounded-full blur-2xl opacity-0 group-hover:opacity-60 transition-opacity duration-400 pointer-events-none -z-0"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(16,168,122,0.22) 45%, transparent 70%)' }}
              />

              {/* Subtle Top-Edge Specular Glass Gleam */}
              <div className="absolute inset-x-0 top-0 h-[45%] rounded-t-[28px] bg-gradient-to-b from-white/55 via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-0" />

              {/* Subtle Delicate Light Sweep on Hover */}
              <div className="absolute inset-0 rounded-[28px] overflow-hidden pointer-events-none z-0">
                <div className="absolute top-0 bottom-0 left-0 w-[55%] bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-[360%] transition-transform duration-1000 ease-out pointer-events-none" />
              </div>

              {/* Card Header & Description */}
              <div className="relative z-10 max-w-[62%]">
                <h3 className="text-xl sm:text-[22px] font-bold text-[#0B2854] tracking-tight group-hover:text-[#0A7A58] transition-colors duration-200">
                  AI Health Assistant
                </h3>
                <p className="text-sm text-[#556987] font-normal mt-2.5 leading-relaxed">
                  Get intelligent guidance for your health queries.
                </p>
              </div>

              {/* Lower-left CTA */}
              <div className="relative z-10 mt-auto">
                <Link
                  to="/patient/ai-health-tools"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0FA87A] group-hover:text-[#0A7A58] transition-all"
                >
                  <span>Talk to AI</span>
                  <span className="group-hover:translate-x-1.5 transition-transform duration-200">→</span>
                </Link>
              </div>

              {/* Top-Right Circular Arrow Button */}
              <div className="absolute top-6 right-6 w-9 h-9 rounded-full bg-slate-50 border border-slate-200/80 text-[#0FA87A] shadow-2xs group-hover:bg-[#0FA87A] group-hover:text-white group-hover:border-[#0FA87A] group-hover:scale-110 group-hover:shadow-md group-hover:shadow-emerald-700/30 flex items-center justify-center transition-all duration-300 z-10">
                <svg className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 17L17 7M17 7H7M17 7V17" />
                </svg>
              </div>

              {/* Seamless Transparent AI Robot Cutout with Pop-out lift & zoom */}
              <img
                src="/card-ai-transparent.png"
                alt="AI Health Assistant"
                className="absolute -bottom-1 -right-1 w-38 h-38 sm:w-44 sm:h-44 object-contain object-bottom pointer-events-none group-hover:scale-115 group-hover:-translate-y-3 transition-all duration-300 drop-shadow-md z-10"
              />
            </div>

          </div>

        </div>
      </section>

      {/* ── 6. "Your Health Wellbeing." Section (Matching Design 2 with Zoheaca Signature Emerald/Mint Palette) ── */}
      <section className="relative z-30 w-full bg-[#F8FAF9] py-16 sm:py-20 lg:py-24 overflow-hidden border-t border-slate-200/70">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 relative z-20">

          {/* ── Top Specialty Segmented Navigation Filter ── */}
          <div className="flex items-center justify-start sm:justify-center overflow-x-auto pb-4 pt-1 mb-10 gap-2.5 no-scrollbar">
            {specialistDisciplines.map((spec, idx) => {
              const isSelected = selectedSpecialistIndex === idx;
              const SpecIcon = resolveIcon(spec.icon || spec.iconName);
              return (
                <button
                  key={spec.name}
                  type="button"
                  onClick={() => {
                    setSelectedSpecialistIndex(idx);
                    if (spec.availableSlots && spec.availableSlots.length > 0) {
                      setSelectedTimeSlot(spec.availableSlots[0]);
                    }
                  }}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold transition-all duration-200 shrink-0 cursor-pointer flex items-center gap-2 select-none active:scale-95 ${
                    isSelected
                      ? 'bg-[#0FA87A] text-white shadow-md shadow-emerald-700/25 scale-105'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs'
                  }`}
                >
                  <SpecIcon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-[#0FA87A]'}`} />
                  <span>{spec.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-emerald-50 text-[#0FA87A]'
                  }`}>
                    {(spec.onlineBadge || 'Specialist').split(' ')[0]} live
                  </span>
                </button>
              );
            })}
          </div>

          {/* ── Main Design 2 Grid Layout: Left Content, Center Emerald Arch & Doctor, Right Action Ring & DNA Metric Card ── */}
          {(() => {
            const activeSpec = specialistDisciplines[selectedSpecialistIndex] || specialistDisciplines[0] || {};
            const currentFee = selectedConsultType === 'clinic' ? (activeSpec.clinicFee || '—') : (activeSpec.videoFee || '—');

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">

                {/* ── LEFT COLUMN: Headline, Intro, Let's Chat Button & Quick Consultation Desk (Col span 5) ── */}
                <div className="lg:col-span-5 flex flex-col items-start text-left space-y-6">

                  {/* Headline from Design 2 with Emerald Accent */}
                  <div>
                    <h2 className="text-4xl sm:text-5xl lg:text-[58px] xl:text-[64px] font-extrabold text-[#0F172A] tracking-tight leading-[1.04]">
                      Your Health <br />
                      <span className="text-[#0FA87A]">Wellbeing.</span>
                    </h2>

                    <p className="text-xs sm:text-sm text-slate-600 font-normal mt-4 max-w-sm leading-relaxed">
                      Our physics-based AI algorithms and verified doctor network drive a high-throughput clinical consultation platform.
                    </p>
                  </div>

                  {/* "Let's Chat ↗" Action Button with Emerald Accent */}
                  <div className="flex items-center gap-3 pt-1">
                    <Link
                      to={`/find-doctors?specialty=${encodeURIComponent(activeSpec.name || '')}`}
                      className="inline-flex items-center gap-3 bg-white border border-slate-200 text-slate-900 hover:border-[#0FA87A] hover:text-[#0FA87A] font-extrabold text-xs sm:text-sm pl-5 pr-1.5 py-1.5 rounded-full shadow-sm hover:shadow-md transition-all group active:scale-95"
                    >
                      <span>Let&apos; Chat</span>
                      <div className="w-8 h-8 rounded-full bg-[#0FA87A] text-white flex items-center justify-center group-hover:rotate-45 transition-transform shadow-xs">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                    </Link>
                  </div>

                  {/* Active Doctor Clinical Info Card with Emerald Theme */}
                  <div className="w-full bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/90 text-left space-y-4 shadow-sm">

                    {/* Doctor Details */}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0FA87A] border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          <span>{activeSpec.hospital || 'Zoheaca Network'}</span>
                        </span>
                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-full border border-emerald-300">
                          {activeSpec.experience || 'Experienced'} Exp
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                        {activeSpec.doctor || 'Verified Specialist'}
                      </h3>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {activeSpec.degree || 'MD'} • <span className="text-[#0FA87A] font-bold">{activeSpec.location || 'India'}</span>
                      </p>
                    </div>

                    {/* Consultation Mode Toggle */}
                    <div className="bg-slate-100 p-1 rounded-2xl border border-slate-200 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedConsultType('video')}
                        className={`flex-1 p-2.5 rounded-xl text-left transition-all text-xs font-bold flex items-center justify-between cursor-pointer ${
                          selectedConsultType === 'video'
                            ? 'bg-[#0FA87A] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white/80'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Video className="w-3.5 h-3.5" />
                          <span>Video Consult</span>
                        </span>
                        <span>{activeSpec.videoFee || '₹500'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedConsultType('clinic')}
                        className={`flex-1 p-2.5 rounded-xl text-left transition-all text-xs font-bold flex items-center justify-between cursor-pointer ${
                          selectedConsultType === 'clinic'
                            ? 'bg-[#0FA87A] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white/80'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5" />
                          <span>In-Clinic</span>
                        </span>
                        <span>{activeSpec.clinicFee || '₹500'}</span>
                      </button>
                    </div>

                    {/* Available Time Slots Chips */}
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0FA87A]" />
                        <span>Select Available Slot:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(activeSpec.availableSlots || []).map((slot) => {
                          const isSlotSelected = selectedTimeSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setSelectedTimeSlot(slot)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95 ${
                                isSlotSelected
                                  ? 'bg-[#0FA87A] text-white shadow-xs scale-105'
                                  : 'bg-slate-50 text-slate-700 border border-slate-200 hover:border-[#0FA87A] hover:bg-emerald-50/50'
                              }`}
                            >
                              <Calendar className="w-3 h-3" />
                              <span>{slot}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Confirm Booking Button */}
                    <Link
                      to={`/find-doctors?specialty=${encodeURIComponent(activeSpec.name || '')}&slot=${encodeURIComponent(selectedTimeSlot)}&type=${selectedConsultType}`}
                      className="w-full py-3 rounded-2xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-emerald-700/25 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Confirm {selectedConsultType === 'video' ? 'Video Consult' : 'In-Clinic Visit'} ({currentFee})</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                  </div>

                </div>

                {/* ── CENTER COLUMN: Modern Clean Studio Frame with Full-Body Doctor (Col span 4) ── */}
                <div className="lg:col-span-4 relative flex flex-col items-center justify-end min-h-[460px] sm:min-h-[520px]">

                  {/* Clean Studio Frame without green background */}
                  <div className="w-full max-w-[340px] sm:max-w-[380px] h-[440px] sm:h-[480px] rounded-[36px] sm:rounded-[44px] bg-white border border-slate-200/90 shadow-[0_20px_50px_rgba(11,37,69,0.08)] relative flex items-end justify-center overflow-hidden">

                    {/* Natural Full-Body Doctor Studio Image (Crisp, Natural Colors) */}
                    <img
                      key={activeSpec.id || activeSpec.doctor || 'studio-doc'}
                      src={activeSpec.fullBodyImage || activeSpec.image || resolveDoctorPortrait({ id: activeSpec.id || 'featured', name: activeSpec.doctor || 'Verified Doctor', specialty: activeSpec.name || 'General Medicine' })}
                      alt={activeSpec.doctor || 'Doctor'}
                      className="relative z-10 w-full h-full object-cover object-[center_18%] pointer-events-none transition-all duration-300 animate-doctor-drift"
                    />

                    {/* Floating Doctor Overlay Pill at Bottom */}
                    <div className="absolute bottom-4 inset-x-4 z-30 p-3 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-slate-100 text-left flex items-center justify-between">
                      <div>
                        <div className="text-xs font-black text-[#0F172A]">{activeSpec.doctor || 'Verified Specialist'}</div>
                        <div className="text-[10px] text-slate-500 font-semibold">{activeSpec.hospital || 'Zoheaca Network'}</div>
                      </div>
                      <div className="text-xs font-extrabold text-[#0FA87A] bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-100">
                        ★ {activeSpec.rating || '5.0'}
                      </div>
                    </div>

                  </div>

                  {/* Doctor Carousel Stepper */}
                  <div className="flex items-center gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        const len = specialistDisciplines.length || 1;
                        const prevIdx = (selectedSpecialistIndex - 1 + len) % len;
                        setSelectedSpecialistIndex(prevIdx);
                      }}
                      className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 transition cursor-pointer shadow-2xs"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-bold text-slate-600">
                      {selectedSpecialistIndex + 1} / {specialistDisciplines.length || 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const len = specialistDisciplines.length || 1;
                        const nextIdx = (selectedSpecialistIndex + 1) % len;
                        setSelectedSpecialistIndex(nextIdx);
                      }}
                      className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 transition cursor-pointer shadow-2xs"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                </div>

                {/* ── RIGHT COLUMN: Top-Right Action Ring & 3D DNA Metric Card (Col span 3) ── */}
                <div className="lg:col-span-3 flex flex-col items-start lg:items-end justify-between space-y-8 h-full">

                  {/* Top-Right "Start Program ↗" Circular Ring */}
                  <Link
                    to="/health-packages"
                    className="flex items-center gap-3 group cursor-pointer"
                  >
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-slate-300 border-dashed flex items-center justify-center text-slate-800 group-hover:border-[#0FA87A] group-hover:text-[#0FA87A] group-hover:rotate-45 transition-all duration-300 bg-white shadow-xs">
                      <ArrowUpRight className="w-6 h-6" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-slate-700 group-hover:text-[#0FA87A] transition-colors">
                      Start Program
                    </span>
                  </Link>

                  {/* 3D DNA Floating Metric Card with Emerald Highlights */}
                  <div className="w-full max-w-[280px] rounded-[30px] border border-slate-200/90 bg-white/95 backdrop-blur-xl shadow-[0_20px_50px_rgba(15,168,122,0.12)] p-4 sm:p-5 flex flex-col justify-between overflow-hidden relative group">

                    {/* Top 3D DNA Graphic */}
                    <div className="w-full h-36 rounded-2xl overflow-hidden mb-3 bg-gradient-to-br from-emerald-50/80 to-teal-50/60 flex items-center justify-center relative">
                      <img
                        src="/dna-helix-3d.png"
                        alt="3D DNA Structure"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>

                    {/* Lower Plaque */}
                    <div className="text-left">
                      <div className="text-3xl sm:text-[34px] font-black text-[#0F172A] tracking-tight leading-none">
                        +96.3%
                      </div>
                      <p className="text-xs text-slate-500 font-semibold leading-relaxed mt-2">
                        Demonstrated versatility across mechanisms
                      </p>
                    </div>

                    {/* Treated Symptoms Tags */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {(activeSpec.symptoms || []).slice(0, 3).map((symptom) => (
                        <span
                          key={symptom}
                          className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-semibold"
                        >
                          {symptom}
                        </span>
                      ))}
                    </div>

                  </div>

                </div>

              </div>
            );
          })()}

          {/* ── 3. Quick Specialist Roster (Continuous Left-to-Right Moving Live Ribbon) ── */}
          <div className="mt-10">
            <div className="flex items-center justify-between mb-4 px-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0FA87A]" />
                <span>Explore Senior Department Faculty (Live Roster):</span>
              </span>
              <span className="text-xs font-bold text-[#0FA87A] hidden sm:inline">
                Hover to pause • Click any doctor to spotlight above
              </span>
            </div>

            {/* Marquee Outer Container with Edge Fade Masks */}
            <div className="relative w-full overflow-hidden py-2">
              {/* Left Gradient Fade Mask */}
              <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-20 bg-gradient-to-r from-[#F8FAF9] to-transparent z-10 pointer-events-none" />

              {/* Right Gradient Fade Mask */}
              <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-20 bg-gradient-to-l from-[#F8FAF9] to-transparent z-10 pointer-events-none" />

              {/* Infinite Left-to-Right Moving Track */}
              <div className="animate-marquee-left-to-right flex gap-3.5 items-center">
                {specialistDisciplines.length > 0 && [...specialistDisciplines, ...specialistDisciplines, ...specialistDisciplines].map((spec, rIdx) => {
                  const isSelected = selectedSpecialistIndex === (rIdx % specialistDisciplines.length);
                  return (
                    <button
                      key={`${spec.doctor}-${rIdx}`}
                      type="button"
                      onClick={() => {
                        const actualIdx = rIdx % specialistDisciplines.length;
                        setSelectedSpecialistIndex(actualIdx);
                        if (spec.availableSlots?.length > 0) {
                          setSelectedTimeSlot(spec.availableSlots[0]);
                        }
                      }}
                      className={`w-[195px] p-3 rounded-2xl text-left transition-all duration-200 cursor-pointer flex flex-col items-center text-center group shrink-0 active:scale-95 ${
                        isSelected
                          ? 'bg-emerald-50/90 border-2 border-[#0FA87A] shadow-md shadow-emerald-700/15 scale-102'
                          : 'bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs hover:shadow-xs'
                      }`}
                    >
                      <div className="relative w-14 h-14 rounded-full overflow-hidden mb-2.5 border-2 border-white shadow-sm">
                        <img
                          src={spec.image}
                          alt={spec.doctor}
                          className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-300"
                        />
                        {isSelected && (
                          <div className="absolute inset-0 bg-emerald-700/20 flex items-center justify-center">
                            <Check className="w-4 h-4 text-white drop-shadow" />
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-bold text-[#0F172A] line-clamp-1 group-hover:text-[#0FA87A] transition-colors">
                        {spec.doctor}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium line-clamp-1">{spec.name} • {(spec.hospital || '').split(' ')[0]}</span>
                      <span className="text-[10px] font-extrabold text-[#0FA87A] mt-1 bg-white px-2 py-0.5 rounded-full border border-slate-200/70">
                        {spec.videoFee}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── 4. Bottom Medical Assurance Trust Strip ── */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-10 pt-6 border-t border-slate-200/80 px-2 text-xs text-slate-600">
            <Link
              to="/find-doctors"
              className="font-bold text-[#0FA87A] hover:text-[#0c8e66] transition-colors flex items-center gap-1.5 group text-sm"
            >
              <span>Explore all 25+ medical departments & 150+ specialists</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 font-medium">
              <span className="flex items-center gap-1.5 text-slate-700">
                <ShieldCheck className="w-4 h-4 text-[#0FA87A]" />
                <span>NMC / MCI Registered</span>
              </span>
              <span className="hidden sm:inline text-slate-300">•</span>
              <span className="flex items-center gap-1.5 text-slate-700">
                <Check className="w-4 h-4 text-[#0FA87A]" />
                <span>Zero Hidden Fees</span>
              </span>
              <span className="hidden sm:inline text-slate-300">•</span>
              <span className="flex items-center gap-1.5 text-slate-700">
                <Building2 className="w-4 h-4 text-[#0FA87A]" />
                <span>Verified Hospital Network</span>
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* ── 6.5. "About Us" Editorial Healthcare Section with Horizontal Scroll (Image 1 -> Image 2) ── */}
      <div
        id="about"
        ref={(el) => {
          aboutPinRef.current = el;
          aboutRef.current = el;
        }}
        className="relative z-30 w-full h-[260vh] bg-white border-t border-slate-200/60"
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
          <motion.div
            style={{ x: aboutX }}
            className="flex w-[200vw] h-full items-center will-change-transform"
          >
            {/* ── Slide 1 (Image 1): Top Architectural Header Canopy & Grand Headline ── */}
            <motion.div
              className="w-[100vw] h-full flex flex-col justify-center px-4 sm:px-6 lg:px-12 shrink-0 py-6 will-change-transform"
            >
              <div className="w-full max-w-[1400px] mx-auto">
                {/* 1. Top Architectural Header Canopy */}
                <div className="w-full mb-6 sm:mb-8">
                  <div className="relative w-full h-[220px] sm:h-[300px] lg:h-[380px] rounded-3xl sm:rounded-[36px] overflow-hidden shadow-lg shadow-slate-900/5 border border-slate-200/70">
                    <img
                      src="/about-architecture-skyline.jpg"
                      alt="Modern Healthcare Center Architecture"
                      className="w-full h-full object-cover object-center transform hover:scale-102 transition-transform duration-1000 ease-out"
                    />
                    {/* Soft luminous gradient wash */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none" />
                  </div>
                </div>

                {/* 2. Grand Headline & Subtitle */}
                <div className="max-w-[1280px] mx-auto text-center">
                  <ScrollFillHeading
                    as="h2"
                    className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.12] mb-4 sm:mb-5"
                  >
                    Built on Trust. Focused<br className="hidden sm:inline" /> on Your Health.
                  </ScrollFillHeading>

                  <p className="text-base sm:text-lg lg:text-xl text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
                    We help patients and families move forward with confidence through expert medical guidance, verified specialists, and a commitment to transparent, compassionate care.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* ── Slide 2 (Image 2): "Behind the Zoheaca Story." Two-Column Layout ── */}
            <motion.div
              className="w-[100vw] h-full flex flex-col justify-center px-4 sm:px-6 lg:px-12 shrink-0 py-6 will-change-transform"
            >
              <div className="max-w-[1360px] mx-auto w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">

                  {/* Left Column: Doctor Portrait */}
                  <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: false, amount: 0.3 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    className="lg:col-span-5 relative"
                  >
                    <div className="relative rounded-3xl sm:rounded-[32px] overflow-hidden shadow-2xl shadow-emerald-950/10 border border-slate-200/90 aspect-[3/4] max-h-[460px] sm:max-h-[500px] mx-auto group">
                      <img
                        src="/about-doctor-story.jpg"
                        alt="Chief Medical Officer - Zoheaca"
                        className="w-full h-full object-cover object-top group-hover:scale-103 transition-transform duration-700 ease-out"
                      />

                      {/* Floating Doctor Accreditation Overlay Card */}
                      <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 p-3.5 sm:p-4 rounded-2xl bg-white/95 backdrop-blur-xl border border-white/80 shadow-xl shadow-slate-900/10">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm sm:text-[15px] font-extrabold text-[#0B2545] leading-tight">
                              Dr. Evelyn Reed, MD
                            </div>
                            <div className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5">
                              Chief Medical Officer · MCI Verified
                            </div>
                          </div>
                          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 shadow-2xs">
                            <ShieldCheck className="w-5 h-5" />
                          </div>
                        </div>
                      </div>

                      {/* Top Corner Badge */}
                      <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-bold shadow-md backdrop-blur-xs">
                        <Star className="w-3 h-3 fill-current text-amber-300" />
                        <span>4.9 / 5 Rated</span>
                      </div>
                    </div>
                  </motion.div>

                  {/* Right Column: Editorial Narrative & Modern Stat Cards */}
                  <motion.div
                    initial={{ opacity: 0, x: 30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: false, amount: 0.3 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
                    className="lg:col-span-7 flex flex-col justify-center text-left"
                  >
                    {/* Section Heading with signature scroll-fill */}
                    <ScrollFillHeading
                      as="h3"
                      className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight leading-[1.15] mb-4 block text-left"
                    >
                      Behind the Zoheaca Story.
                    </ScrollFillHeading>

                    {/* Animated Text Paragraph that illuminates smoothly on scroll */}
                    <div className="mb-6">
                      <ScrollFillParagraph
                        className="text-lg sm:text-xl lg:text-[21px] font-medium leading-[1.55] text-[#0B2545] tracking-[-0.015em]"
                        text="Explore the core mission and vision that drives us every day. We're not just about listing medical facilities; we're about connecting people with trusted healthcare providers where compassionate healing truly begins — creating seamless care journeys, empowering families with transparent treatment plans, and making a positive difference in the lives of our patients and community."
                      />
                    </div>

                    {/* 4 Clean Stat Cards */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-6">

                      {/* Stat 1 */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-300/80 transition-all duration-300 shadow-2xs group">
                        <div
                          className="text-2xl sm:text-3xl font-black text-[#0B2545] tracking-tight mb-0.5 group-hover:text-emerald-950 transition-colors"
                          style={{ fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif' }}
                        >
                          <AnimatedCounter end={15} suffix="+" inView={aboutInView} duration={750} />
                        </div>
                        <div className="text-xs font-semibold text-slate-500 leading-snug">
                          Years of clinical excellence
                        </div>
                      </div>

                      {/* Stat 2 */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-300/80 transition-all duration-300 shadow-2xs group">
                        <div
                          className="text-2xl sm:text-3xl font-black text-[#0B2545] tracking-tight mb-0.5 group-hover:text-emerald-950 transition-colors"
                          style={{ fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif' }}
                        >
                          <AnimatedCounter end={120} suffix="+" inView={aboutInView} duration={750} />
                        </div>
                        <div className="text-xs font-semibold text-slate-500 leading-snug">
                          Partner hospitals & clinics
                        </div>
                      </div>

                      {/* Stat 3 */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-300/80 transition-all duration-300 shadow-2xs group">
                        <div
                          className="text-2xl sm:text-3xl font-black text-[#0B2545] tracking-tight mb-0.5 group-hover:text-emerald-950 transition-colors"
                          style={{ fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif' }}
                        >
                          <AnimatedCounter end={22} suffix="+" inView={aboutInView} duration={750} />
                        </div>
                        <div className="text-xs font-semibold text-slate-500 leading-snug">
                          Specialties covered
                        </div>
                      </div>

                      {/* Stat 4 */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-300/80 transition-all duration-300 shadow-2xs group">
                        <div
                          className="text-2xl sm:text-3xl font-black text-[#0FA87A] tracking-tight mb-0.5 group-hover:scale-102 transition-transform origin-left"
                          style={{ fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif' }}
                        >
                          <AnimatedCounter end={96} suffix="%" inView={aboutInView} duration={750} />
                        </div>
                        <div className="text-xs font-semibold text-slate-500 leading-snug">
                          Patient satisfaction rate
                        </div>
                      </div>

                    </div>

                    {/* Bottom Action / Trust Highlights */}
                    <div className="flex flex-wrap items-center gap-4">
                      <a
                        href="#services"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0FA87A] hover:bg-emerald-600 text-white text-sm font-bold shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 transition-all duration-200 active:scale-95 cursor-pointer"
                      >
                        <span>Explore Healthcare Network</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    </div>

                  </motion.div>

                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 7 & 8: Horizontal Scroll Pair (Image 3: How Zoheaca Works -> Image 4: 3 Feature Cards)
      ───────────────────────────────────────────────────────────── */}
      <div
        ref={(el) => {
          worksPinRef.current = el;
          worksRef.current = el;
        }}
        className="relative z-30 w-full h-[260vh] bg-white border-t border-slate-200/50"
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
          <motion.div
            style={{ x: worksX }}
            className="flex w-[200vw] h-full items-center will-change-transform"
          >
            {/* ── Slide 3 (Image 3): How Zoheaca works (4 Steps) (Exact match to FAQ design) ── */}
            <motion.div
              className="w-[100vw] h-full flex flex-col justify-center px-4 sm:px-6 lg:px-10 shrink-0 py-6 will-change-transform relative overflow-hidden"
            >
              {/* ── Left Side Geometric Gradient Shape (Top-Left) ── */}
              <div
                aria-hidden="true"
                className="absolute left-0 top-0 w-[180px] sm:w-[260px] md:w-[340px] lg:w-[420px] h-[340px] sm:h-[420px] lg:h-[480px] pointer-events-none -z-10 select-none"
              >
                <svg
                  viewBox="0 0 380 460"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full h-full"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="worksLeftGrad" x1="0%" y1="20%" x2="100%" y2="80%">
                      <stop offset="0%" stopColor="#4eead0" stopOpacity="0.85" />
                      <stop offset="45%" stopColor="#8cf5e4" stopOpacity="0.55" />
                      <stop offset="75%" stopColor="#cbfaf2" stopOpacity="0.30" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,0 Q160,30 260,110 Q380,210 330,310 Q280,410 140,440 L0,460 Z"
                    fill="url(#worksLeftGrad)"
                  />
                </svg>
              </div>

              {/* ── Right Side Geometric Gradient Shape (Bottom-Right) ── */}
              <div
                aria-hidden="true"
                className="absolute right-0 bottom-0 w-[180px] sm:w-[260px] md:w-[340px] lg:w-[420px] h-[340px] sm:h-[420px] lg:h-[480px] pointer-events-none -z-10 select-none"
              >
                <svg
                  viewBox="0 0 380 460"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full h-full"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="worksRightGrad" x1="100%" y1="20%" x2="0%" y2="80%">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity="0.75" />
                      <stop offset="40%" stopColor="#93c5fd" stopOpacity="0.60" />
                      <stop offset="75%" stopColor="#c7d2fe" stopOpacity="0.30" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M380,0 Q220,30 120,110 Q0,210 50,310 Q100,410 240,440 L380,460 Z"
                    fill="url(#worksRightGrad)"
                  />
                </svg>
              </div>

              <div className="max-w-[1420px] mx-auto w-full relative z-10">

                {/* Section Header (Centered Top with Animated Shadow Glow) */}
                <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-8 relative">
                  {/* Subtle breathing ambient luminous shadow glow */}
                  <motion.div
                    animate={{
                      opacity: [0.35, 0.75, 0.35],
                      scale: [0.95, 1.08, 0.95],
                    }}
                    transition={{
                      duration: 4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute left-1/2 -top-6 -translate-x-1/2 w-80 sm:w-96 h-20 bg-gradient-to-r from-emerald-400/25 via-teal-400/30 to-cyan-400/25 blur-3xl rounded-full pointer-events-none -z-10"
                  />

                  <motion.div
                    animate={{
                      filter: [
                        'drop-shadow(0 4px 12px rgba(11, 40, 84, 0.12))',
                        'drop-shadow(0 10px 24px rgba(15, 168, 122, 0.28))',
                        'drop-shadow(0 4px 12px rgba(11, 40, 84, 0.12))',
                      ],
                    }}
                    transition={{
                      duration: 4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="inline-block"
                  >
                    <ScrollFillHeading className="text-3xl sm:text-4xl lg:text-[44px] xl:text-[48px] font-extrabold tracking-[-0.035em] leading-[1.12] block">
                      How Zoheaca works
                    </ScrollFillHeading>
                  </motion.div>

                  <p className="text-sm sm:text-base text-[#556987] font-normal mt-2 max-w-xl mx-auto">
                    Simple steps to better healthcare.
                  </p>
                </div>

                {/* 4 Cards Grid - Sparkle White & Emerald with Light Greenish Top Border */}
                <div
                  onMouseLeave={() => setActiveWorkCard(null)}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch"
                >
                  {[
                    {
                      step: '01',
                      tag: 'STEP 01 · FIND',
                      title: 'Find',
                      desc: 'Search verified doctors, NABH hospitals or diagnostics with live wait times.',
                      image: '/work-step-find.jpg',
                      alt: 'Find care',
                    },
                    {
                      step: '02',
                      tag: 'STEP 02 · BOOK',
                      title: 'Book',
                      desc: 'Choose your date and time slot with instant digital confirmation in seconds.',
                      image: '/work-step-book.jpg',
                      alt: 'Book appointment',
                    },
                    {
                      step: '03',
                      tag: 'STEP 03 · VISIT',
                      title: 'Visit',
                      desc: 'Consult online or visit partner clinics with express check-in and priority care.',
                      image: '/work-step-visit.jpg',
                      alt: 'Doctor Consultation',
                    },
                    {
                      step: '04',
                      tag: 'STEP 04 · MANAGE',
                      title: 'Manage',
                      desc: 'Access encrypted medical records, reports & prescriptions in one cloud vault.',
                      image: '/work-step-manage.jpg',
                      alt: 'Manage records',
                    },
                  ].map((card, idx) => {
                    const variant = worksZigzagVariants[idx % worksZigzagVariants.length];
                    const isActive = activeWorkCard === idx;

                    return (
                      <motion.div
                        key={card.step}
                        initial="hidden"
                        animate={worksInView ? 'visible' : 'hidden'}
                        variants={variant}
                        onMouseEnter={() => setActiveWorkCard(idx)}
                        onMouseLeave={() => setActiveWorkCard(null)}
                        className="h-full relative"
                      >
                        {/* Unified Sparkle White Card with Fluid Spring Elevation */}
                        <motion.div
                          animate={{
                            y: isActive ? -7 : 0,
                            scale: isActive ? 1.02 : 1,
                            boxShadow: isActive
                              ? '0 20px 45px -12px rgba(15, 23, 42, 0.12), 0 0 25px rgba(255, 255, 255, 0.9)'
                              : '0 2px 8px -2px rgba(15, 23, 42, 0.04)',
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 24,
                            mass: 0.7,
                          }}
                          className={`group relative h-[380px] sm:h-[400px] xl:h-[420px] flex flex-col justify-between rounded-[24px] cursor-pointer select-none will-change-transform overflow-hidden border transition-all duration-300 ${
                            isActive
                              ? 'bg-white border-slate-200/90 ring-1 ring-emerald-500/20'
                              : 'bg-[#F8FAFC] hover:bg-white border-slate-200/80'
                          }`}
                        >
                          {/* Lite greenish upper border highlight when open/active */}
                          {isActive && (
                            <div className="absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-emerald-300/80 via-emerald-400 to-teal-300/80 shadow-[0_1px_8px_rgba(16,185,129,0.3)] pointer-events-none z-30" />
                          )}

                          {/* Subtle ambient sparkle glow when active */}
                          {isActive && (
                            <div className="absolute top-0 right-0 w-36 h-36 bg-radial from-emerald-100/50 via-teal-50/20 to-transparent pointer-events-none -mr-10 -mt-10 rounded-full blur-xl z-20" />
                          )}

                          {/* TOP TILE IMAGE */}
                          <div className="relative w-full h-[66%] p-2 sm:p-2.5 flex items-center justify-center">
                            <div className="relative w-full h-full rounded-[18px] overflow-hidden bg-slate-100 shadow-inner">
                              <img
                                src={card.image}
                                alt={card.alt}
                                className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
                                  isActive ? 'scale-106' : 'scale-100'
                                }`}
                              />

                              {/* Ambient Gradient Overlay */}
                              <div
                                className={`absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent transition-opacity duration-400 ease-out ${
                                  isActive ? 'opacity-50' : 'opacity-20'
                                }`}
                              />
                            </div>

                            {/* Circular Action Button (+) */}
                            <div
                              className={`absolute bottom-4 right-4 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shadow-md transition-all duration-300 ease-out ${
                                isActive
                                  ? 'bg-[#0FA87A] text-white shadow-emerald-500/50 ring-2 ring-white scale-110 rotate-90'
                                  : 'bg-white/95 text-slate-800 ring-2 ring-white/80 scale-100 rotate-0 border border-slate-200/80'
                              }`}
                            >
                              <Plus className={`w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5] ${isActive ? 'text-white' : 'text-slate-700'}`} />
                            </div>
                          </div>

                          {/* BOTTOM CONTENT AREA */}
                          <div className="w-full h-[34%] p-3.5 sm:p-4 text-left flex flex-col justify-between relative z-10 border-t border-slate-100/90">
                            <div>
                              <span
                                className={`text-[9.5px] sm:text-[10px] font-extrabold tracking-widest uppercase block mb-1 transition-colors duration-250 ${
                                  isActive ? 'text-[#0FA87A]' : 'text-slate-400'
                                }`}
                              >
                                {card.tag}
                              </span>

                              <h3
                                className={`text-base sm:text-lg font-bold tracking-tight mb-1 transition-colors duration-250 ${
                                  isActive ? 'text-[#0B2545]' : 'text-[#0F172A]'
                                }`}
                              >
                                {card.title}
                              </h3>

                              <p className="text-[11px] sm:text-[12px] text-slate-500 font-normal leading-snug line-clamp-2">
                                {card.desc}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      </motion.div>
                    );
                  })}
                </div>

              </div>
            </motion.div>

            {/* ── Slide 4 (Image 4): THREE FEATURE CARDS (Records, AI, Family) (Cyber-Medical Unified Hub) ── */}
            <motion.div
              className="w-[100vw] h-full flex flex-col justify-center px-4 sm:px-6 lg:px-10 shrink-0 py-6 will-change-transform relative overflow-hidden bg-white"
            >
              {/* Subtle Architectural Dot Grid Pattern */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-25 -z-10"
                style={{
                  backgroundImage: `radial-gradient(#0FA87A 0.85px, transparent 0.85px), radial-gradient(#0284c7 0.85px, transparent 0.85px)`,
                  backgroundSize: `32px 32px`,
                  backgroundPosition: `0 0, 16px 16px`,
                }}
              />

              {/* Large Glowing Ambient Center Aura */}
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[760px] h-[520px] rounded-full pointer-events-none -z-10 opacity-70"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.12) 0%, rgba(14, 165, 233, 0.06) 45%, transparent 70%)',
                  filter: 'blur(70px)',
                }}
              />

              {/* Concentric Cyber-Medical Orbital Rings */}
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] rounded-full border border-dashed border-emerald-500/15 pointer-events-none -z-10 animate-[spin_120s_linear_infinite]"
              />
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[440px] h-[440px] rounded-full border border-emerald-500/10 pointer-events-none -z-10"
              />

              <div className="max-w-[1380px] mx-auto w-full relative z-10">

                {/* Section Header with Live Security Status Pills */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 sm:mb-6 gap-3 text-left">
                  <div>
                    <ScrollFillHeading className="text-3xl sm:text-4xl lg:text-[44px] xl:text-[48px] font-extrabold tracking-[-0.035em] leading-[1.12]">
                      Everything for your health, unified.
                    </ScrollFillHeading>
                    <p className="text-sm sm:text-base text-[#556987] font-normal mt-1 max-w-2xl">
                      Intelligent tools, encrypted cloud records, and clinical AI built to empower you and your family.
                    </p>
                  </div>

                  <div className="hidden lg:flex items-center gap-2 shrink-0 pb-1">
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border border-emerald-200/80 text-[11px] font-bold text-slate-700 shadow-2xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>ABDM Compliant</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-emerald-700 shadow-2xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>256-bit Encrypted</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 mb-4">

                  {/* Card 1: Your Health Records */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: 0.05 }}
                    className="group bg-white/95 backdrop-blur-xl rounded-[26px] p-6 sm:p-7 border border-slate-200/90 hover:border-emerald-400/90 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_24px_50px_-10px_rgba(15,168,122,0.22)] hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative overflow-hidden min-h-[320px]"
                  >
                    {/* Top Radiant Shimmer Accent */}
                    <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-emerald-400 via-[#0FA87A] to-teal-400" />

                    {/* Ambient Glow */}
                    <div className="absolute top-0 right-0 w-44 h-44 bg-radial from-emerald-100/50 via-teal-50/20 to-transparent rounded-full blur-xl pointer-events-none -mr-8 -mt-8" />

                    <div className="max-w-[60%] text-left z-10">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-xs font-bold text-[#0B2854]">
                          Your Health Records
                        </span>
                        <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          Cloud Vault
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-[22px] font-bold text-[#0B2854] leading-snug mb-2 group-hover:text-[#0FA87A] transition-colors">
                        All your medical documents in one secure place.
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#64748B] leading-relaxed mb-5">
                        Store, view & manage prescriptions, reports, scans and more.
                      </p>
                    </div>

                    <div className="z-10 text-left">
                      <Link
                        to="/health-records"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0FA87A] hover:text-[#0c8e66] group/link transition-colors cursor-pointer"
                      >
                        <span>Explore Records</span>
                        <span className="group-hover/link:translate-x-1 transition-transform">→</span>
                      </Link>
                    </div>

                    {/* Smartphone Mockup UI (Right Edge) */}
                    <div className="absolute right-2 -bottom-10 w-44 sm:w-48 bg-slate-900 rounded-t-[32px] p-1.5 shadow-2xl border-4 border-slate-700/80 transform rotate-1 group-hover:rotate-0 group-hover:scale-105 transition-all duration-500 pointer-events-none">
                      <div className="bg-white rounded-t-[26px] p-3 text-[10px] text-slate-700 min-h-[220px]">
                        {/* Phone Header */}
                        <div className="flex items-center justify-between font-bold text-slate-900 mb-2.5 pb-1.5 border-b border-slate-100">
                          <span className="text-[11px]">Health Records</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                        </div>
                        {/* Phone Items */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-100 hover:bg-emerald-50/50 transition-colors">
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center text-[10px]">💊</span>
                              <div>
                                <div className="font-bold text-[10px] text-slate-800">Prescriptions</div>
                                <div className="text-[8px] text-slate-400">10 files</div>
                              </div>
                            </div>
                            <span className="text-slate-400 text-[10px]">›</span>
                          </div>

                          <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-100 hover:bg-emerald-50/50 transition-colors">
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-md bg-emerald-50 text-[#0FA87A] flex items-center justify-center text-[10px]">🧪</span>
                              <div>
                                <div className="font-bold text-[10px] text-slate-800">Lab Reports</div>
                                <div className="text-[8px] text-slate-400">8 files</div>
                              </div>
                            </div>
                            <span className="text-slate-400 text-[10px]">›</span>
                          </div>

                          <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-100 hover:bg-emerald-50/50 transition-colors">
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-md bg-cyan-50 text-cyan-600 flex items-center justify-center text-[10px]">🩻</span>
                              <div>
                                <div className="font-bold text-[10px] text-slate-800">Scans</div>
                                <div className="text-[8px] text-slate-400">5 files</div>
                              </div>
                            </div>
                            <span className="text-slate-400 text-[10px]">›</span>
                          </div>

                          <div className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-100 hover:bg-emerald-50/50 transition-colors">
                            <div className="flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center text-[10px]">🩺</span>
                              <div>
                                <div className="font-bold text-[10px] text-slate-800">Consultations</div>
                                <div className="text-[8px] text-slate-400">10 files</div>
                              </div>
                            </div>
                            <span className="text-slate-400 text-[10px]">›</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 2: AI Health Assistant */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: 0.15 }}
                    className="group bg-white/95 backdrop-blur-xl rounded-[26px] p-6 sm:p-7 border border-slate-200/90 hover:border-cyan-400/90 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_24px_50px_-10px_rgba(6,182,212,0.22)] hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative overflow-hidden min-h-[320px]"
                  >
                    {/* Top Radiant Shimmer Accent */}
                    <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400" />

                    {/* Ambient Glow */}
                    <div className="absolute top-0 right-0 w-44 h-44 bg-radial from-cyan-100/50 via-sky-50/20 to-transparent rounded-full blur-xl pointer-events-none -mr-8 -mt-8" />

                    <div className="max-w-[60%] text-left z-10">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-xs font-bold text-[#0B2854]">
                          AI Health Assistant
                        </span>
                        <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200/70">
                          24/7 AI
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-[22px] font-bold text-[#0B2854] leading-snug mb-2 group-hover:text-cyan-700 transition-colors">
                        Smart guidance for your health journey.
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#64748B] leading-relaxed mb-5">
                        Get 24/7 insights, risk understanding and help with managing appointments.
                      </p>
                    </div>

                    <div className="z-10 text-left">
                      <Link
                        to="/ai-health-assistant"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0FA87A] hover:text-[#0c8e66] group/link transition-colors cursor-pointer"
                      >
                        <span>Talk to AI</span>
                        <span className="group-hover/link:translate-x-1 transition-transform">→</span>
                      </Link>
                    </div>

                    {/* AI Robot Mascot (Clean Transparent Cutout with Floating Animation) */}
                    <motion.div
                      animate={{ y: [0, -7, 0] }}
                      transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
                      className="absolute right-1 -bottom-2 w-44 sm:w-48 h-48 sm:h-52 z-0 pointer-events-none flex items-end justify-center"
                    >
                      <img
                        src="/feature-card-ai-clean.png"
                        alt="AI Assistant"
                        className="w-full h-full object-contain group-hover:scale-108 transition-transform duration-500 drop-shadow-md"
                      />
                    </motion.div>
                  </motion.div>

                  {/* Card 3: Family Healthcare */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: 0.25 }}
                    className="group bg-white/95 backdrop-blur-xl rounded-[26px] p-6 sm:p-7 border border-slate-200/90 hover:border-teal-400/90 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_24px_50px_-10px_rgba(20,184,166,0.22)] hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between relative overflow-hidden min-h-[320px]"
                  >
                    {/* Top Radiant Shimmer Accent */}
                    <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-teal-400 via-emerald-400 to-cyan-400" />

                    {/* Ambient Glow */}
                    <div className="absolute top-0 right-0 w-44 h-44 bg-radial from-teal-100/50 via-emerald-50/20 to-transparent rounded-full blur-xl pointer-events-none -mr-8 -mt-8" />

                    <div className="max-w-[58%] text-left z-10">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-xs font-bold text-[#0B2854]">
                          Family Healthcare
                        </span>
                        <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          Multi-Profile
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-[22px] font-bold text-[#0B2854] leading-snug mb-2 group-hover:text-teal-700 transition-colors">
                        Manage your family’s health in one account.
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#64748B] leading-relaxed mb-5">
                        Add family members and manage appointments, records & more.
                      </p>
                    </div>

                    <div className="z-10 text-left">
                      <Link
                        to="/family-healthcare"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0FA87A] hover:text-[#0c8e66] group/link transition-colors cursor-pointer"
                      >
                        <span>Manage Family</span>
                        <span className="group-hover/link:translate-x-1 transition-transform">→</span>
                      </Link>
                    </div>

                    {/* Family Image (Clean Soft Dissolve) */}
                    <div className="absolute -right-2 -bottom-2 w-48 sm:w-52 h-52 sm:h-56 z-0 pointer-events-none flex items-end justify-center">
                      <img
                        src="/feature-card-family-clean.png"
                        alt="Family Healthcare"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  </motion.div>
                </div>

                {/* Unified Health Architecture Trust Strip */}
                <div className="hidden sm:flex items-center justify-between px-2 pt-1 text-[11.5px] font-semibold text-slate-500 border-t border-slate-100">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0FA87A]" />
                    <span>ABHA (Ayushman Bharat) Direct Integration</span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                    <span>AI Risk Assessment & Doctor Assistant</span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-teal-600" />
                    <span>Unified Family Health Vault (Up to 6 Members)</span>
                  </span>
                </div>

              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
      {/* ─────────────────────────────────────────────────────────────
          SECTION 8.5: REAL APPLE IPAD PRO CLINICAL ECOSYSTEM (STAGE MANAGER)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-16 sm:py-24 bg-white relative overflow-hidden border-t border-slate-200/50">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 relative z-10 text-center">

          {/* Header Row with Center Alignment and Subtle Shadow Animation */}
          <div className="max-w-3xl mx-auto mb-10 sm:mb-14 text-center">
            <ScrollFillHeading
              as="h2"
              className="text-3xl sm:text-4xl lg:text-[50px] font-extrabold tracking-[-0.035em] leading-[1.14] text-[#0B2854] block drop-shadow-xs"
            >
              Your Complete Healthcare Hub, <span className="bg-gradient-to-r from-[#0FA87A] via-[#0E9F6E] to-[#06B6D4] bg-clip-text text-transparent">Seamlessly Unified</span>
            </ScrollFillHeading>

            <p className="text-sm sm:text-base lg:text-[17px] text-[#556987] font-normal mt-3 max-w-2xl mx-auto leading-relaxed">
              Instantly connect with accredited hospitals, 24/7 emergency dispatch, certified diagnostics, and comprehensive wellness plans — all in one real-time portal.
            </p>
          </div>

          {/* Real Apple iPad Pro Hardware Shell (Landscape Proportions) */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[1260px] mx-auto relative select-none"
          >
            {/* iPad Pro Space Black / Titanium Precision CNC Chassis */}
            <div className="relative w-full bg-[#141518] rounded-[40px] sm:rounded-[52px] p-[10px] sm:p-[14px] shadow-[0_45px_120px_-20px_rgba(11,37,69,0.35),0_0_0_1.5px_rgba(255,255,255,0.15)_inset,0_10px_35px_rgba(0,0,0,0.85)] border-[3.5px] border-[#292b33]">

              {/* iPad Top Center FaceTime Camera Lens & Ambient Sensor */}
              <div className="absolute top-[5px] left-1/2 -translate-x-1/2 flex items-center gap-2 z-40 pointer-events-none">
                <div className="w-2 h-2 rounded-full bg-[#0a0b0d] border border-slate-700/80 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-blue-900/80" />
                </div>
                <div className="w-1 h-1 rounded-full bg-[#111317]" />
              </div>

              {/* Hardware Buttons (Top Lock + Right Volume Rockers) */}
              <div className="absolute -top-[4px] right-[70px] w-12 h-[2.5px] bg-[#3e414a] rounded-t-sm shadow-xs" />
              <div className="absolute -right-[4px] top-[60px] w-[2.5px] h-11 bg-[#3e414a] rounded-r-sm shadow-xs" />
              <div className="absolute -right-[4px] top-[110px] w-[2.5px] h-11 bg-[#3e414a] rounded-r-sm shadow-xs" />

              {/* Inner Retina Liquid Display with Clean Crisp White Background */}
              <div className="relative w-full rounded-[28px] sm:rounded-[38px] overflow-hidden bg-[#F8FAFC] border border-slate-200/90 p-3 sm:p-5 lg:p-6 flex flex-col justify-between min-h-[620px] sm:min-h-[680px] shadow-inner text-left">

                {/* Subtle Ambient Refraction Gradients on White */}
                <div className="absolute top-0 right-0 w-[420px] h-[340px] bg-gradient-to-bl from-emerald-100/50 via-teal-50/30 to-transparent rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[380px] h-[300px] bg-gradient-to-tr from-sky-100/40 via-blue-50/20 to-transparent rounded-full blur-3xl pointer-events-none" />

                {/* 1. iPadOS Top Safari Browser Glass Navigation Bar */}
                <div className="relative z-30 pb-3 sm:pb-4 border-b border-slate-200/80">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    {/* Left: Live Digital Clock & Date */}
                    <div className="flex items-center gap-2 text-slate-800 font-semibold pl-1">
                      <span className="text-sm font-bold tracking-tight">9:41 AM</span>
                      <span className="hidden sm:inline text-slate-400 font-normal">Tue Apr 1</span>
                    </div>

                    {/* Center: Stage Manager / Window Controls Pill */}
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-200/70 rounded-full border border-slate-300/80 shadow-2xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                    </div>

                    {/* Right: Cellular, Wi-Fi & Battery Status */}
                    <div className="flex items-center gap-2 pr-1 text-slate-700 text-[11px] font-semibold">
                      <span className="px-1.5 py-0.5 rounded-sm bg-slate-200/90 text-[10px] font-bold text-slate-700">5G</span>
                      <Radio className="w-3.5 h-3.5 text-slate-700" />
                      <div className="flex items-center gap-1">
                        <span>100%</span>
                        <div className="w-4 h-2 border border-slate-700 rounded-xs p-[1px] flex items-center">
                          <div className="w-full h-full bg-slate-800 rounded-2xs" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Safari Tabs & Smart URL Omnibox */}
                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 text-xs font-semibold text-slate-800 shadow-2xs">
                      <div className="w-3.5 h-3.5 rounded-sm bg-[#0FA87A] flex items-center justify-center text-[9px] font-black text-white">Z</div>
                      <span>Zoheaca Healthcare Hub</span>
                      <X className="w-3 h-3 text-slate-400 ml-1 hover:text-slate-600 cursor-pointer" />
                    </div>
                    <div className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-200/50 cursor-pointer transition-colors">
                      <span>NABH Hospital Directory</span>
                    </div>
                    <div className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-200/60 cursor-pointer transition-colors text-sm font-bold">
                      +
                    </div>
                  </div>

                  {/* Safari Clean Smart URL Omnibox */}
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex items-center gap-1.5 text-slate-400 px-1">
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 bg-white/90 hover:bg-white rounded-xl py-1.5 px-3.5 border border-slate-200/90 flex items-center justify-between text-xs text-slate-700 shadow-2xs transition-all">
                      <div className="flex items-center gap-2 font-mono text-[11px] truncate">
                        <span className="w-2 h-2 rounded-full bg-[#0FA87A]" />
                        <span className="font-bold text-slate-900">zoheaca.in</span>
                        <span className="text-slate-400">/patient/clinical-ecosystem</span>
                      </div>
                      <span className="w-2 h-2 rounded-full bg-[#0FA87A]/80 shrink-0" />
                    </div>
                    <div className="hidden md:flex items-center gap-1 text-[11px] text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-semibold shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0FA87A]" />
                      <span>ABDM Certified</span>
                    </div>
                  </div>
                </div>

                {/* 2. Interactive Stage Manager Window Space (2-Column Studio Grid) */}
                <div className="relative z-20 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 pt-3 sm:pt-4">

                  {/* Left Main Window: Unified Healthcare Services Hub (7 Cols) */}
                  <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-[0_4px_20px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                    
                    {/* Window Titlebar */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        </div>
                        <span className="text-xs font-bold text-slate-800 ml-1">Unified Healthcare Portal</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 font-medium">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 font-bold text-slate-700">1,500+ Beds Active</span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">ABDM Live</span>
                      </div>
                    </div>

                    {/* In-App Live Search Bar */}
                    <div className="mt-3 relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        readOnly
                        placeholder="Search accredited hospitals, doctors, blood tests & health checkups..."
                        className="w-full pl-9 pr-24 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none cursor-default"
                      />
                      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] text-slate-600 font-medium flex items-center gap-0.5">
                          <MapPin className="w-2.5 h-2.5 text-rose-500" /> All India
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#0FA87A] text-white text-[10px] font-bold">
                          Instant Book
                        </span>
                      </div>
                    </div>

                    {/* 4 Interactive Service Modules */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 flex-1">

                      {/* Card 1: Partner Hospitals */}
                      <Link
                        to="/find-doctor"
                        className="group bg-gradient-to-br from-emerald-50/40 via-white to-slate-50/80 hover:to-emerald-50/60 p-3 sm:p-3.5 rounded-2xl border border-emerald-100/90 hover:border-[#0FA87A] transition-all duration-200 text-left flex flex-col justify-between shadow-2xs hover:shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-8 h-8 rounded-xl bg-emerald-100/80 text-[#0FA87A] flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                              1,500+ Centers
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-[#0B2854] group-hover:text-[#0FA87A] transition-colors leading-snug">
                            Find Partner Hospitals
                          </h4>
                          <p className="text-[11px] text-[#556987] mt-1 leading-relaxed line-clamp-2">
                            Real-time ICU & bed tracking with instant NABH OPD booking.
                          </p>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-slate-100/90 flex items-center gap-1 text-[11px] font-bold text-[#0FA87A]">
                          <span>Explore Hospitals</span>
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </Link>

                      {/* Card 2: 24/7 Emergency & Ambulance */}
                      <Link
                        to="/find-doctor"
                        className="group bg-gradient-to-br from-rose-50/40 via-white to-slate-50/80 hover:to-rose-50/60 p-3 sm:p-3.5 rounded-2xl border border-rose-100/90 hover:border-rose-400 transition-all duration-200 text-left flex flex-col justify-between shadow-2xs hover:shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-8 h-8 rounded-xl bg-rose-100/80 text-rose-600 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                              <HeartPulse className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-bold text-rose-700 bg-rose-100/70 px-2 py-0.5 rounded-full">
                              24/7 SOS Live
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-[#0B2854] group-hover:text-rose-600 transition-colors leading-snug">
                            Emergency & Ambulance
                          </h4>
                          <p className="text-[11px] text-[#556987] mt-1 leading-relaxed line-clamp-2">
                            Rapid GPS ambulance dispatch with real-time casualty triage.
                          </p>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-slate-100/90 flex items-center gap-1 text-[11px] font-bold text-rose-600">
                          <span>Get Instant Help</span>
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </Link>

                      {/* Card 3: Lab Tests & Diagnostics */}
                      <Link
                        to="/find-doctor"
                        className="group bg-gradient-to-br from-sky-50/40 via-white to-slate-50/80 hover:to-sky-50/60 p-3 sm:p-3.5 rounded-2xl border border-sky-100/90 hover:border-sky-400 transition-all duration-200 text-left flex flex-col justify-between shadow-2xs hover:shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-8 h-8 rounded-xl bg-sky-100/80 text-sky-600 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                              <FlaskConical className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-bold text-sky-700 bg-sky-100/70 px-2 py-0.5 rounded-full">
                              Home Sample
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-[#0B2854] group-hover:text-sky-600 transition-colors leading-snug">
                            Lab Tests & Diagnostics
                          </h4>
                          <p className="text-[11px] text-[#556987] mt-1 leading-relaxed line-clamp-2">
                            Certified pathology blood tests with 6-hr verified digital reports.
                          </p>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-slate-100/90 flex items-center gap-1 text-[11px] font-bold text-sky-600">
                          <span>Book Lab Test</span>
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </Link>

                      {/* Card 4: Health Plans & Wellness */}
                      <Link
                        to="/find-doctor"
                        className="group bg-gradient-to-br from-teal-50/40 via-white to-slate-50/80 hover:to-teal-50/60 p-3 sm:p-3.5 rounded-2xl border border-teal-100/90 hover:border-teal-400 transition-all duration-200 text-left flex flex-col justify-between shadow-2xs hover:shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <div className="w-8 h-8 rounded-xl bg-teal-100/80 text-teal-700 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                              <ShieldCheck className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded-full">
                              Up to 60% Off
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-[#0B2854] group-hover:text-teal-700 transition-colors leading-snug">
                            Full-Body Health Plans
                          </h4>
                          <p className="text-[11px] text-[#556987] mt-1 leading-relaxed line-clamp-2">
                            Comprehensive preventive screening packages for entire family.
                          </p>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-slate-100/90 flex items-center gap-1 text-[11px] font-bold text-teal-700">
                          <span>View Packages</span>
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </Link>

                    </div>
                  </div>

                  {/* Right Floating Window: On-Duty Specialists Telehealth (5 Cols) */}
                  <div className="lg:col-span-5 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-[0_4px_20px_rgba(0,0,0,0.04)] flex flex-col justify-between">
                    
                    {/* Window Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-slate-300" />
                          <span className="w-2 h-2 rounded-full bg-slate-300" />
                          <span className="w-2 h-2 rounded-full bg-slate-300" />
                        </div>
                        <span className="text-xs font-bold text-slate-800 ml-1">On-Duty Specialists</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Online Now
                      </span>
                    </div>

                    {/* Instant Video Call Banner */}
                    <div className="mt-3 bg-gradient-to-r from-[#0B2545] to-[#0D3B66] rounded-xl p-3 text-white flex items-center justify-between shadow-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                          <Video className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="text-left">
                          <div className="text-xs font-bold leading-tight">Instant Video Call</div>
                          <div className="text-[10px] text-slate-300">Connect in &lt; 2 mins • 24/7 Live</div>
                        </div>
                      </div>
                      <Link
                        to="/find-doctor"
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-[#0B2545] text-xs font-bold shrink-0 transition-colors shadow-2xs"
                      >
                        Start Call
                      </Link>
                    </div>

                    {/* 3 Real Accredited Doctor Profiles */}
                    <div className="space-y-2 mt-3 flex-1 flex flex-col justify-around">

                      {/* Doctor 1: Dr. Ananya Sharma */}
                      <div className="bg-slate-50 hover:bg-emerald-50/40 rounded-xl p-2.5 border border-slate-200/90 hover:border-emerald-300 flex items-center justify-between gap-2 transition-all shadow-2xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src="/doctor-ananya-sharma-hd.jpg"
                              alt="Dr. Ananya Sharma"
                              className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500 shadow-2xs"
                            />
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                          </div>
                          <div className="text-left min-w-0">
                            <div className="text-xs font-bold text-[#0B2854] truncate flex items-center gap-1">
                              <span>Dr. Ananya Sharma</span>
                              <CheckCircle2 className="w-3 h-3 text-[#0FA87A]" />
                            </div>
                            <div className="text-[10px] text-[#0FA87A] font-semibold truncate">Chief Medical Officer</div>
                            <div className="text-[10px] text-amber-600 font-bold">★ 4.9 (850+ Reviews)</div>
                          </div>
                        </div>
                        <Link
                          to="/find-doctor"
                          className="px-2.5 py-1 rounded-lg bg-[#0FA87A] hover:bg-[#0d946b] text-white text-[10px] font-bold shrink-0 transition-colors shadow-2xs"
                        >
                          Consult
                        </Link>
                      </div>

                      {/* Doctor 2: Dr. Amit Patel */}
                      <div className="bg-slate-50 hover:bg-emerald-50/40 rounded-xl p-2.5 border border-slate-200/90 hover:border-emerald-300 flex items-center justify-between gap-2 transition-all shadow-2xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src="/doctor-amit-patel-hd.jpg"
                              alt="Dr. Amit Patel"
                              className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500 shadow-2xs"
                            />
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                          </div>
                          <div className="text-left min-w-0">
                            <div className="text-xs font-bold text-[#0B2854] truncate flex items-center gap-1">
                              <span>Dr. Amit Patel</span>
                              <CheckCircle2 className="w-3 h-3 text-[#0FA87A]" />
                            </div>
                            <div className="text-[10px] text-[#0FA87A] font-semibold truncate">Sr. Neurosurgeon</div>
                            <div className="text-[10px] text-amber-600 font-bold">★ 4.9 (620+ Reviews)</div>
                          </div>
                        </div>
                        <Link
                          to="/find-doctor"
                          className="px-2.5 py-1 rounded-lg bg-[#0FA87A] hover:bg-[#0d946b] text-white text-[10px] font-bold shrink-0 transition-colors shadow-2xs"
                        >
                          Consult
                        </Link>
                      </div>

                      {/* Doctor 3: Dr. Priya Nair */}
                      <div className="bg-slate-50 hover:bg-emerald-50/40 rounded-xl p-2.5 border border-slate-200/90 hover:border-emerald-300 flex items-center justify-between gap-2 transition-all shadow-2xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative shrink-0">
                            <img
                              src="/doctor-priya-nair-hd.jpg"
                              alt="Dr. Priya Nair"
                              className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500 shadow-2xs"
                            />
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                          </div>
                          <div className="text-left min-w-0">
                            <div className="text-xs font-bold text-[#0B2854] truncate flex items-center gap-1">
                              <span>Dr. Priya Nair</span>
                              <CheckCircle2 className="w-3 h-3 text-[#0FA87A]" />
                            </div>
                            <div className="text-[10px] text-[#0FA87A] font-semibold truncate">Lead Pediatrician</div>
                            <div className="text-[10px] text-amber-600 font-bold">★ 4.8 (540+ Reviews)</div>
                          </div>
                        </div>
                        <Link
                          to="/find-doctor"
                          className="px-2.5 py-1 rounded-lg bg-[#0FA87A] hover:bg-[#0d946b] text-white text-[10px] font-bold shrink-0 transition-colors shadow-2xs"
                        >
                          Consult
                        </Link>
                      </div>

                    </div>

                    {/* Security & Trust Footer */}
                    <div className="text-center pt-1 border-t border-slate-100 text-[10px] text-slate-500 font-medium">
                      <span>🔒 100% ABDM Compliant • 256-Bit Encrypted</span>
                    </div>

                  </div>

                </div>

                {/* 3. iPadOS Bottom Home Indicator Bar (Clean Minimalist) */}
                <div className="relative z-30 pt-3 pb-1 flex flex-col items-center">
                  <div className="w-36 sm:w-44 h-1.5 bg-slate-800/80 rounded-full mx-auto shadow-2xs" />
                </div>

              </div>
            </div>
          </motion.div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 9: PATIENT TESTIMONIALS (Continuous Cutout Marquee)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-16 sm:py-24 bg-white overflow-hidden border-t border-slate-200/50">
        <div className="max-w-[1420px] mx-auto px-4 sm:px-6 lg:px-10 mb-12 sm:mb-16">

          {/* Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 text-left">
            <div className="max-w-xl">
              <ScrollFillHeading
                as="h2"
                className="text-3xl sm:text-4xl lg:text-[46px] xl:text-[52px] font-extrabold tracking-[-0.035em] leading-[1.12]"
              >
                Trusted Experiences <br />
                Shared by Our Patients
              </ScrollFillHeading>
            </div>
            <div className="max-w-md pt-2 lg:text-left">
              <p className="text-xs sm:text-sm text-[#64748B] font-medium leading-relaxed">
                Trusted Experiences Shared by Our Patients, Highlighting the Care and Confidence They Receive With Every Visit
              </p>
            </div>
          </div>

        </div>

        {/* Continuous Seamless Infinite Marquee Track with 2-Piece Split Cards */}
        <div className="relative w-full overflow-hidden py-4 sm:py-6">
          {/* Edge Cutout / Gradient Mask Overlay */}
          <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-r from-[#FAFCFF] to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-l from-[#FAFCFF] to-transparent z-10 pointer-events-none" />

          <div className="flex items-start gap-5 sm:gap-6 animate-marquee-reviews">
            {[
              {
                id: 1,
                type: 'authorTop',
                author: {
                  name: 'Cody Fisher',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-rohan.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: '“The doctors were attentive and explained everything clearly. I felt cared for during my visit. Highly recommended! “The doctors were attentive and explained everything clearly. ”',
                },
              },
              {
                id: 2,
                type: 'reviewTop',
                author: {
                  name: 'Albert Flores',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-vikram.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: 'The doctors were incredibly attentive and provided clear explanations. I felt well taken care of during my visit. Highly recommend!',
                },
              },
              {
                id: 3,
                type: 'authorTop',
                author: {
                  name: 'Robert Fox',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-asha.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: '“The doctors were attentive and explained everything clearly. I felt cared for during my visit. Highly recommended! “The doctors were attentive and explained everything clearly. ”',
                },
              },
              {
                id: 4,
                type: 'reviewTop',
                author: {
                  name: 'Devon Lane',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-neha.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: 'The doctors were incredibly attentive and provided clear explanations. I felt well taken care of during my visit. Highly recommend!',
                },
              },
              {
                id: 5,
                type: 'authorTop',
                author: {
                  name: 'Eleanor Pena',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-ananya.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: '“The doctors were attentive and explained everything clearly. I felt cared for during my visit. Highly recommended! “The doctors were attentive and explained everything clearly. ”',
                },
              },
              {
                id: 6,
                type: 'reviewTop',
                author: {
                  name: 'Guy Hawkins',
                  specialty: 'Ophthalmologist',
                  avatar: '/patient-david-kim.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: 'The doctors were incredibly attentive and provided clear explanations. I felt well taken care of during my visit. Highly recommend!',
                },
              },
              {
                id: 7,
                type: 'authorTop',
                author: {
                  name: 'Cody Fisher',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-rohan.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: '“The doctors were attentive and explained everything clearly. I felt cared for during my visit. Highly recommended! “The doctors were attentive and explained everything clearly. ”',
                },
              },
              {
                id: 8,
                type: 'reviewTop',
                author: {
                  name: 'Albert Flores',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-vikram.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: 'The doctors were incredibly attentive and provided clear explanations. I felt well taken care of during my visit. Highly recommend!',
                },
              },
              {
                id: 9,
                type: 'authorTop',
                author: {
                  name: 'Robert Fox',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-asha.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: '“The doctors were attentive and explained everything clearly. I felt cared for during my visit. Highly recommended! “The doctors were attentive and explained everything clearly. ”',
                },
              },
              {
                id: 10,
                type: 'reviewTop',
                author: {
                  name: 'Devon Lane',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-neha.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: 'The doctors were incredibly attentive and provided clear explanations. I felt well taken care of during my visit. Highly recommend!',
                },
              },
              {
                id: 11,
                type: 'authorTop',
                author: {
                  name: 'Eleanor Pena',
                  specialty: 'Ophthalmologist',
                  avatar: '/avatar-ananya.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: '“The doctors were attentive and explained everything clearly. I felt cared for during my visit. Highly recommended! “The doctors were attentive and explained everything clearly. ”',
                },
              },
              {
                id: 12,
                type: 'reviewTop',
                author: {
                  name: 'Guy Hawkins',
                  specialty: 'Ophthalmologist',
                  avatar: '/patient-david-kim.jpg',
                  rating: '4.9',
                },
                review: {
                  stars: 5,
                  text: 'The doctors were incredibly attentive and provided clear explanations. I felt well taken care of during my visit. Highly recommend!',
                },
              },
            ].map((col, idx) => (
              <div
                key={`${col.id}-${idx}`}
                className="w-[300px] sm:w-[350px] lg:w-[380px] shrink-0 flex flex-col gap-3.5 sm:gap-4 text-left"
              >
                {col.type === 'authorTop' ? (
                  <>
                    {/* Top Author Block */}
                    <div className="bg-white rounded-[20px] sm:rounded-[22px] p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={col.author.avatar}
                          alt={col.author.name}
                          className="w-12 h-12 rounded-[14px] object-cover border border-slate-200/80 shadow-2xs"
                        />
                        <div>
                          <h4 className="font-extrabold text-[15px] sm:text-base text-[#0B2545] leading-tight">
                            {col.author.name}
                          </h4>
                          <span className="text-xs text-[#64748B] font-medium mt-0.5 block">
                            {col.author.specialty}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 pl-2">
                        <div className="h-8 w-px bg-slate-200/80" />
                        <div className="text-2xl sm:text-3xl font-black text-[#0B2545] tracking-tight pr-1">
                          {col.author.rating}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Review Block */}
                    <div className="bg-white rounded-[22px] sm:rounded-[26px] p-5 sm:p-6 border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-start min-h-[190px] sm:min-h-[210px]">
                      <div className="flex items-center gap-1 mb-3.5 text-amber-400">
                        {[...Array(col.review.stars)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <div className="border-t border-slate-100 mb-3.5" />
                      <p className="text-sm sm:text-[14.5px] text-[#334155] font-medium leading-relaxed">
                        {col.review.text}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Top Review Block */}
                    <div className="bg-white rounded-[22px] sm:rounded-[26px] p-5 sm:p-6 border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-start min-h-[190px] sm:min-h-[210px]">
                      <div className="flex items-center gap-1 mb-3.5 text-amber-400">
                        {[...Array(col.review.stars)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <div className="border-t border-slate-100 mb-3.5" />
                      <p className="text-sm sm:text-[14.5px] text-[#334155] font-medium leading-relaxed">
                        {col.review.text}
                      </p>
                    </div>

                    {/* Bottom Author Block */}
                    <div className="bg-white rounded-[20px] sm:rounded-[22px] p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img
                          src={col.author.avatar}
                          alt={col.author.name}
                          className="w-12 h-12 rounded-[14px] object-cover border border-slate-200/80 shadow-2xs"
                        />
                        <div>
                          <h4 className="font-extrabold text-[15px] sm:text-base text-[#0B2545] leading-tight">
                            {col.author.name}
                          </h4>
                          <span className="text-xs text-[#64748B] font-medium mt-0.5 block">
                            {col.author.specialty}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 pl-2">
                        <div className="h-8 w-px bg-slate-200/80" />
                        <div className="text-2xl sm:text-3xl font-black text-[#0B2545] tracking-tight pr-1">
                          {col.author.rating}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 9.5: FREQUENTLY ASKED QUESTIONS (Accordion)
      ───────────────────────────────────────────────────────────── */}
      <section
        ref={faqRef}
        className="relative z-30 w-full bg-white py-20 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 overflow-hidden border-t border-slate-200/60"
      >
        {/* ── Left Side Geometric Gradient Shape (Top-Left) ── */}
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 w-[180px] sm:w-[260px] md:w-[340px] lg:w-[420px] h-[340px] sm:h-[420px] lg:h-[480px] pointer-events-none -z-10 select-none"
        >
          <svg
            viewBox="0 0 380 460"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="faqLeftGrad" x1="0%" y1="20%" x2="100%" y2="80%">
                <stop offset="0%" stopColor="#4eead0" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#8cf5e4" stopOpacity="0.55" />
                <stop offset="75%" stopColor="#cbfaf2" stopOpacity="0.30" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0,0 Q160,30 260,110 Q380,210 330,310 Q280,410 140,440 L0,460 Z"
              fill="url(#faqLeftGrad)"
            />
          </svg>
        </div>

        {/* ── Right Side Geometric Gradient Shape (Bottom-Right) ── */}
        <div
          aria-hidden="true"
          className="absolute right-0 bottom-0 w-[180px] sm:w-[260px] md:w-[340px] lg:w-[420px] h-[340px] sm:h-[420px] lg:h-[480px] pointer-events-none -z-10 select-none"
        >
          <svg
            viewBox="0 0 380 460"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="faqRightGrad" x1="100%" y1="20%" x2="0%" y2="80%">
                <stop offset="0%" stopColor="#818cf8" stopOpacity="0.75" />
                <stop offset="40%" stopColor="#93c5fd" stopOpacity="0.60" />
                <stop offset="75%" stopColor="#c7d2fe" stopOpacity="0.30" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M380,0 Q220,30 120,110 Q0,210 50,310 Q100,410 240,440 L380,460 Z"
              fill="url(#faqRightGrad)"
            />
          </svg>
        </div>

        <div className="max-w-[760px] mx-auto text-center relative z-10">

          {/* Eyebrow */}
          <p className="text-xs sm:text-sm font-semibold text-[#506385] tracking-wide mb-1.5">
            Ask Us Anything
          </p>

          {/* Centered Heading */}
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0F172A] tracking-[-0.03em] leading-tight mb-2.5">
            Frequently Asked Questions
          </h2>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-slate-500 font-normal leading-relaxed max-w-md mx-auto mb-9 sm:mb-11">
            Our friendly team would love to answer your questions.
          </p>

          {/* Centered Accordion List */}
          <div className="flex flex-col gap-3.5 sm:gap-4 text-left w-full">
            {[
              {
                id: 1,
                question: 'How do I book an appointment with a specialist?',
                answer:
                  'You can search for verified doctors by specialty, hospital, or location on Zoheaca, select your preferred date and time slot, and confirm instant in-clinic or 4K video consultations in under two minutes.',
              },
              {
                id: 2,
                question: 'How do I consult with a doctor via online video?',
                answer:
                  'Once your video appointment is confirmed, you receive an encrypted consultation link. Simply join from your phone, tablet, or browser for high-definition, private consultations with instant digital prescriptions.',
              },
              {
                id: 3,
                question: 'Are there different pricing plans or consultation fees available?',
                answer:
                  'Consultation fees are set transparently by each specialist and hospital with zero hidden platform charges. You can choose from single visits to annual comprehensive family care plans.',
              },
              {
                id: 4,
                question: 'How are doctors verified on the platform?',
                answer:
                  'Every medical practitioner on Zoheaca undergoes strict multi-point credential audits, National Medical Council license verification, and authentic clinical outcome assessments.',
              },
              {
                id: 5,
                question: 'Do you accept health insurance and cashless claims?',
                answer:
                  'Yes, we partner with leading health insurance providers across India to support instant cashless hospital admissions, pre-authorization, and seamless claim processing.',
              },
              {
                id: 6,
                question: 'Can I book home diagnostic lab tests and medicine delivery?',
                answer:
                  'Yes, certified phlebotomists can collect samples directly from your home with NABL-accredited digital reports delivered to your account in 6-12 hours, plus seamless doorstep pharmacy delivery.',
              },
              {
                id: 7,
                question: 'Is my health records and prescription history private and secure?',
                answer:
                  'All health records are protected with bank-grade 256-bit encryption and strict ABDM compliance. Only you and your explicitly authorized doctors have access.',
              },
            ].map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <motion.div
                  key={item.id}
                  layout
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  animate={{
                    scale: isOpen ? 1.025 : 1,
                    y: isOpen ? -6 : 0,
                    boxShadow: isOpen
                      ? '0 20px 45px -12px rgba(15, 23, 42, 0.12), 0 0 25px rgba(255, 255, 255, 0.9)'
                      : '0 2px 8px -2px rgba(15, 23, 42, 0.04)',
                  }}
                  whileTap={{ scale: 0.985 }}
                  transition={{
                    type: 'spring',
                    stiffness: 380,
                    damping: 24,
                    mass: 0.7,
                  }}
                  className={`rounded-2xl select-none cursor-pointer border relative overflow-hidden will-change-transform ${
                    isOpen
                      ? 'bg-white border-slate-200/90 ring-1 ring-emerald-500/20 p-5 sm:p-6 z-20'
                      : 'bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#0F172A] border-slate-200/80 px-5 sm:px-6 py-4.5 sm:py-5 z-0'
                  }`}
                >
                  {/* Lite greenish upper border highlight when open */}
                  {isOpen && (
                    <div className="absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-emerald-300/80 via-emerald-400 to-teal-300/80 shadow-[0_1px_8px_rgba(16,185,129,0.3)] pointer-events-none z-20" />
                  )}

                  {/* Subtle ambient sparkle glow when open */}
                  {isOpen && (
                    <div className="absolute top-0 right-0 w-36 h-36 bg-radial from-sky-100/50 via-indigo-50/20 to-transparent pointer-events-none -mr-10 -mt-10 rounded-full blur-xl" />
                  )}

                  {/* Header row */}
                  <div className="w-full flex items-center justify-between gap-4 relative z-10">
                    <span
                      className={`text-sm sm:text-base font-semibold tracking-[-0.015em] leading-snug ${
                        isOpen ? 'text-[#0B2545] font-bold' : 'text-[#0F172A]'
                      }`}
                    >
                      {item.question}
                    </span>

                    <div className="shrink-0 flex items-center justify-center">
                      {isOpen ? (
                        <MinusCircle className="w-5 h-5 text-slate-700" />
                      ) : (
                        <PlusCircle className="w-5 h-5 text-slate-400 group-hover:text-slate-600" />
                      )}
                    </div>
                  </div>

                  {/* Smooth collapsible answer */}
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: -4 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -4 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden pt-3 mt-2.5 border-t border-slate-100 relative z-10"
                    >
                      <div className="flex items-start gap-2.5">
                        <Sparkles className="w-4 h-4 text-amber-400/90 shrink-0 mt-0.5 animate-pulse" />
                        <p className="text-xs sm:text-[13.5px] text-slate-600 font-normal leading-relaxed">
                          {item.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 9.8: HEALTH BLOGS & INSIGHTS (3D Interactive Broadsheet Newspaper)
      ───────────────────────────────────────────────────────────── */}
      <HealthChronicle3D />

      {/* ─────────────────────────────────────────────────────────────
          SECTION 10: TRUSTED HEALTHCARE PARTNER LOGOS (Full Color)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-10 bg-white border-y border-[#E5EAF2]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">

            {/* Left Nav Arrow */}
            <button
              type="button"
              className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-400 hover:text-[#0FA87A] hover:border-emerald-300 flex items-center justify-center shadow-xs transition-colors shrink-0 cursor-pointer"
              aria-label="Previous partners"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Partner Logos Strip */}
            <div className="flex items-center justify-between flex-1 gap-8 sm:gap-12 lg:gap-16 overflow-x-auto py-4 px-3 no-scrollbar">

              {/* 1. MAX Healthcare */}
              <div className="flex items-center shrink-0 hover:scale-105 transition-transform h-14 sm:h-16">
                <img
                  src="/brand-logo-max.png"
                  alt="MAX Healthcare"
                  className="h-12 sm:h-14 w-auto object-contain"
                />
              </div>

              {/* 2. Apollo HOSPITALS */}
              <div className="flex items-center shrink-0 hover:scale-105 transition-transform h-14 sm:h-16">
                <img
                  src="/brand-logo-apollo.png"
                  alt="Apollo Hospitals"
                  className="h-14 sm:h-16 w-auto object-contain"
                />
              </div>

              {/* 3. Fortis HEALTHCARE */}
              <div className="flex items-center shrink-0 hover:scale-105 transition-transform h-14 sm:h-16">
                <img
                  src="/brand-logo-fortis.png"
                  alt="Fortis Healthcare"
                  className="h-12 sm:h-14 w-auto object-contain"
                />
              </div>

              {/* 4. Manipal Hospitals */}
              <div className="flex items-center shrink-0 hover:scale-105 transition-transform h-14 sm:h-16">
                <img
                  src="/brand-logo-manipal.png"
                  alt="Manipal Hospitals"
                  className="h-12 sm:h-14 w-auto object-contain"
                />
              </div>

              {/* 5. Dr Lal PathLabs */}
              <div className="flex items-center shrink-0 hover:scale-105 transition-transform h-14 sm:h-16">
                <img
                  src="/brand-logo-drlal.png"
                  alt="Dr Lal PathLabs"
                  className="h-10 sm:h-12 w-auto object-contain rounded-xs shadow-2xs"
                />
              </div>

              {/* 6. METROPOLIS */}
              <div className="flex items-center shrink-0 hover:scale-105 transition-transform h-14 sm:h-16">
                <img
                  src="/brand-logo-metropolis.png"
                  alt="Metropolis"
                  className="h-10 sm:h-12 w-auto object-contain"
                />
              </div>

            </div>

            {/* Right Nav Arrow */}
            <button
              type="button"
              className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-400 hover:text-[#0FA87A] hover:border-emerald-300 flex items-center justify-center shadow-xs transition-colors shrink-0 cursor-pointer"
              aria-label="Next partners"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 11: PREMIUM HEALTHCARE CTA BANNER (Exact Reference Match)
      ───────────────────────────────────────────────────────────── */}
      <section className="w-full py-12 sm:py-16 bg-white border-t border-slate-100">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">

          {/* Main Rich Emerald Banner Box */}
          <div
            className="relative w-full rounded-[28px] sm:rounded-[32px] overflow-hidden px-6 sm:px-10 lg:px-14 py-8 lg:py-0 text-white shadow-2xl shadow-emerald-950/20 border border-emerald-400/25 flex flex-col lg:flex-row items-center justify-between gap-6 min-h-[220px]"
            style={{
              background: 'linear-gradient(108deg, #028056 0%, #069367 22%, #0FA87A 50%, #16be8a 78%, #36dfa4 100%)'
            }}
          >

            {/* Background Decorative Element 1: Ambient Radial Light Blobs */}
            <div className="absolute top-1/2 right-[25%] -translate-y-1/2 w-[440px] h-[440px] rounded-full bg-radial from-white/20 via-emerald-200/10 to-transparent pointer-events-none blur-2xl" />
            <div className="absolute -bottom-20 -left-20 w-[360px] h-[360px] rounded-full bg-white/10 pointer-events-none blur-3xl" />

            {/* Background Decorative Element 2: Smooth Flowing Wave Ribbons */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
              preserveAspectRatio="none"
              viewBox="0 0 1200 320"
              fill="none"
            >
              <path
                d="M-40 280 C200 300 320 220 540 250 C760 280 900 190 1240 240 L1240 320 L-40 320 Z"
                fill="url(#bannerWaveGrad1)"
              />
              <path
                d="M-20 320 C180 260 380 290 620 220 C860 150 1020 230 1240 180"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="2.5"
              />
              <defs>
                <linearGradient id="bannerWaveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
                  <stop offset="50%" stopColor="#ffffff" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.25" />
                </linearGradient>
              </defs>
            </svg>

            {/* Background Decorative Element 3: Concentric Pulse Rings Behind Family */}
            <div className="absolute top-1/2 left-[57%] -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full border border-white/20 pointer-events-none hidden md:block" />
            <div className="absolute top-1/2 left-[57%] -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full border border-white/10 pointer-events-none hidden md:block" />
            <div className="absolute top-1/2 left-[57%] -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full border border-white/5 pointer-events-none hidden md:block" />

            {/* Background Decorative Element 4: Floating Medical Plus Signs */}
            <span className="absolute top-6 left-[45%] text-white/35 text-xl font-light pointer-events-none select-none hidden lg:block">+</span>
            <span className="absolute bottom-8 left-[38%] text-white/30 text-2xl font-light pointer-events-none select-none hidden lg:block">+</span>

            {/* Background Decorative Element 5: Dot Grid Matrix (Bottom Right) */}
            <div className="absolute bottom-5 right-8 lg:right-14 grid grid-cols-5 gap-2 pointer-events-none opacity-25 hidden sm:grid">
              {Array.from({ length: 20 }).map((_, i) => (
                <span key={i} className="w-1.5 h-1.5 rounded-full bg-white" />
              ))}
            </div>

            {/* Background Decorative Element 6: Handwritten Watermark Script "Care You Can Trust" */}
            <div className="absolute bottom-3 right-5 lg:right-8 pointer-events-none select-none opacity-35 text-right hidden sm:block">
              <span
                className="font-serif italic text-emerald-100/90 text-xl sm:text-2xl leading-none tracking-tight block"
                style={{ fontFamily: "'Playfair Display', Georgia, 'Brush Script MT', cursive, serif" }}
              >
                Care
              </span>
              <span
                className="font-serif italic text-emerald-100/90 text-lg sm:text-xl leading-none tracking-tight block ml-2"
                style={{ fontFamily: "'Playfair Display', Georgia, 'Brush Script MT', cursive, serif" }}
              >
                You Can Trust
              </span>
            </div>

            {/* ── 1. Left: Heading & Subtitle ── */}
            <div className="text-left z-10 max-w-lg lg:max-w-md py-6 lg:py-10">
              {/* Kicker badge */}
              <div className="flex items-center gap-2.5 mb-3.5">
                <span className="w-7 h-[2px] bg-white/80 rounded-full" />
                <span className="text-[10px] sm:text-[11.5px] font-bold text-white/95 tracking-[0.16em] uppercase">
                  BETTER CARE. BRIGHTER TOMORROW.
                </span>
              </div>

              {/* Main Headline */}
              <h2 className="text-2xl sm:text-3xl lg:text-[38px] xl:text-[42px] font-extrabold text-white leading-[1.12] tracking-[-0.035em] mb-3">
                Your health<br />deserves a simpler<br />experience.
              </h2>

              {/* Subtitle */}
              <p className="text-xs sm:text-[13.5px] lg:text-sm text-emerald-50/90 leading-relaxed font-normal">
                Find care. Book confidently. Keep everything connected.
              </p>
            </div>

            {/* ── 2. Center: Campaign Family Cutout with Floating Badges ── */}
            <div className="relative z-10 flex items-end justify-center shrink-0 self-end -mb-0.5 pt-4 lg:pt-0">

              {/* Floating Glass Badge (Top Left of Family): "Healthier Families Happier Tomorrows" */}
              <div className="absolute top-2 sm:top-4 -left-3 sm:-left-8 z-20 bg-white/20 backdrop-blur-md border border-white/35 rounded-2xl px-3 sm:px-3.5 py-2 sm:py-2.5 shadow-lg shadow-emerald-950/20 flex items-center gap-2.5 sm:gap-3 pointer-events-none">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/25 border border-white/30 flex items-center justify-center text-white shrink-0 shadow-inner">
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
                <div className="text-left text-white leading-[1.15] font-medium text-[10px] sm:text-[11px]">
                  <p>Healthier</p>
                  <p>Families</p>
                  <p>Happier</p>
                  <p>Tomorrows</p>
                </div>
              </div>

              {/* Floating Circular Heartbeat Pulse Badge (Right of Family) */}
              <div className="absolute top-6 sm:top-8 -right-2 sm:-right-6 z-20 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/35 flex items-center justify-center shadow-lg shadow-emerald-950/20 pointer-events-none">
                <svg className="w-6 h-6 text-white stroke-[2.2]" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h3.5l2-5 3.5 10 2.5-6 2 2.5h4.5" />
                </svg>
              </div>

              {/* Family Cutout Image */}
              <div className="w-64 sm:w-72 lg:w-84 xl:w-92 h-52 sm:h-58 lg:h-64 flex items-end justify-center">
                <img
                  src="/cta-banner-family-perfect.png"
                  alt="Happy Healthcare Family with Doctor"
                  className="w-full h-full object-contain object-bottom select-none drop-shadow-md"
                />
              </div>
            </div>

            {/* ── 3. Right: Stacked Action Buttons ── */}
            <div className="flex flex-col gap-3 w-full sm:w-[220px] lg:w-[230px] z-10 shrink-0 py-6 lg:py-10">

              {/* Primary Pill Button: Find a Doctor */}
              <Link
                to="/find-doctors"
                className="group w-full py-3.5 px-6 rounded-full bg-white hover:bg-slate-50 text-[#0E2C4D] text-xs sm:text-sm font-bold shadow-md hover:shadow-xl transition-all duration-300 flex items-center justify-between gap-3 active:scale-[0.98] cursor-pointer"
              >
                <span>Find a Doctor</span>
                <span className="w-6 h-6 rounded-full bg-[#0FA87A]/15 text-[#0FA87A] group-hover:bg-[#0FA87A] group-hover:text-white flex items-center justify-center text-xs font-bold transition-colors duration-200">
                  →
                </span>
              </Link>

              {/* Secondary Translucent Pill Button: Explore Healthcare */}
              <Link
                to="/hospitals"
                className="group w-full py-3.5 px-6 rounded-full bg-[#087754]/70 hover:bg-[#087754]/90 border border-white/50 text-white text-xs sm:text-sm font-bold transition-all duration-300 flex items-center justify-between gap-3 active:scale-[0.98] cursor-pointer backdrop-blur-xs shadow-xs"
              >
                <span>Explore Healthcare</span>
                <span className="text-sm font-bold text-white group-hover:translate-x-0.5 transition-transform duration-200">
                  →
                </span>
              </Link>
            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 12: LUXURY BLACK FOOTER WITH BRAND DISPLAY
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-[#121417] text-white pt-14 pb-0 border-t border-[#1e2229]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">

          {/* Main 6-Column Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-[#1e2229] text-left">

            {/* Column 1: Brand & Mission */}
            <div className="lg:col-span-1 pr-2">
              <div className="mb-3.5">
                <ZoheacaLogo to="/" size="sm" textColor="text-white" />
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Your trusted partner in healthcare. Find care, manage records and access better health support anytime.
              </p>

              {/* Social Media Circular Buttons */}
              <div className="flex items-center gap-2">
                <a href="#facebook" className="w-7 h-7 rounded-full bg-[#1e2229] hover:bg-[#0FA87A] text-slate-300 hover:text-white flex items-center justify-center text-xs transition">
                  f
                </a>
                <a href="#instagram" className="w-7 h-7 rounded-full bg-[#1e2229] hover:bg-[#0FA87A] text-slate-300 hover:text-white flex items-center justify-center text-xs transition">
                  📸
                </a>
                <a href="#twitter" className="w-7 h-7 rounded-full bg-[#1e2229] hover:bg-[#0FA87A] text-slate-300 hover:text-white flex items-center justify-center text-xs transition">
                  𝕏
                </a>
                <a href="#youtube" className="w-7 h-7 rounded-full bg-[#1e2229] hover:bg-[#0FA87A] text-slate-300 hover:text-white flex items-center justify-center text-xs transition">
                  ▶
                </a>
                <a href="#linkedin" className="w-7 h-7 rounded-full bg-[#1e2229] hover:bg-[#0FA87A] text-slate-300 hover:text-white flex items-center justify-center text-xs transition">
                  in
                </a>
              </div>
            </div>

            {/* Column 2: Discover */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
                DISCOVER
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li><Link to="/find-doctors" className="hover:text-white transition">Find Doctors</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Hospitals</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Clinics</Link></li>
                <li><Link to="/lab-tests" className="hover:text-white transition">Lab Tests</Link></li>
                <li><Link to="/health-packages" className="hover:text-white transition">Health Packages</Link></li>
              </ul>
            </div>

            {/* Column 3: Policies */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
                POLICIES
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li><Link to="/my-appointments" className="hover:text-white transition">My Appointments</Link></li>
                <li><Link to="/health-records" className="hover:text-white transition">Health Records</Link></li>
                <li><Link to="/family-healthcare" className="hover:text-white transition">Family</Link></li>
                <li><Link to="/payments" className="hover:text-white transition">Payments</Link></li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
                SUPPORT
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li><Link to="/help" className="hover:text-white transition">Help Center</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
                <li><Link to="/support" className="hover:text-white transition">Support</Link></li>
                <li><Link to="/terms" className="hover:text-white transition">Terms of Service</Link></li>
                <li><Link to="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
              </ul>
            </div>

            {/* Column 5: Company */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
                COMPANY
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li><Link to="/about" className="hover:text-white transition">About Us</Link></li>
                <li><Link to="/careers" className="hover:text-white transition">Careers</Link></li>
                <li><Link to="/blog" className="hover:text-white transition">Blog</Link></li>
                <li><Link to="/terms" className="hover:text-white transition">Terms of Service</Link></li>
                <li><Link to="/partner" className="hover:text-white transition">Partner With Us</Link></li>
              </ul>
            </div>

            {/* Column 6: Stay Updated (Newsletter Box) */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
                STAY UPDATED
              </h4>
              <p className="text-xs text-slate-400 mb-3 leading-relaxed">
                Subscribe to get health tips and updates.
              </p>

              {/* Input with Blue Submit Button */}
              <div className="flex items-center bg-white rounded-xl p-1 shadow-sm">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="bg-transparent text-slate-800 text-xs px-2.5 py-1.5 focus:outline-none w-full placeholder:text-slate-400"
                />
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white flex items-center justify-center shrink-0 transition cursor-pointer"
                  aria-label="Subscribe"
                >
                  →
                </button>
              </div>
            </div>

          </div>

          {/* Bottom Bar: Copyright & Made with love */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
            <span>© 2025 Zoheaca Healthcare. All rights reserved.</span>
            <span>Made with ❤️ for better healthcare</span>
          </div>

        </div>

        {/* ── Giant Brand Typography & Bottom Teal Social Bar (Below Footer) ── */}
        <div className="w-full bg-[#121417] border-t border-[#1e2229] pt-14 sm:pt-20 pb-8 overflow-hidden mt-10">

          {/* Giant Brand Typography with Bottom-Up Staggered Reveal Animation */}
          <div className="w-full flex items-center justify-center select-none pointer-events-none px-4">
            <StaggeredLettersZoheaca
              text="Zoheaca"
              className="text-[72px] sm:text-[140px] md:text-[200px] lg:text-[260px] xl:text-[310px]"
            />
          </div>

          {/* Bottom Teal Social Icons Bar */}
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-10 pt-6 border-t border-[#1e2229] flex flex-col sm:flex-row items-center justify-between gap-4">

            {/* 4 Teal/Emerald Round Social Icons (Facebook, LinkedIn, YouTube, Twitter) */}
            <div className="flex items-center gap-3">
              <a
                href="#facebook"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white flex items-center justify-center text-sm font-bold shadow-xs hover:scale-110 transition-all cursor-pointer"
              >
                f
              </a>
              <a
                href="#linkedin"
                aria-label="LinkedIn"
                className="w-9 h-9 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white flex items-center justify-center text-xs font-bold shadow-xs hover:scale-110 transition-all cursor-pointer"
              >
                in
              </a>
              <a
                href="#youtube"
                aria-label="YouTube"
                className="w-9 h-9 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white flex items-center justify-center text-xs shadow-xs hover:scale-110 transition-all cursor-pointer"
              >
                ▶
              </a>
              <a
                href="#twitter"
                aria-label="Twitter"
                className="w-9 h-9 rounded-full bg-[#0FA87A] hover:bg-[#0c8e66] text-white flex items-center justify-center text-xs font-bold shadow-xs hover:scale-110 transition-all cursor-pointer"
              >
                𝕏
              </a>
            </div>

            {/* Right side subtle link / note */}
            <div className="text-xs text-slate-500 font-medium">
              Empowering better healthcare for everyone everywhere.
            </div>

          </div>

        </div>
      </footer>

    </div>
  );
}

export default function Landing() {
  return (
    <HomeDataProvider>
      <LandingContent />
    </HomeDataProvider>
  );
}
