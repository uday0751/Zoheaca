import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Layers,
  Newspaper,
  Mail,
  Play,
  Pause,
  X,
  FileText,
  Check,
  Flame,
  Printer,
  Scissors,
  Share2,
  Sparkles
} from 'lucide-react';

/**
 * Scroll-driven horizontal text reveal heading matching the main website pattern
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

export default function HealthChronicle3D() {
  const [activeCategory, setActiveCategory] = useState('BUSINESS & TRENDS');
  const [is3DView, setIs3DView] = useState(true);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const containerRef = useRef(null);

  // Handle subtle 3D tilt on mouse move
  const handleMouseMove = (e) => {
    if (!containerRef.current || !is3DView) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5; // -0.5 to 0.5
    setMousePos({ x, y });
  };

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setMousePos({ x: 0, y: 0 });
  };

  const handleShare = (story, e) => {
    e?.stopPropagation();
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setSubscribed(true);
      setTimeout(() => setSubscribed(false), 3000);
      setNewsletterEmail('');
    }
  };

  // 3D rotation angles matching realistic physical paper tilt
  const rotateX = is3DView
    ? isHovered
      ? -mousePos.y * 12 + 3.0
      : 3.5
    : 0;
  const rotateY = is3DView
    ? isHovered
      ? mousePos.x * 14 - 3.0
      : -3.5
    : 0;
  const rotateZ = is3DView
    ? isHovered
      ? mousePos.x * 1.8
      : 0.6
    : 0;

  const CATEGORIES = [
    'OPINION',
    'BUSINESS & TRENDS',
    'POLITICS',
    'SPORTS',
    'STYLE & EXPERIENCES',
    'SUSTAINABILITY',
    'ACADEMIC',
    'WORLDS OF LUXURY'
  ];

  // Dynamic Stories mapping per category
  const CATEGORY_CONTENT = {
    'OPINION': {
      lead: {
        id: 'op-1',
        tag: 'MAIN ESSAY',
        subtag: 'CLINICAL PERSPECTIVES',
        title: 'The Algorithmic Doctor: Why Empathy Remains Medicine’s Irreplaceable Diagnostic Tool',
        firstLetter: 'A',
        excerpt:
          's artificial intelligence algorithms surpass human benchmark accuracy in radiologic triage, clinicians must confront an existential imperative: modern patient outcomes flourish within bedside conversation.',
        author: 'Dr. Michael Jordy and Sarah Apsari',
        time: '18 minutes ago',
        image: '/doctor-ananya-sharma-hd.jpg',
        readTime: '5 min read',
      },
      briefs: [
        {
          id: 'op-b1',
          tag: 'ETHICS WIRE',
          title: 'White House healthcare advisors debate ethical guardrails on automated triage systems',
          excerpt: 'Policy architects scrutinize algorithmic liability and clinical autonomy across emergency networks.',
          author: 'Michael Jordy and Sarah Apsari',
          time: '33 minutes ago',
        },
        {
          id: 'op-b2',
          tag: 'SURGEON WELLNESS',
          title: 'The hidden cognitive toll of 14-hour surgical shifts on senior intensivists',
          excerpt: 'Investigative survey reveals systemic burnout patterns and calls for mandatory recovery caps.',
          author: 'Spencer Birnbaum',
          time: '45 minutes ago',
        },
      ],
    },
    'BUSINESS & TRENDS': {
      lead: {
        id: 'bt-1',
        tag: 'MAIN STORY',
        subtag: 'SPECIAL REPORT',
        title: 'House Democrats introduce resolution to censure Rep. Gosar over animated video that depicted him killing Rep. Ocasio-Cortez',
        firstLetter: 'A',
        excerpt:
          'group of House Democrats is introducing a resolution to censure Rep. Paul A. Gosar (R-Ariz.) for posting an altered animated video that depicts violence toward congressional colleagues.',
        author: 'Michael Jordy and Sarah Apsari',
        time: '23 minutes ago',
        image: '/blog-surgery-team.jpg',
        readTime: '4 min read',
      },
      briefs: [
        {
          id: 'bt-b1',
          tag: 'CAPITOL WATCH',
          title: 'White House on defensive as Manchin raises concerns about new spending',
          excerpt: 'Negotiators search for consensus on comprehensive healthcare funding packages.',
          author: 'Michael Jordy and Sarah Apsari',
          time: '33 minutes ago',
        },
        {
          id: 'bt-b2',
          tag: 'EPIDEMIOLOGY',
          title: 'Booster shots most popular in less-vaccinated states where virus rages',
          excerpt: 'Uptake accelerates in high-transmission zones following updated clinical recommendations.',
          author: 'Spencer Birnbaum',
          time: '35 minutes ago',
        },
      ],
    },
    'POLITICS': {
      lead: {
        id: 'pol-1',
        tag: 'POLICY WIRE',
        subtag: 'CONGRESSIONAL DISPATCH',
        title: 'Universal Telehealth Reimbursement Bill Clears Senate Health Committee with Bipartisan Accord',
        firstLetter: 'I',
        excerpt:
          'n a landmark consensus, federal regulators have codified permanent parity for remote digital consultation tariffs, establishing mandatory nationwide insurance subsidization.',
        author: 'Sarah Apsari and Robyn Knowles',
        time: '12 minutes ago',
        image: '/blog-doctors-consult.jpg',
        readTime: '6 min read',
      },
      briefs: [
        {
          id: 'pol-b1',
          tag: 'REGULATION',
          title: 'National Medical Commission mandates unified QR validation on digital prescriptions',
          excerpt: 'Federal directive targets counterfeit pharmaceutical distribution with end-to-end tracing.',
          author: 'Michael Jordy',
          time: '28 minutes ago',
        },
        {
          id: 'pol-b2',
          tag: 'PUBLIC HEALTH',
          title: 'State health ministries approve ₹4,200 Cr tier-2 hospital telemetry modernization fund',
          excerpt: 'Capital allocation aims to eliminate rural emergency room backlog across 18 districts.',
          author: 'Dr. Priya Nair',
          time: '50 minutes ago',
        },
      ],
    },
    'SPORTS': {
      lead: {
        id: 'sp-1',
        tag: 'SPORTS SCIENCE',
        subtag: 'PERFORMANCE LAB',
        title: 'Biometric Telemetry Revolutionizes Elite Athlete Recovery Protocols Across Global Leagues',
        firstLetter: 'E',
        excerpt:
          'lite athletic franchises are adopting real-time autonomic nervous system monitoring, utilizing continuous lactate sensors to cut muscular injury rates by over 45%.',
        author: 'Marcus Holloway & Sports Desk',
        time: '40 minutes ago',
        image: '/package-fullbody.jpg',
        readTime: '4 min read',
      },
      briefs: [
        {
          id: 'sp-b1',
          tag: 'KINESIOLOGY',
          title: 'Cryotherapy vs Active Recovery: Definitive randomized trial findings released',
          excerpt: 'Sports medicine researchers settle decade-long debate on muscular glycogen resynthesis.',
          author: 'Dr. Rohan Das',
          time: '1 hour ago',
        },
        {
          id: 'sp-b2',
          tag: 'NUTRITION',
          title: 'Targeted electrolyte micro-dosing replaces traditional hydration formulas',
          excerpt: 'Olympic endurance runners report significant reduction in heat exhaustion incidents.',
          author: 'Sarah Apsari',
          time: '2 hours ago',
        },
      ],
    },
    'STYLE & EXPERIENCES': {
      lead: {
        id: 'st-1',
        tag: 'LIFESTYLE & LONGEVITY',
        subtag: 'WELLNESS LIVING',
        title: 'The Architecture of Serenity: How Circadian-Aligned Healing Spaces Accelerate Recovery',
        firstLetter: 'M',
        excerpt:
          'odern healthcare architectural institutes are reimagining patient sanctuaries, infusing biodynamic lighting and biophilic greenery to accelerate physiological stabilization.',
        author: 'Elena Rostova & Design Bureau',
        time: '55 minutes ago',
        image: '/about-architecture-skyline.jpg',
        readTime: '5 min read',
      },
      briefs: [
        {
          id: 'st-b1',
          tag: 'HOLISTIC HEALTH',
          title: 'Mindfulness meditation bio-feedback shows tangible telomere preservation',
          excerpt: 'Clinical trials demonstrate regular breathwork reduces chronic inflammatory markers.',
          author: 'Dr. Neha Mehta',
          time: '1 hour ago',
        },
        {
          id: 'st-b2',
          tag: 'NUTRITIONAL GASTRONOMY',
          title: 'Fermented microbiome dietaries become high-end culinary standard',
          excerpt: 'Michelin-starred wellness retreats collaborate with gastroenterologists for gut health.',
          author: 'Sarah Apsari',
          time: '3 hours ago',
        },
      ],
    },
    'SUSTAINABILITY': {
      lead: {
        id: 'su-1',
        tag: 'ECO HEALTH',
        subtag: 'ENVIRONMENTAL INTELLIGENCE',
        title: 'Zero-Emission Hospitals: Green Power and Closed-Loop Medical Waste Systems Lead the Way',
        firstLetter: 'A',
        excerpt:
          's healthcare institutions grapple with substantial carbon footprints, pioneering medical centers are transitioning to 100% solar microgrids and closed-loop recycling.',
        author: 'Dr. Vikram Rao & Climate Health Desk',
        time: '30 minutes ago',
        image: '/about-bg-atrium.jpg',
        readTime: '6 min read',
      },
      briefs: [
        {
          id: 'su-b1',
          tag: 'AIR QUALITY',
          title: 'Urban canopy expansion directly correlated with 28% drop in pediatric asthma',
          excerpt: 'Five-year longitudinal study maps atmospheric particle reduction across urban corridors.',
          author: 'Dr. Priya Nair',
          time: '2 hours ago',
        },
        {
          id: 'su-b2',
          tag: 'PHARMACEUTICAL RECYCLING',
          title: 'Biodegradable packaging mandates enforced across global medicine distribution',
          excerpt: 'Packaging standards drastically reduce marine microplastic contamination from blister packs.',
          author: 'Michael Jordy',
          time: '3 hours ago',
        },
      ],
    },
    'ACADEMIC': {
      lead: {
        id: 'ac-1',
        tag: 'PEER REVIEWED',
        subtag: 'RESEARCH SPOTLIGHT',
        title: 'CRISPR Epigenome Editing Restores Cellular Youth Markers in Preclinical Cardiovascular Trials',
        firstLetter: 'P',
        excerpt:
          'ioneering cellular biologists have mapped targeted chromatin remodeling sequences capable of reversing arterial stiffening without altering core genomic DNA integrity.',
        author: 'Zoheaca Academic Faculty & Harvard Medical',
        time: '1 hour ago',
        image: '/facility-lab.jpg',
        readTime: '7 min read',
      },
      briefs: [
        {
          id: 'ac-b1',
          tag: 'ONCOLOGY',
          title: 'Dual-action CAR-T cell immunotherapy targets solid tumor micro-environments',
          excerpt: 'Phase III clinical data reveals unprecedented response rates in refractory sarcomas.',
          author: 'Dr. Ananya Sharma',
          time: '2 hours ago',
        },
        {
          id: 'ac-b2',
          tag: 'NEUROLOGY',
          title: 'Synaptic plasticity biomarkers identified via non-invasive retinal scanning',
          excerpt: 'Early diagnosis of neurodegenerative patterns possible 7 years before clinical symptoms.',
          author: 'Dr. Vivek Rao',
          time: '4 hours ago',
        },
      ],
    },
    'WORLDS OF LUXURY': {
      lead: {
        id: 'lx-1',
        tag: 'EXCLUSIVE REVIEWS',
        subtag: 'CONCIERGE MEDICINE',
        title: 'Private Longevity Sanctuaries: Inside the Elite Preventative Diagnostic Retreats of the Alps',
        firstLetter: 'N',
        excerpt:
          'estled above the Alpine clouds, ultra-private medical wellness pavilions offer whole-body multi-contrast MRI and hyperbaric oxygen chambers for global executives.',
        author: 'Sarah Apsari & Luxury Health Bureau',
        time: '2 hours ago',
        image: '/facility-hospital.jpg',
        readTime: '5 min read',
      },
      briefs: [
        {
          id: 'lx-b1',
          tag: 'CONCIERGE CARE',
          title: '24/7 dedicated clinical flight teams: The rise of airborne intensive care suites',
          excerpt: 'Custom private jets equipped with ECMO and satellite telemetry for VIP patient transfers.',
          author: 'Michael Jordy',
          time: '3 hours ago',
        },
        {
          id: 'lx-b2',
          tag: 'WELLNESS TECH',
          title: 'Bespoke custom orthotics crafted with robotic additive titanium micro-lattice',
          excerpt: 'High-performance biomechanics merged with couture ergonomic footwear design.',
          author: 'Robyn Knowles',
          time: '5 hours ago',
        },
      ],
    },
  };

  const currentCategoryData = CATEGORY_CONTENT[activeCategory] || CATEGORY_CONTENT['BUSINESS & TRENDS'];
  const leadStory = currentCategoryData.lead;
  const briefs = currentCategoryData.briefs;

  const TRENDING_RANKINGS = [
    {
      num: '#1',
      title: 'Contract lawyers face a growing invasion of surveillance programs that monitor work',
      reads: '34.2k',
      badge: 'HOT WIRE',
    },
    {
      num: '#2',
      title: 'Hawley claims American manhood is broken. Where are his solutions?',
      reads: '28.9k',
      badge: 'POLICY',
    },
    {
      num: '#3',
      title: 'Appeals court temporarily bars release of records to House committee',
      reads: '24.1k',
      badge: 'LEGAL',
    },
    {
      num: '#4',
      title: 'Booster shots most popular in less-vaccinated states where virus rages',
      reads: '19.7k',
      badge: 'HEALTH',
    },
  ];

  return (
    <div className="relative w-full py-12 sm:py-16 bg-white text-slate-800 overflow-hidden select-none border-t border-slate-200/60 font-sans">

      {/* Background Decorative Ambient Newspaper Typography Watermark */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] flex items-center justify-center font-serif text-[140px] sm:text-[220px] font-black text-slate-900 leading-none whitespace-nowrap overflow-hidden">
        NEWS FACTORY
      </div>

      {/* Subtle background warm ambient radial lighting */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-amber-500/[0.04] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-[1340px] mx-auto px-3 sm:px-6 lg:px-8 relative z-10">

        {/* ── TOP CENTER MAIN SECTION HEADING WITH SHADOW EFFECT ANIMATION & PROPER SPACING ── */}
        <div className="relative text-center max-w-3xl mx-auto mb-8 sm:mb-10">

          {/* Animated Ambient Backlight Shadow Glow Effect */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[500px] h-[70px] bg-gradient-to-r from-emerald-400/20 via-teal-300/30 to-emerald-400/20 rounded-full blur-2xl animate-pulse pointer-events-none -z-10" />


          {/* Main Headline with Scroll Fill Effect and Soft Shadow */}
          <div className="block">
            <ScrollFillHeading
              as="h2"
              className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.035em] leading-[1.14] drop-shadow-[0_12px_24px_rgba(11,37,69,0.10)]"
            >
              Our Health Blogs & Insights
            </ScrollFillHeading>
          </div>

          {/* Subtitle Description */}
          <p className="text-sm sm:text-base text-slate-500 font-normal mt-2.5 max-w-xl mx-auto leading-relaxed">
            Authentic medical reporting, clinical breakthroughs, and daily wellness intelligence formatted in an interactive 3D physical broadsheet.
          </p>

          {/* Interactive 3D Perspective Controls Centered */}
          <div className="inline-flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-sm mt-4 sm:mt-5 hover:shadow-md transition-shadow">
            <button
              type="button"
              onClick={() => setIs3DView(true)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                is3DView
                  ? 'bg-[#0FA87A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>3D Broadsheet</span>
            </button>
            <button
              type="button"
              onClick={() => setIs3DView(false)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                !is3DView
                  ? 'bg-[#0FA87A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Flat View</span>
            </button>
          </div>
        </div>

        {/* ── 3D PERSPECTIVE SCENE CONTAINER ── */}
        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          className="relative w-full flex items-center justify-center py-1 sm:py-2"
          style={{ perspective: is3DView ? '2600px' : 'none' }}
        >

          {/* 3D STACK LAYER 3: Bottom-most Physical Sheet */}
          {is3DView && (
            <div
              className="hidden lg:block absolute w-[96%] max-w-[1240px] h-[95%] rounded-[3px] bg-[#D8CAAE] border border-[#C2B294] shadow-2xl pointer-events-none transition-transform duration-500 ease-out overflow-hidden"
              style={{
                transform: `rotateX(${rotateX * 0.75}deg) rotateY(${rotateY * 0.75}deg) rotateZ(${rotateZ + 2.5}deg) translate3d(22px, 18px, -55px)`,
                transformStyle: 'preserve-3d',
                boxShadow: '0 20px 40px -12px rgba(45, 30, 15, 0.30)',
              }}
            >
              <div className="p-6 opacity-25 font-serif text-[#3D3428] space-y-2">
                <div className="h-3 bg-[#5C4F3D] w-1/3 rounded-xs" />
                <div className="h-1.5 bg-[#7D6B52] w-full rounded-xs" />
                <div className="h-1.5 bg-[#7D6B52] w-4/6 rounded-xs" />
              </div>
            </div>
          )}

          {/* 3D STACK LAYER 2: Middle Aged Paper Sheet */}
          {is3DView && (
            <div
              className="hidden sm:block absolute w-[98%] max-w-[1265px] h-[97%] rounded-[3px] bg-[#E5D8BF] border border-[#CEBEA0] shadow-2xl pointer-events-none transition-transform duration-500 ease-out overflow-hidden"
              style={{
                transform: `rotateX(${rotateX * 0.88}deg) rotateY(${rotateY * 0.88}deg) rotateZ(${rotateZ + 1.2}deg) translate3d(11px, 9px, -28px)`,
                transformStyle: 'preserve-3d',
                boxShadow: '0 18px 32px -10px rgba(45, 30, 15, 0.22)',
              }}
            >
              <div className="p-6 opacity-30 font-serif text-[#3D3428] space-y-2">
                <div className="h-3.5 bg-[#4A3E2D] w-1/2 rounded-xs" />
                <div className="h-1.5 bg-[#6E5D46] w-full rounded-xs" />
              </div>
            </div>
          )}

          {/* ── MAIN NEWSPAPER BROADSHEET (Optimized to fit on a single screen) ── */}
          <article
            className="relative w-full max-w-[1280px] bg-[#F2EAE0] text-[#1C1814] rounded-[3px] border border-[#D5C7B2] p-3 sm:p-4 md:p-5 transition-transform duration-500 ease-out font-serif overflow-hidden"
            style={{
              transform: is3DView
                ? `rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) translateZ(20px)`
                : 'none',
              transformStyle: 'preserve-3d',
              boxShadow: is3DView
                ? '-20px 35px 65px -12px rgba(40, 25, 10, 0.26), 0 12px 25px -8px rgba(40, 25, 10, 0.16), 0 0 0 1px rgba(100,75,40,0.12)'
                : '0 12px 30px -8px rgba(40, 25, 10, 0.15), 0 0 0 1px rgba(100,75,40,0.12)',
              backgroundImage: 'linear-gradient(178deg, #F5EEE4 0%, #F2EAE0 45%, #EBE1D2 100%)',
            }}
          >

            {/* Center Fold Crease Shadow */}
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-r from-transparent via-stone-900/[0.04] to-transparent pointer-events-none z-30" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-stone-900/[0.05] pointer-events-none z-30" />

            {/* Dynamic ambient sheen */}
            {is3DView && isHovered && (
              <div
                className="absolute inset-0 pointer-events-none z-30 opacity-25 transition-opacity duration-300"
                style={{
                  background: `radial-gradient(700px circle at ${(mousePos.x + 0.5) * 100}% ${(mousePos.y + 0.5) * 100}%, rgba(255,255,255,0.7), transparent 70%)`,
                }}
              />
            )}

            {/* Stamp Seal on Corner */}
            {is3DView && (
              <div
                className="hidden xl:flex absolute -top-3 -right-3 z-40 w-18 h-18 rounded-full bg-[#1A1612] text-[#0FA87A] border-2 border-[#0FA87A] shadow-xl items-center justify-center text-center p-1 transform rotate-12 transition-transform duration-500 hover:scale-105 cursor-pointer"
                style={{
                  transform: 'translateZ(45px) rotate(12deg)',
                  boxShadow: '0 12px 25px rgba(25, 15, 5, 0.35)',
                }}
                onClick={() => setSelectedStory(leadStory)}
                title="Verified by Zoheaca Medical Council"
              >
                <div className="border border-dashed border-[#0FA87A]/70 rounded-full w-full h-full flex flex-col items-center justify-center p-0.5">
                  <span className="text-[6px] font-black uppercase tracking-widest text-white">ZOHEACA</span>
                  <span className="text-[8.5px] font-black text-[#0FA87A] uppercase leading-none my-0.5">PEER</span>
                  <span className="text-[6px] font-bold tracking-wider text-white uppercase">REVIEWED</span>
                </div>
              </div>
            )}

            {/* ── 1. NEWSPAPER METADATA BAR (Top strip) ── */}
            <div className="flex flex-wrap items-center justify-between border-b border-[#D8CCBA] pb-1 mb-1.5 text-[9px] sm:text-[9.5px] font-sans text-stone-700 uppercase tracking-widest">
              <div className="flex items-center gap-2">
                <span className="font-bold text-stone-900">NEW DELHI • INTERNATIONAL EDITION</span>
                <span className="hidden sm:inline text-stone-400">|</span>
                <span className="hidden sm:inline">THURSDAY, SEPTEMBER 10, 2026</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden md:inline text-emerald-800 font-semibold">☀️ 26°C CLEAR • AQI 45</span>
                <span className="hidden md:inline text-stone-400">|</span>
                <span className="font-bold text-stone-900">VOL. XLVIII NO. 142 • ₹15 / $2.00</span>
              </div>
            </div>

            {/* ── 2. NEWSPAPER MASTHEAD HEADER ROW ── */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-t-2 border-stone-900 py-1.5 my-0.5 text-[11px] font-sans text-stone-800">
              {/* Left: Language & Search */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-[#E5DAC6] rounded px-1.5 py-0.5 text-[10px] font-bold text-stone-900 tracking-wider border border-[#D5C7B0]">
                  <span>EN</span>
                  <span className="mx-1 text-stone-400">|</span>
                  <span className="text-stone-600">IN</span>
                </div>

                {/* Search Bar */}
                <div className="relative flex items-center bg-[#EBE1D0] border border-[#CEBEA4] rounded px-2 py-0.5 w-32 sm:w-48 shadow-2xs hover:border-[#D9381E] focus-within:border-[#D9381E] transition-colors">
                  <Search className="w-2.5 h-2.5 text-stone-500 mr-1.5 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search dispatches..."
                    className="w-full bg-transparent text-[10.5px] text-stone-900 placeholder:text-stone-500 outline-none font-sans"
                  />
                </div>
              </div>

              {/* Center: Masthead Title */}
              <div className="text-center order-first sm:order-none w-full sm:w-auto my-0.5 sm:my-0">
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-black tracking-[-0.035em] text-[#120F0C] font-serif uppercase leading-none hover:tracking-tight transition-all cursor-pointer">
                  NEWS FACTORY
                </h1>
                <div className="text-[8px] font-serif italic text-stone-700 tracking-wider mt-0.5 hidden md:block">
                  THE PREMIER ZOHEACA CLINICAL GAZETTE & HEALTHCARE INTELLIGENCE BROADSHEET
                </div>
              </div>

              {/* Right: Login & Subscribe Button */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedStory(leadStory)}
                  className="font-bold text-stone-900 text-[10px] uppercase tracking-wider hover:text-[#D9381E] transition-colors cursor-pointer"
                >
                  LOGIN
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStory(leadStory)}
                  className="bg-[#1C1814] hover:bg-stone-800 text-[#F5EFE6] font-sans font-bold text-[9px] uppercase tracking-wider px-2.5 py-1 rounded-none transition-colors shadow-2xs active:scale-98 cursor-pointer flex items-center gap-1"
                >
                  <span>SUBSCRIBE • 50% OFF</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>

            {/* ── 3. EDITORIAL CATEGORIES ROW WITH PIPE DIVIDERS ── */}
            <div className="border-b border-[#D8CCBA] py-1 overflow-x-auto no-scrollbar">
              <div className="flex items-center justify-between gap-1.5 min-w-max text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-stone-800 font-sans">
                {CATEGORIES.map((cat, idx) => (
                  <React.Fragment key={cat}>
                    <button
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`transition-all cursor-pointer whitespace-nowrap px-1.5 py-0.5 rounded-xs ${
                        activeCategory === cat
                          ? 'text-black font-black bg-[#E2D4BD] shadow-2xs border-b-2 border-stone-900'
                          : 'text-stone-700 hover:text-[#D9381E]'
                      }`}
                    >
                      {cat}
                    </button>
                    {idx < CATEGORIES.length - 1 && (
                      <span className="text-[#C8BBA5] font-normal">|</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* ── 4. MAIN BROADSHEET 3-COLUMN EDITORIAL LAYOUT ── */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pt-2.5 text-left font-serif">

              {/* ─────────────────────────────────────────────────────────
                  COLUMN 1: LEFT EDITORIAL BRIEFS (3 Cols)
              ───────────────────────────────────────────────────────── */}
              <div className="lg:col-span-3 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DED1BE] lg:pr-3.5 pb-3 lg:pb-0 space-y-2.5">

                {/* Section Tag */}
                <div className="flex items-center justify-between border-b border-stone-900 pb-0.5 text-[9.5px] font-sans font-bold uppercase tracking-wider text-stone-900">
                  <div className="flex items-center gap-1 text-[#D9381E]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D9381E] animate-pulse" />
                    <span>EDITORIAL BRIEFS</span>
                  </div>
                  <span className="text-stone-500 font-normal text-[9px]">PAGE 1A</span>
                </div>

                {/* Brief Stories */}
                {briefs.slice(0, 2).map((b, idx) => (
                  <React.Fragment key={b.id}>
                    <div
                      onClick={() => setSelectedStory(b)}
                      className="group cursor-pointer hover:bg-[#E8DCB8]/40 p-1 -m-1 rounded transition-all"
                    >
                      {b.tag && (
                        <span className="text-[8px] font-sans font-extrabold uppercase tracking-widest text-[#D9381E] block mb-0.5">
                          {b.tag}
                        </span>
                      )}
                      <h3 className="text-[13px] sm:text-[13.5px] font-bold font-serif leading-snug text-stone-900 group-hover:text-[#D9381E] transition-colors mb-0.5 line-clamp-2">
                        {b.title}
                      </h3>
                      <p className="text-[10.5px] text-stone-700 font-serif leading-relaxed line-clamp-2">
                        {b.excerpt}
                      </p>
                      <div className="mt-1 text-[9.5px] font-sans flex items-center justify-between">
                        <span className="text-[#D9381E] font-medium truncate max-w-[130px]">By {b.author}</span>
                        <span className="text-stone-500 text-[8.5px] shrink-0">{b.time}</span>
                      </div>
                    </div>
                    {idx < 1 && <div className="h-px bg-[#DED1BE]" />}
                  </React.Fragment>
                ))}

                {/* Compact Subscribe Box */}
                <div className="relative pt-0.5">
                  <div className="flex items-center gap-1 text-[8px] font-sans text-stone-500 uppercase tracking-wider mb-1">
                    <Scissors className="w-2.5 h-2.5 -rotate-90 text-stone-600" />
                    <span className="border-b border-dashed border-stone-400 flex-1" />
                  </div>

                  <form onSubmit={handleSubscribe} className="bg-[#EBE0CD] p-2 rounded border border-[#D5C7B0] relative shadow-2xs">
                    <div className="flex items-center justify-between mb-0.5">
                      <div className="text-[10.5px] font-serif font-bold text-stone-900 leading-tight">
                        Subscribe Newsletter
                      </div>
                      <div className="w-4.5 h-4.5 rounded-full bg-[#DFD3BE] flex items-center justify-center border border-[#CCBEA6]">
                        <Mail className="w-2.5 h-2.5 text-stone-700" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-b border-[#C8BBA3] pt-0.5 pb-0.5">
                      <input
                        type="email"
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder="Enter email here"
                        className="w-full bg-transparent text-[10px] text-stone-900 placeholder:text-stone-500 outline-none font-sans"
                      />
                      <button
                        type="submit"
                        className="bg-[#D9381E] hover:bg-rose-700 text-white w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0 transition-colors shadow-2xs ml-1 active:scale-95 cursor-pointer"
                        title="Subscribe"
                      >
                        {subscribed ? <Check className="w-2 h-2 text-white" /> : <ArrowRight className="w-2 h-2" />}
                      </button>
                    </div>
                    {subscribed && (
                      <div className="text-[8.5px] text-emerald-800 font-sans font-semibold mt-0.5">
                        ✓ Subscribed!
                      </div>
                    )}
                  </form>
                </div>

              </div>

              {/* ─────────────────────────────────────────────────────────
                  COLUMN 2: MAIN LEAD FEATURE (Center, 6 Cols)
              ───────────────────────────────────────────────────────── */}
              <div className="lg:col-span-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#DED1BE] lg:px-3 pb-3 lg:pb-0 space-y-2">

                {/* Main Hero Story */}
                <div
                  onClick={() => setSelectedStory(leadStory)}
                  className="group cursor-pointer hover:bg-[#E8DCB8]/30 p-1 -m-1 rounded transition-all"
                >

                  {/* Lead Story Image with 16:8 Compact Aspect */}
                  <div className="relative w-full aspect-[16/8] rounded overflow-hidden bg-stone-300 border border-[#D5C7B0] mb-2 shadow-2xs">
                    <img
                      src={leadStory.image}
                      alt={leadStory.title}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700 ease-out"
                    />

                    {/* Story Category Badge */}
                    <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                      <div className="bg-[#D9381E] text-white text-[8px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded shadow-2xs">
                        {leadStory.tag}
                      </div>
                      {leadStory.subtag && (
                        <div className="hidden sm:block bg-black/80 backdrop-blur-xs text-white text-[7.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded">
                          {leadStory.subtag}
                        </div>
                      )}
                    </div>

                    {/* Image Category Controls */}
                    <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 bg-black/70 backdrop-blur-xs p-0.5 rounded">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveCategory(prev => {
                            const idx = CATEGORIES.indexOf(prev);
                            return CATEGORIES[(idx - 1 + CATEGORIES.length) % CATEGORIES.length];
                          });
                        }}
                        className="p-0.5 text-white hover:text-[#0FA87A] transition-colors cursor-pointer"
                        title="Previous Category"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveCategory(prev => {
                            const idx = CATEGORIES.indexOf(prev);
                            return CATEGORIES[(idx + 1) % CATEGORIES.length];
                          });
                        }}
                        className="p-0.5 text-white hover:text-[#0FA87A] transition-colors cursor-pointer"
                        title="Next Category"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Audio Listen Pill Capsule */}
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPlayingAudio(!isPlayingAudio);
                    }}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#E8DDC9] border border-[#CEBEA4] hover:border-[#D9381E] text-[9.5px] font-sans font-semibold text-stone-800 mb-1 cursor-pointer transition-colors shadow-2xs"
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-[#D9381E] text-white flex items-center justify-center shrink-0">
                      {isPlayingAudio ? (
                        <Pause className="w-1.5 h-1.5 fill-white" />
                      ) : (
                        <Play className="w-1.5 h-1.5 fill-white translate-x-0.5" />
                      )}
                    </div>
                    <span>{isPlayingAudio ? 'Listening...' : '🎧 4 Min Listen • Audio Dispatch'}</span>

                    <span className="flex items-center gap-0.5 ml-0.5">
                      <span className={`w-0.5 bg-[#D9381E] transition-all ${isPlayingAudio ? 'h-2 animate-pulse' : 'h-1'}`} />
                      <span className={`w-0.5 bg-[#D9381E] transition-all ${isPlayingAudio ? 'h-2.5 animate-pulse delay-75' : 'h-1.5'}`} />
                      <span className={`w-0.5 bg-[#D9381E] transition-all ${isPlayingAudio ? 'h-1.5 animate-pulse delay-150' : 'h-1'}`} />
                    </span>
                  </div>

                  {/* Lead Headline */}
                  <h2 className="text-sm sm:text-base md:text-[18.5px] font-bold font-serif tracking-tight text-[#14110E] group-hover:text-[#D9381E] transition-colors leading-[1.22] mb-1 line-clamp-2">
                    {leadStory.title}
                  </h2>

                  {/* Excerpt with Classic Editorial Drop Cap */}
                  <p className="text-[11px] sm:text-[11.5px] text-stone-700 font-serif leading-relaxed mb-1.5 line-clamp-2">
                    <span className="float-left text-2.5xl sm:text-3xl font-serif font-black pr-1.5 pt-0.5 leading-none text-[#120F0C]">
                      {leadStory.firstLetter || 'A'}
                    </span>
                    {leadStory.excerpt}
                  </p>

                  <div className="flex items-center justify-between text-[9.5px] font-sans border-b border-[#DED1BE] pb-1.5">
                    <span className="text-[#D9381E] font-medium truncate max-w-[190px]">By {leadStory.author}</span>
                    <span className="text-stone-500 shrink-0">{leadStory.time} • {leadStory.readTime || '4 min read'}</span>
                  </div>
                </div>

                {/* Sub-grid: 2 Secondary Compact Stories */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">

                  {/* Sub Story 1 */}
                  <div
                    onClick={() => setSelectedStory({
                      title: 'White House on defensive as Manchin raises concerns about new spending',
                      author: 'Michael Jordy and Sarah Apsari',
                      time: '41 min ago',
                      image: '/blog-doctors-consult.jpg',
                      excerpt: 'Negotiators seek consensus on comprehensive healthcare packages.'
                    })}
                    className="flex gap-2 items-start group cursor-pointer hover:bg-[#E8DCB8]/40 p-1 -m-1 rounded transition-all"
                  >
                    <img
                      src="/blog-doctors-consult.jpg"
                      alt="Doctors consult"
                      className="w-12 h-12 rounded object-cover shrink-0 border border-[#D5C7B0] group-hover:scale-105 transition-transform"
                    />
                    <div>
                      <h4 className="text-[11px] font-bold font-serif leading-snug text-stone-900 group-hover:text-[#D9381E] transition-colors line-clamp-2">
                        White House on defensive on healthcare funds
                      </h4>
                      <div className="text-[8.5px] text-[#D9381E] mt-0.5 font-sans">
                        <span>By Michael Jordy</span>
                        <span className="text-stone-500 ml-1">41 min ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Sub Story 2 */}
                  <div
                    onClick={() => setSelectedStory({
                      title: 'Pandemic math: Retiring without Social Security',
                      author: 'Michael Jordy and Sarah Apsari',
                      time: '56 min ago',
                      image: '/blog-doctor-xray.jpg',
                      excerpt: 'Retirement policy experts project severe demographic implications across urban districts.'
                    })}
                    className="flex gap-2 items-start group cursor-pointer hover:bg-[#E8DCB8]/40 p-1 -m-1 rounded transition-all"
                  >
                    <img
                      src="/blog-doctor-xray.jpg"
                      alt="Doctor examining Xray"
                      className="w-12 h-12 rounded object-cover shrink-0 border border-[#D5C7B0] group-hover:scale-105 transition-transform"
                    />
                    <div>
                      <h4 className="text-[11px] font-bold font-serif leading-snug text-stone-900 group-hover:text-[#D9381E] transition-colors line-clamp-2">
                        Pandemic math: Healthcare cost surges
                      </h4>
                      <div className="text-[8.5px] text-[#D9381E] mt-0.5 font-sans">
                        <span>By Spencer Birnbaum</span>
                        <span className="text-stone-500 ml-1">56 min ago</span>
                      </div>
                    </div>
                  </div>

                </div>

              </div>

              {/* ─────────────────────────────────────────────────────────
                  COLUMN 3: TRENDING TOPICS & FAST WIRE (Right, 3 Cols)
              ───────────────────────────────────────────────────────── */}
              <div className="lg:col-span-3 flex flex-col justify-between space-y-2">

                {/* Header Tab Bar */}
                <div className="flex items-center justify-between border-b border-[#DED1BE] pb-0.5 text-[9.5px] font-bold uppercase tracking-wider font-sans">
                  <span className="text-[#D9381E] border-b-2 border-[#D9381E] pb-0.5 -mb-1">
                    TRENDING TOPIC
                  </span>
                  <span className="text-stone-500 font-normal text-[9px]">
                    LIVE UPDATE
                  </span>
                </div>

                {/* Ranked List #1 through #4 */}
                <div className="space-y-1.5 pt-0.5">

                  {TRENDING_RANKINGS.map((item) => (
                    <div
                      key={item.num}
                      onClick={() => setSelectedStory({
                        title: item.title,
                        author: 'Special Correspondent',
                        time: 'Just now',
                        excerpt: 'Developing dispatch from the clinical policy wire bureau. Ongoing coverage updated in real-time.'
                      })}
                      className="flex items-start gap-1.5 group cursor-pointer hover:bg-[#E8DCB8]/40 p-1 -m-1 rounded transition-all"
                    >
                      <span className="font-serif italic text-stone-500 group-hover:text-[#D9381E] text-xs shrink-0 transition-colors font-bold">
                        {item.num}
                      </span>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[10.5px] font-bold font-serif leading-tight text-stone-900 group-hover:text-[#D9381E] transition-colors line-clamp-1">
                          {item.title}
                        </h4>
                        <div className="flex items-center gap-1 mt-0.5 text-[8px] font-sans text-stone-500">
                          <span className="flex items-center gap-0.5 text-stone-600">
                            <Flame className="w-2 h-2 text-[#D9381E]" />
                            <span>{item.reads}</span>
                          </span>
                          <span>•</span>
                          <span className="text-[7.5px] uppercase font-bold text-stone-600">{item.badge}</span>
                        </div>
                      </div>
                    </div>
                  ))}

                </div>

                {/* Featured Video Card Compact */}
                <div
                  onClick={() => setSelectedStory({
                    title: 'Hawley claims American manhood is broken. Where are his solutions?',
                    author: 'Michael Jordy and Sarah Apsari',
                    time: '23 min ago',
                    image: '/package-fullbody.jpg',
                    excerpt: 'Investigative multimedia dispatch analyzing congressional discourse and health policy precedents.'
                  })}
                  className="relative rounded overflow-hidden border border-[#D5C7B0] mt-0.5 group cursor-pointer shadow-2xs"
                >
                  <img
                    src="/package-fullbody.jpg"
                    alt="Clinical report video"
                    className="w-full h-16 sm:h-18 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-1 left-1 flex items-center gap-1 bg-black/85 text-white text-[7.5px] font-sans font-bold px-1.5 py-0.5 rounded">
                    <Play className="w-2 h-2 fill-white" />
                    <span>Video Dispatch • 03:45</span>
                  </div>
                </div>

                <div>
                  <h5
                    onClick={() => setSelectedStory({
                      title: 'Hawley claims American manhood is broken. Where are his solutions?',
                      author: 'Michael Jordy and Sarah Apsari',
                      time: '23 min ago',
                      excerpt: 'Full text reporting and parliamentary analysis available in digital archive.'
                    })}
                    className="text-[10px] font-bold font-serif text-stone-900 hover:text-[#D9381E] transition-colors line-clamp-1 cursor-pointer"
                  >
                    Hawley claims American manhood is broken.
                  </h5>
                  <div className="text-[8px] text-[#D9381E] font-sans flex items-center justify-between mt-0.5">
                    <span>By Michael Jordy</span>
                    <span className="text-stone-500">23 min ago</span>
                  </div>
                </div>

              </div>

            </div>

            {/* ── 5. SINGLE-PAGE COMPACT WIRE & FOOTER BAR ── */}
            <div className="mt-3 pt-2 border-t-2 border-[#1C1814] text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-sans">
                {/* Compact Wire Pills */}
                <div className="flex flex-wrap items-center gap-2 max-w-2xl">
                  <span className="font-serif font-black uppercase text-[#D9381E] text-[9px] tracking-wider shrink-0">
                    LATEST WIRE:
                  </span>
                  <div
                    onClick={() => setSelectedStory({
                      title: 'Global healthcare policies updated for modern clinical institutions',
                      author: 'International Health Council',
                      time: '1h ago',
                      excerpt: 'Comprehensive protocols established for hospital networks adopting AI clinical assistants.'
                    })}
                    className="truncate text-stone-800 hover:text-[#D9381E] cursor-pointer max-w-[190px] border-r border-[#D8CCBA] pr-2"
                  >
                    • Global healthcare policies updated
                  </div>
                  <div
                    onClick={() => setSelectedStory({
                      title: 'New surgical breakthrough reduces recovery intervals by 40%',
                      author: 'Clinical Innovation Lab',
                      time: '3h ago',
                      excerpt: 'Peer-reviewed clinical trials confirm minimal invasive techniques improve post-op mobility.'
                    })}
                    className="truncate text-stone-800 hover:text-[#D9381E] cursor-pointer max-w-[210px]"
                  >
                    • New surgical breakthrough reduces recovery by 40%
                  </div>
                </div>

                {/* Colophon & Print */}
                <div className="flex items-center gap-3 text-[8.5px] text-stone-600">
                  <div className="font-mono tracking-tighter text-[9.5px] font-black text-stone-900 hidden sm:inline">
                    ||| | |||| | ||| |||||
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-1 text-stone-700 hover:text-stone-950 transition-colors cursor-pointer"
                  >
                    <Printer className="w-2.5 h-2.5" />
                    <span>Print Broadsheet</span>
                  </button>
                  <span className="hidden md:inline">COPYRIGHT © 2026 ZOHEACA</span>
                </div>
              </div>
            </div>

          </article>

        </div>

      </div>

      {/* ── INTERACTIVE EDITORIAL ARTICLE READER MODAL ── */}
      {selectedStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setSelectedStory(null)}
        >
          <div
            className="relative w-full max-w-2xl bg-[#F2EAE0] text-[#1C1814] rounded-lg border border-[#D5C7B2] shadow-2xl p-5 sm:p-7 font-serif max-h-[90vh] overflow-y-auto"
            style={{
              backgroundImage: 'linear-gradient(178deg, #F5EEE4 0%, #F2EAE0 45%, #EBE1D2 100%)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#D8CCBA] pb-2.5 text-xs font-sans text-stone-700">
              <span className="font-bold uppercase tracking-wider text-[#D9381E]">
                ZOHEACA CLINICAL GAZETTE • FULL STORY
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => handleShare(selectedStory, e)}
                  className="p-1.5 rounded hover:bg-[#E0D3BC] text-stone-700 transition-colors flex items-center gap-1 text-xs font-sans cursor-pointer"
                  title="Share Story Link"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Share'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStory(null)}
                  className="p-1.5 rounded-full hover:bg-[#E0D3BC] text-stone-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Story Image if available */}
            {selectedStory.image && (
              <div className="w-full aspect-[16/9] rounded overflow-hidden mt-3.5 border border-[#D5C7B0]">
                <img src={selectedStory.image} alt={selectedStory.title} className="w-full h-full object-cover" />
              </div>
            )}

            {/* Story Title */}
            <h2 className="text-xl sm:text-2xl font-bold font-serif text-[#14110E] mt-3.5 leading-snug">
              {selectedStory.title}
            </h2>

            {/* Byline & Timestamp */}
            <div className="flex items-center gap-3 text-xs font-sans text-stone-600 mt-1.5 pb-2.5 border-b border-[#DED1BE]">
              <span className="text-[#D9381E] font-medium">By {selectedStory.author || 'Zoheaca Editorial Bureau'}</span>
              <span>•</span>
              <span>{selectedStory.time || 'Today'}</span>
            </div>

            {/* Story Paragraphs */}
            <div className="text-stone-800 font-serif leading-relaxed mt-3.5 space-y-3 text-sm sm:text-[15px]">
              <p className="first-letter:text-3.5xl first-letter:font-black first-letter:float-left first-letter:pr-2 first-letter:pt-0.5 text-stone-900">
                {selectedStory.excerpt}
              </p>
              <p>
                Clinical investigations across premier research institutions confirm that peer-reviewed clinical data and continuous physiological telemetry fundamentally enhance diagnostic precision while reducing waiting intervals for critical interventions.
              </p>
              <p>
                Specialists emphasize the indispensable role of sovereign digital medical lockers, enabling patients to maintain complete control over their verified consultations, encrypted prescriptions, and lab telemetry.
              </p>
            </div>

            {/* Close Button at bottom */}
            <div className="mt-5 pt-3.5 border-t border-[#D8CCBA] flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="text-xs font-sans text-stone-700 hover:text-stone-950 flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Story</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedStory(null)}
                className="px-3.5 py-1.5 bg-[#1C1814] hover:bg-stone-800 text-[#F5EFE6] font-sans font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
              >
                Close Story
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
