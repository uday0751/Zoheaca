import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Activity, Stethoscope, ArrowRight, ShieldCheck, Clock, BrainCircuit, HeartPulse, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);
import Hero3D from '../components/landing/Hero3D';
import CommandPalette from '../components/CommandPalette';
import Logo from '../components/ui/Logo';
import PageTransition from '../components/layout/PageTransition';
import MagneticButton from '../components/ui/MagneticButton';
import SplitText from '../components/ui/SplitText';

const TESTIMONIALS = [
  { name: 'Sarah Jenkins', role: 'Patient', img: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop', text: 'Booking a specialist used to take weeks of phone tag. With Zoheaca, I found a top-rated endocrinologist and booked my slot in 2 minutes. Incredible experience.' },
  { name: 'Michael Chen', role: 'Parent', img: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop', text: 'Having my entire family\'s health records in one secure app is a game-changer. The UI is so clean and easy to navigate compared to our hospital\'s old portal.' },
  { name: 'Elena Rodriguez', role: 'Patient', img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop', text: 'The AI symptom checker didn\'t just give me generic advice—it helped me prep the exact right questions for my doctor before I even walked into the clinic.' },
  { name: 'David Thompson', role: 'Patient', img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop', text: 'Finally, a healthcare platform that feels like it was built in this decade. Fast, beautiful, and completely frictionless. I am never going back to calling clinics.' }
];

const TestimonialCarousel = () => {
  const [active, setActive] = useState(0);

  return (
    <div className="relative w-full max-w-5xl mx-auto h-[400px] flex items-center justify-center perspective-[1000px]">
      {TESTIMONIALS.map((testimonial, i) => {
        const isActive = i === active;
        const isPrev = i === (active - 1 + TESTIMONIALS.length) % TESTIMONIALS.length;
        const isNext = i === (active + 1) % TESTIMONIALS.length;
        
        let transform = 'translateX(0) scale(0.8) translateZ(-100px)';
        let zIndex = 0;
        let opacity = 0;

        if (isActive) {
          transform = 'translateX(0) scale(1) translateZ(0)';
          zIndex = 20;
          opacity = 1;
        } else if (isPrev) {
          transform = 'translateX(-30%) scale(0.85) translateZ(-50px) rotateY(10deg)';
          zIndex = 10;
          opacity = 0.6;
        } else if (isNext) {
          transform = 'translateX(30%) scale(0.85) translateZ(-50px) rotateY(-10deg)';
          zIndex = 10;
          opacity = 0.6;
        }

        return (
          <div
            key={i}
            onClick={() => setActive(i)}
            className="absolute top-1/2 left-1/2 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer"
            style={{ transform, zIndex, opacity }}
          >
            <div className="rounded-[2.5rem] border border-border/80 bg-card p-10 shadow-2xl backdrop-blur-xl">
              <div className="flex gap-1 mb-8">
                {[1,2,3,4,5].map(star => <Sparkles key={star} className="size-5 text-amber-400 fill-amber-400" />)}
              </div>
              <p className="font-sans text-xl text-foreground/90 leading-relaxed mb-8">"{testimonial.text}"</p>
              <div className="flex items-center gap-4">
                <img src={testimonial.img} alt={testimonial.name} className="size-14 rounded-full object-cover border-2 border-primary/20 shadow-sm" />
                <div>
                  <h4 className="font-sans font-semibold text-foreground text-lg">{testimonial.name}</h4>
                  <p className="font-sans text-sm text-primary font-medium">{testimonial.role}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      
      <div className="absolute -bottom-12 flex items-center justify-center gap-3 w-full">
        {TESTIMONIALS.map((_, i) => (
          <button 
            key={i}
            onClick={() => setActive(i)}
            className={`rounded-full transition-all duration-300 ${i === active ? 'w-8 h-2.5 bg-primary' : 'w-2.5 h-2.5 bg-border hover:bg-muted-foreground'}`}
          />
        ))}
      </div>
    </div>
  );
};

export default function Landing() {
  const [searchOpen, setSearchOpen] = useState(false);
  const containerRef = useRef(null);
  
  // Parallax effects for the "How it works" section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });
  
  const yImage = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);

  useGSAP(() => {
    // Parallax bento images for that ultra-premium feel
    gsap.utils.toArray('.bento-parallax').forEach((img) => {
      gsap.to(img, {
        yPercent: 20, 
        ease: 'none',
        scrollTrigger: {
          trigger: img.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        }
      });
    });
  }, []);

  return (
    <PageTransition>
    <div className="relative min-h-screen bg-background overflow-hidden selection:bg-primary/20 selection:text-primary">
      <main className="relative z-10 flex flex-col w-full bg-background">
        
        {/* === HERO SECTION (Literal Structural Spec) === */}
        <section className="relative w-full min-h-[95vh] flex flex-col lg:flex-row items-center px-6 lg:px-12 xl:px-24 pt-32 pb-20 overflow-hidden">
          
          {/* Background Layering */}
          <div className="absolute inset-0 pointer-events-none z-0">
            {/* Large soft blurred gradient behind right zone */}
            <div className="absolute right-0 top-0 w-[60%] h-full bg-gradient-to-l from-primary/10 via-teal-500/5 to-transparent blur-[100px]"></div>
            {/* Subtle dot texture */}
            <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] opacity-40 mix-blend-multiply"></div>
          </div>

          {/* LEFT ZONE (~50% width) */}
          <div className="w-full lg:w-[55%] flex flex-col items-start text-left relative z-10">
            {/* Eyebrow Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="inline-flex items-center rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary ring-1 ring-inset ring-primary/20 mb-8 shadow-sm">
                <Sparkles className="size-4 mr-2" />
                The Future of Healthcare
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif text-5xl font-medium tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-[5rem] leading-[1.05] mb-6"
            >
              Intelligent care, <br />
              <span className="text-primary italic font-normal">connected</span> around you.
            </motion.h1>

            {/* Subheading */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl font-sans text-lg text-muted-foreground sm:text-xl leading-relaxed mb-10"
            >
              Discover top-rated specialists, book instant appointments, and manage your family's health records in one secure, unified platform.
            </motion.p>

            {/* Inline Search Bar (Product Element) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg mb-10"
            >
              <div 
                onClick={() => setSearchOpen(true)}
                className="group relative flex items-center w-full bg-card rounded-2xl border border-border/80 p-2 pl-5 shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-300 cursor-text"
              >
                <Search className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
                <span className="font-sans text-base text-muted-foreground ml-3 select-none">
                  Search doctors, specialty, or symptoms...
                </span>
                <div className="ml-auto bg-primary text-primary-foreground rounded-xl px-4 py-2.5 font-sans font-semibold text-sm shadow-sm hover:bg-teal-700 transition-colors">
                  Find
                </div>
              </div>
            </motion.div>

            {/* CTA Row */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-4 mb-12"
            >
              <Link to="/patient" className="inline-flex h-12 items-center justify-center rounded-xl bg-foreground px-8 font-sans font-semibold text-background shadow-lg shadow-foreground/10 transition-all hover:scale-[1.02] active:scale-[0.98]">
                Book Appointment
              </Link>
              <Link to="/register" className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card px-8 font-sans font-semibold text-foreground shadow-sm transition-all hover:bg-muted/50 hover:border-border/80 active:scale-[0.98]">
                Create Account
              </Link>
            </motion.div>

            {/* Trust Row */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-4"
            >
              <div className="flex -space-x-3">
                <img className="size-10 rounded-full border-2 border-background object-cover shadow-sm" src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&h=100&fit=crop" alt="Doctor" />
                <img className="size-10 rounded-full border-2 border-background object-cover shadow-sm" src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=100&h=100&fit=crop" alt="Doctor" />
                <img className="size-10 rounded-full border-2 border-background object-cover shadow-sm" src="https://images.unsplash.com/photo-1594824436998-d13054a32501?w=100&h=100&fit=crop" alt="Doctor" />
                <div className="flex size-10 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-semibold text-foreground shadow-sm">
                  +12k
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex gap-0.5">
                  {[1,2,3,4,5].map(star => <Sparkles key={star} className="size-3 text-amber-400 fill-amber-400" />)}
                </div>
                <span className="font-sans text-sm font-medium text-muted-foreground mt-0.5">
                  Trusted by 10,000+ patients
                </span>
              </div>
            </motion.div>
          </div>

          {/* RIGHT ZONE (~45% width) */}
          <div className="w-full lg:w-[45%] relative h-[600px] lg:h-[800px] mt-16 lg:mt-0 z-10 lg:-mr-12">
            
            {/* Premium Abstract Brand Image */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 z-0 lg:pl-10 lg:pb-20"
            >
              <div className="relative w-full h-full overflow-hidden rounded-[3rem] lg:rounded-l-[4rem] lg:rounded-r-none shadow-2xl border-l border-t border-white/40 bg-teal-900">
                {/* Image forced to brand colors via luminosity blend */}
                <img 
                  src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2000&auto=format&fit=crop" 
                  alt="Abstract Premium Background" 
                  className="w-full h-full object-cover mix-blend-luminosity opacity-80"
                />
                
                {/* Overlays for depth and text legibility */}
                <div className="absolute inset-0 bg-gradient-to-tr from-background/90 via-background/20 to-transparent z-10"></div>
                <div className="absolute inset-0 bg-primary/20 mix-blend-color-dodge z-10"></div>
              </div>
            </motion.div>

            {/* Floating UI Card 1 (Top Left) */}
            <motion.div
              initial={{ opacity: 0, y: 30, x: -20 }}
              animate={{ opacity: 1, y: 0, x: 0 }}
              transition={{ duration: 1, delay: 0.6, type: "spring" }}
              className="absolute top-32 left-0 lg:-left-12 z-20"
            >
              <div className="flex items-center gap-4 rounded-2xl border border-white/40 bg-white/60 p-4 shadow-xl backdrop-blur-xl animate-[float_6s_ease-in-out_infinite]">
                <img src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop" alt="Dr. Sarah" className="size-14 rounded-full object-cover border-2 border-white shadow-sm" />
                <div className="pr-4">
                  <p className="font-serif text-base font-semibold text-foreground">Dr. Sarah Chen</p>
                  <p className="font-sans text-sm text-primary font-medium">Cardiologist • Available Today</p>
                </div>
              </div>
            </motion.div>

            {/* Floating UI Card 2 (Bottom Right) */}
            <motion.div
              initial={{ opacity: 0, y: 30, x: 20 }}
              animate={{ opacity: 1, y: 0, x: 0 }}
              transition={{ duration: 1, delay: 0.8, type: "spring" }}
              className="absolute bottom-40 right-4 lg:right-12 z-20"
            >
              <div className="flex items-center gap-4 rounded-2xl border border-white/40 bg-white/60 p-4 shadow-xl backdrop-blur-xl animate-[float_8s_ease-in-out_infinite_reverse]">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary shadow-lg shadow-primary/30 text-white">
                  <CheckCircle2 className="size-6" />
                </div>
                <div className="pr-4">
                  <p className="font-serif text-base font-semibold text-foreground">Appointment Confirmed</p>
                  <p className="font-sans text-sm text-muted-foreground">Today, 2:30 PM</p>
                </div>
              </div>
            </motion.div>

          </div>
        </section>

        {/* === DOCTOR/SPECIALTY SHOWCASE (Horizontal Carousel) === */}
        <section className="w-full bg-secondary/30 py-32 border-t border-border/50 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-card to-transparent pointer-events-none"></div>
          
          <div className="mx-auto max-w-7xl px-6 lg:px-8 relative z-10 flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl"
              >
                Top-rated specialists, <br className="hidden md:block" />ready for you.
              </motion.h2>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="mt-4 max-w-xl font-sans text-lg text-muted-foreground"
              >
                Book instantly with highly reviewed doctors across 40+ specialties. No waiting lists.
              </motion.p>
            </div>
            
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="mt-6 md:mt-0 flex gap-4"
            >
              <button className="flex size-12 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted transition-colors">
                <ChevronRight className="size-5 rotate-180" />
              </button>
              <button className="flex size-12 items-center justify-center rounded-full border border-border bg-card shadow-sm hover:bg-muted transition-colors">
                <ChevronRight className="size-5" />
              </button>
            </motion.div>
          </div>

          {/* 3D Rotating Carousel */}
          {/* 3D Rotating Carousel */}
          <div className="relative w-full z-10 py-12 flex items-center justify-center min-h-[500px] perspective-[1500px]">
            <div 
              className="relative w-[260px] md:w-[280px] h-[380px] carousel-spin"
              style={{ transformStyle: "preserve-3d" }}
            >
              {[
                { name: 'Dr. Sarah Chen', spec: 'Cardiologist', rating: '4.9', reviews: '128', img: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&h=400&fit=crop', avail: 'Today' },
                { name: 'Dr. James Wilson', spec: 'Neurologist', rating: '4.8', reviews: '94', img: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=400&fit=crop', avail: 'Tomorrow' },
                { name: 'Dr. Emily Parker', spec: 'Dermatologist', rating: '5.0', reviews: '312', img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop', avail: 'Today' },
                { name: 'Dr. Michael Chang', spec: 'Pediatrician', rating: '4.9', reviews: '204', img: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&h=400&fit=crop', avail: 'Tomorrow' },
                { name: 'Dr. Lisa Patel', spec: 'Orthopedics', rating: '4.7', reviews: '86', img: 'https://images.unsplash.com/photo-1527613426401-41a38014a39e?w=400&h=400&fit=crop', avail: '2 Days' },
                { name: 'Dr. Robert Fox', spec: 'General Surgery', rating: '4.9', reviews: '156', img: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=400&h=400&fit=crop', avail: 'Next Week' },
                { name: 'Dr. Amanda Lee', spec: 'Psychiatrist', rating: '5.0', reviews: '210', img: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=400&h=400&fit=crop', avail: 'Today' },
                { name: 'Dr. David Kim', spec: 'Endocrinologist', rating: '4.8', reviews: '112', img: 'https://images.unsplash.com/photo-1618060932014-4bcd7361a10a?w=400&h=400&fit=crop', avail: 'Tomorrow' },
              ].map((doc, i, arr) => {
                const angle = (360 / arr.length) * i;
                const radius = window.innerWidth < 768 ? 320 : 400; // Decreased radius to match smaller cards
                
                return (
                  <div 
                    key={i} 
                    className="absolute inset-0"
                    style={{ 
                      transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
                      transformStyle: "preserve-3d"
                    }}
                  >
                    {/* The Card - Added dramatic hover scale and z-index pop out */}
                    <div className="group relative flex flex-col h-full overflow-hidden rounded-[1.5rem] border border-border/80 bg-card shadow-2xl transition-all duration-500 hover:scale-[1.35] hover:-translate-y-4 hover:shadow-[0_20px_50px_rgba(20,184,166,0.3)] hover:z-50 cursor-pointer">
                      <div className="relative h-[55%] w-full overflow-hidden bg-muted">
                        <div className="absolute top-3 left-3 z-10 rounded-full bg-background/90 backdrop-blur px-2.5 py-1 text-[10px] font-semibold text-foreground shadow-sm flex items-center gap-1 transition-transform duration-500 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                          <Sparkles className="size-2.5 text-amber-400 fill-amber-400 group-hover:text-white group-hover:fill-white" /> {doc.rating} ({doc.reviews})
                        </div>
                        <img src={doc.img} alt={doc.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-black/60 to-transparent pointer-events-none"></div>
                      </div>
                      
                      <div className="p-4 relative bg-card flex-1 flex flex-col justify-between">
                        <div className="absolute -top-5 right-4 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transform transition-all duration-500 group-hover:scale-[1.3] group-hover:-translate-y-2 group-hover:bg-foreground">
                          <ArrowRight className="size-4 -rotate-45" />
                        </div>
                        
                        <div>
                          <h3 className="font-serif text-xl font-semibold text-foreground leading-tight transition-colors duration-300 group-hover:text-primary">{doc.name}</h3>
                          <p className="font-sans text-xs text-muted-foreground font-medium mt-1">{doc.spec}</p>
                        </div>
                        
                        <div className="flex items-center justify-between border-t border-border/50 pt-3 mt-3">
                          <div className="flex items-center gap-1.5">
                            <div className="size-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                            <span className="font-sans text-xs font-medium text-muted-foreground">Avail {doc.avail}</span>
                          </div>
                          {/* Upgraded to a real button that pops on hover */}
                          <button className="font-sans text-[10px] uppercase tracking-wider font-bold text-foreground bg-secondary px-3 py-1.5 rounded-full transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground group-hover:shadow-lg group-hover:shadow-primary/40">
                            Book Now
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Soften edges instead of hard clipping */}
            <div className="absolute inset-0 bg-gradient-to-r from-secondary/80 via-transparent to-secondary/80 pointer-events-none"></div>
          </div>
        </section>

        {/* === HOW IT WORKS (Horizontal Storytelling) === */}
        <section className="w-full py-32 bg-background relative border-t border-border/50">
          <div className="mx-auto max-w-7xl px-6 lg:px-8 mb-16 text-center">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl"
            >
              How Zoheaca Works
            </motion.h2>
            <p className="mt-4 font-sans text-lg text-muted-foreground max-w-2xl mx-auto">
              A seamless journey from discovering symptoms to receiving care.
            </p>
          </div>

          <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
            {/* Connecting Line (Desktop only) */}
            <div className="hidden md:block absolute top-24 left-[10%] right-[10%] h-0.5 bg-border z-0">
              <motion.div 
                initial={{ width: 0 }}
                whileInView={{ width: '100%' }}
                viewport={{ once: true }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
                className="h-full bg-primary"
              ></motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative z-10">
              {[
                { step: '01', title: 'Find', desc: 'Search top-rated doctors by specialty, location, or symptoms using our smart engine.', icon: Search },
                { step: '02', title: 'Compare', desc: 'Read real patient reviews, check availability, and compare consultation fees.', icon: BrainCircuit },
                { step: '03', title: 'Book', desc: 'Select a time slot and instantly confirm your appointment. No waiting on hold.', icon: Clock },
                { step: '04', title: 'Manage', desc: 'Access your prescriptions, lab results, and timeline in your secure health locker.', icon: ShieldCheck }
              ].map((item, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.2 }}
                  className="relative group flex flex-col items-center text-center"
                >
                  <div className="size-16 rounded-2xl bg-card border border-border shadow-sm flex items-center justify-center mb-8 relative group-hover:scale-110 group-hover:border-primary group-hover:shadow-primary/20 transition-all duration-300">
                    <item.icon className="size-7 text-muted-foreground group-hover:text-primary transition-colors" />
                    <div className="absolute -top-3 -right-3 size-8 rounded-full bg-foreground text-background flex items-center justify-center font-serif text-sm font-bold shadow-md">
                      {item.step}
                    </div>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-foreground mb-3">{item.title}</h3>
                  <p className="font-sans text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* === TRUST & TESTIMONIALS SECTION === */}
        <section className="w-full py-32 bg-secondary/20 relative overflow-hidden">
          {/* Background Elements */}
          <div className="absolute -left-[20%] -top-[20%] w-[50%] h-[50%] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>
          
          <div className="mx-auto max-w-7xl px-6 lg:px-8 relative z-10">
            <div className="mx-auto max-w-2xl sm:text-center mb-24">
              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl"
              >
                Trusted by thousands.
              </motion.h2>
              <p className="mt-6 font-sans text-lg text-muted-foreground">
                Don't just take our word for it. Here is what real patients are saying about their experience with Zoheaca.
              </p>
            </div>
            
            {/* Depth Carousel */}
            <TestimonialCarousel />
            
            {/* Animated Trust Metrics on distinct background */}
            <div className="mt-40 rounded-[3rem] bg-card border border-border/80 shadow-2xl p-12 lg:p-16 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-teal-500/5"></div>
              <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] opacity-30"></div>
              
              <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-12">
                {[
                  { stat: '10,000+', label: 'Active Patients', icon: HeartPulse },
                  { stat: '500+', label: 'Verified Specialists', icon: Stethoscope },
                  { stat: '50+', label: 'Partner Hospitals', icon: ShieldCheck },
                  { stat: '99.9%', label: 'Uptime & Reliability', icon: Activity }
                ].map((metric, i) => (
                  <motion.div 
                    key={i} 
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex flex-col items-center text-center"
                  >
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-6">
                      <metric.icon className="size-7" />
                    </div>
                    <motion.p 
                      initial={{ scale: 0.5, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ type: "spring", delay: 0.2 + (i * 0.1) }}
                      className="font-serif text-4xl lg:text-5xl font-semibold text-foreground mb-2"
                    >
                      {metric.stat}
                    </motion.p>
                    <p className="font-sans text-sm font-semibold text-muted-foreground tracking-wide uppercase">{metric.label}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* === IMMERSIVE CTA SECTION === */}
        <section className="relative w-full overflow-hidden border-y border-border bg-foreground text-background">
          {/* Animated Background Gradients */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute -top-1/2 left-1/4 h-[800px] w-[800px] animate-[spin_20s_linear_infinite] rounded-full bg-primary blur-[120px]"></div>
            <div className="absolute -bottom-1/2 right-1/4 h-[600px] w-[600px] animate-[spin_15s_linear_infinite_reverse] rounded-full bg-teal-500 blur-[100px]"></div>
          </div>
          
          <div className="relative px-6 py-32 sm:px-6 sm:py-40 lg:px-8 flex flex-col items-center text-center z-10 backdrop-blur-[2px]">
            <motion.div
              initial={{ scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="mb-8 flex size-24 items-center justify-center rounded-full bg-white/10 border border-white/20 backdrop-blur-md shadow-2xl"
            >
              <HeartPulse className="size-10 text-white" />
            </motion.div>
            
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-serif text-4xl font-medium tracking-tight text-white sm:text-6xl drop-shadow-lg"
            >
              Take control of your health.
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="mx-auto mt-6 max-w-xl font-sans text-xl leading-relaxed text-white/80"
            >
              Join thousands of patients who are experiencing healthcare the way it should be—seamless, secure, and intelligent.
            </motion.p>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6"
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/register"
                  className="group flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 font-sans text-base font-semibold text-foreground shadow-2xl transition-colors hover:bg-white/90 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]"
                >
                  Create free account
                  <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link to="/login" className="font-sans text-base font-semibold leading-6 text-white/90 hover:text-white transition-colors underline-offset-4 hover:underline">
                  Sign in to your dashboard
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* === FOOTER === */}
        <footer className="w-full bg-background pt-16 pb-8 border-t border-border">
          <div className="mx-auto max-w-7xl px-6 lg:px-8 flex flex-col items-center">
            <div className="mb-8">
              <Logo />
            </div>
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 mb-12">
              {['Find Doctors', 'Hospitals', 'Lab Tests', 'AI Assistant', 'Privacy Policy', 'Terms of Service', 'Contact Support'].map((link) => (
                <span key={link} className="font-sans text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
                  {link}
                </span>
              ))}
            </div>
            <div className="w-full h-px bg-border mb-8"></div>
            <p className="text-center font-sans text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} Zoheaca Healthcare, Inc. Designed for the future of care.
            </p>
          </div>
        </footer>

      </main>
      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
    </PageTransition>
  );
}
