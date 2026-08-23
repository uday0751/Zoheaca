import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Activity, Stethoscope, ArrowRight, ShieldCheck, Clock, BrainCircuit, HeartPulse, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Hero3D from '../components/landing/Hero3D';
import CommandPalette from '../components/CommandPalette';
import Logo from '../components/ui/Logo';

export default function Landing() {
  const [searchOpen, setSearchOpen] = useState(false);
  const containerRef = useRef(null);
  
  // Parallax effects for the "How it works" section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });
  
  const yImage = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);

  return (
    <div className="relative min-h-screen bg-background overflow-hidden selection:bg-primary/20 selection:text-primary">
      {/* 3D Background */}
      <Hero3D />

      <main className="relative z-10 flex flex-col items-center justify-center">
        
        {/* === HERO SECTION === */}
        <section className="flex min-h-screen w-full flex-col items-center justify-center px-6 pt-24 pb-12 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="mb-8 flex items-center gap-2 rounded-full border border-primary/20 bg-background/50 px-5 py-2 text-xs font-semibold uppercase tracking-widest text-primary shadow-[0_0_20px_rgba(43,89,209,0.15)] backdrop-blur-md"
          >
            <Sparkles className="size-4" />
            The Future of Connected Healthcare
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-4xl font-serif text-5xl font-medium tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-8xl drop-shadow-sm"
          >
            Healthcare, <br className="hidden sm:block" />
            <span className="italic text-primary relative">
              connected
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 9" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 7C48.5 2 110.5 1.5 198 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-primary/30" />
              </svg>
            </span> around you.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 max-w-2xl font-sans text-lg text-muted-foreground sm:text-xl leading-relaxed"
          >
            Discover doctors, hospitals, and diagnostic services. Manage appointments and keep your health records connected in one intelligent platform.
          </motion.p>

          {/* Product-grade Search Interface */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ scale: 1.02, boxShadow: "0 25px 50px -12px rgba(43,89,209,0.15)" }}
            whileTap={{ scale: 0.99 }}
            className="mt-12 w-full max-w-3xl cursor-text rounded-3xl bg-card/60 p-2 shadow-2xl ring-1 ring-border/50 backdrop-blur-2xl sm:p-3 transition-colors hover:bg-card/80 hover:ring-primary/40"
            onClick={() => setSearchOpen(true)}
          >
            <div className="pointer-events-none flex flex-col items-center gap-2 sm:flex-row">
              <div className="flex flex-1 items-center gap-3 px-5 py-3 sm:py-0">
                <Search className="size-5 text-muted-foreground" />
                <span className="font-sans text-base text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                  Search doctors, hospitals, labs or tests...
                </span>
              </div>
              
              <div className="hidden h-10 w-px bg-border/80 sm:block"></div>
              
              <div className="flex w-full items-center gap-3 px-5 py-3 sm:w-auto sm:py-0">
                <MapPin className="size-5 text-muted-foreground" />
                <span className="font-sans text-sm font-medium text-foreground">Near me</span>
              </div>
              
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="pointer-events-auto w-full rounded-2xl bg-primary px-8 py-4 font-sans text-sm font-semibold text-primary-foreground transition-colors duration-300 hover:bg-primary/90 hover:shadow-[0_0_20px_rgba(43,89,209,0.3)] sm:w-auto sm:py-4"
              >
                Find Care
              </motion.button>
            </div>
          </motion.div>

          {/* Quick Actions / Bento Grid */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-24 grid grid-cols-2 gap-4 sm:grid-cols-4 w-full max-w-5xl"
          >
            {[
              { icon: Stethoscope, label: 'Doctors', color: 'text-brand-lake', bg: 'bg-brand-lake/10', border: 'border-brand-lake/20', hover: 'hover:border-brand-lake/50' },
              { icon: Activity, label: 'Lab Tests', color: 'text-brand-mint', bg: 'bg-brand-mint/20', border: 'border-brand-mint/30', hover: 'hover:border-brand-mint/60' },
              { icon: MapPin, label: 'Hospitals', color: 'text-brand-sky', bg: 'bg-brand-sky/20', border: 'border-brand-sky/30', hover: 'hover:border-brand-sky/60' },
              { icon: ArrowRight, label: 'Explore All', color: 'text-foreground', bg: 'bg-muted', border: 'border-border', hover: 'hover:border-foreground/30' },
            ].map((item, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -8, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full"
              >
                <Link
                  to="/patient"
                  className={`group relative overflow-hidden flex cursor-pointer flex-col items-center gap-4 rounded-3xl border ${item.border} bg-card/40 p-8 backdrop-blur-md transition-colors duration-500 hover:bg-card/80 hover:shadow-xl ${item.hover}`}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                  <motion.div 
                    whileHover={{ scale: 1.1, rotate: 3 }}
                    className={`relative flex size-14 items-center justify-center rounded-2xl ${item.bg} transition-colors duration-500`}
                  >
                    <item.icon className={`size-7 ${item.color}`} />
                  </motion.div>
                  <span className="relative font-sans text-sm font-semibold text-foreground tracking-wide">{item.label}</span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* === BENTO FEATURES SECTION === */}
        <section className="relative w-full bg-card/30 py-32 backdrop-blur-3xl border-t border-white/10">
          {/* Decorative background glows */}
          <div className="absolute left-0 top-0 size-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-lake/5 blur-[120px] pointer-events-none"></div>
          <div className="absolute right-0 bottom-0 size-[600px] translate-x-1/3 translate-y-1/3 rounded-full bg-brand-mint/5 blur-[150px] pointer-events-none"></div>
          
          <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-2xl sm:text-center mb-20">
              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl"
              >
                A connected ecosystem.
              </motion.h2>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ delay: 0.1 }}
                className="mt-6 font-sans text-lg leading-8 text-muted-foreground"
              >
                We've redesigned the healthcare experience from the ground up to be seamless, intelligent, and entirely focused on you.
              </motion.p>
            </div>

            {/* Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[320px]">
              {/* Feature 1 (Spans 2 cols) */}
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                whileHover={{ y: -8, scale: 1.01 }}
                className="md:col-span-2 group relative overflow-hidden rounded-[2.5rem] border border-border/50 bg-gradient-to-br from-card/80 to-background p-10 shadow-lg hover:shadow-2xl transition-shadow"
              >
                <div className="absolute right-0 top-0 h-full w-1/2 bg-[url('https://images.unsplash.com/photo-1576091160550-2173ff9e9e9c?q=80&w=1000')] bg-cover bg-center opacity-10 transition-opacity duration-700 group-hover:opacity-20 mask-image-gradient-l"></div>
                <div className="relative z-10 flex h-full flex-col justify-between max-w-[60%]">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-brand-lake/10 border border-brand-lake/20">
                    <ShieldCheck className="size-7 text-brand-lake" />
                  </div>
                  <div>
                    <h3 className="font-serif text-3xl font-medium text-foreground mb-3">Unified Health Records</h3>
                    <p className="font-sans text-base text-muted-foreground">Your prescriptions, lab reports, and appointment history are automatically synced to an interactive timeline accessible anywhere.</p>
                  </div>
                </div>
              </motion.div>

              {/* Feature 2 (Spans 1 col) */}
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.1 }}
                whileHover={{ y: -8, scale: 1.02 }}
                className="group relative overflow-hidden rounded-[2.5rem] border border-border/50 bg-gradient-to-br from-brand-sky/10 to-background p-10 shadow-lg hover:shadow-2xl transition-shadow"
              >
                <div className="absolute inset-0 bg-brand-sky/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-white shadow-sm border border-border">
                    <BrainCircuit className="size-7 text-brand-sky" />
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl font-medium text-foreground mb-3">AI Assistant</h3>
                    <p className="font-sans text-sm text-muted-foreground">Check symptoms and get insights instantly with our secure, built-in AI intelligence orb.</p>
                  </div>
                </div>
              </motion.div>

              {/* Feature 3 (Spans 3 cols) */}
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.2 }}
                whileHover={{ y: -8, scale: 1.01 }}
                className="md:col-span-3 group relative overflow-hidden rounded-[2.5rem] border border-border/50 bg-card p-10 shadow-lg hover:shadow-2xl transition-shadow flex flex-col md:flex-row items-center justify-between gap-10"
              >
                <div className="absolute inset-0 bg-grid-slate-200/[0.04] bg-[bottom_1px_center]"></div>
                <div className="relative z-10 max-w-xl">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-brand-mint/20 border border-brand-mint/30 mb-8">
                    <Clock className="size-7 text-brand-mint" />
                  </div>
                  <h3 className="font-serif text-3xl font-medium text-foreground mb-4">Zero-Wait Booking Experience</h3>
                  <p className="font-sans text-lg text-muted-foreground">See real-time availability for top-rated specialists and book confirmed appointments in under 30 seconds. No phone calls required.</p>
                </div>
                
                {/* Abstract UI representation */}
                <div className="relative z-10 w-full md:w-[400px] h-[200px] rounded-2xl border border-border bg-background/50 backdrop-blur-sm p-4 flex flex-col gap-3 shadow-2xl overflow-hidden group-hover:border-brand-mint/30 transition-colors duration-500">
                  {[1, 2, 3].map((_, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ x: 50, opacity: 0 }}
                      whileInView={{ x: 0, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.4 + (idx * 0.1) }}
                      className="w-full h-12 rounded-xl bg-card border border-border flex items-center px-4 gap-4"
                    >
                      <div className="size-6 rounded-full bg-muted animate-pulse"></div>
                      <div className="h-2 w-1/3 rounded-full bg-muted"></div>
                      <div className="ml-auto h-6 w-16 rounded-md bg-brand-mint/20 border border-brand-mint/30"></div>
                    </motion.div>
                  ))}
                  <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-background to-transparent"></div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* === DYNAMIC SCROLL 'HOW IT WORKS' SECTION === */}
        <section ref={containerRef} className="w-full py-32 bg-background relative border-t border-border">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-x-16 gap-y-16 lg:grid-cols-2 lg:items-start">
              
              <div className="lg:sticky lg:top-32">
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                >
                  <h2 className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
                    Intelligent care, <br />simplified.
                  </h2>
                  <p className="mt-6 font-sans text-lg text-muted-foreground">
                    No more waiting on hold or dealing with fragmented paper records. Zoheaca connects the dots between you and your healthcare providers seamlessly.
                  </p>

                  <div className="mt-12 space-y-12">
                    {[
                      { title: 'Search & Compare', desc: 'Find specialists by insurance, location, or rating with our AI-powered semantic search engine.' },
                      { title: 'Book Instantly', desc: 'Select a time slot and confirm your appointment with a single tap. No paperwork needed.' },
                      { title: 'Track & Manage', desc: 'Access your post-visit summary, prescriptions, and lab results securely in your timeline.' }
                    ].map((step, i) => (
                      <div key={i} className="relative flex gap-x-6 group">
                        {/* Connecting Line */}
                        {i !== 2 && (
                          <div className="absolute left-6 top-14 bottom-[-3rem] w-px bg-border group-hover:bg-primary/30 transition-colors"></div>
                        )}
                        <div className="relative z-10 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-card border border-border shadow-sm text-foreground font-serif text-xl transition-all group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary group-hover:scale-110 group-hover:shadow-lg shadow-primary/20">
                          {i + 1}
                        </div>
                        <div className="pt-2">
                          <h3 className="font-sans text-xl font-semibold text-foreground group-hover:text-primary transition-colors">{step.title}</h3>
                          <p className="mt-2 font-sans text-muted-foreground leading-relaxed">{step.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>
              
              {/* Sticky Image with Parallax */}
              <div className="relative h-[600px] overflow-hidden rounded-[3rem] border border-border bg-card shadow-2xl lg:sticky lg:top-32">
                <div className="absolute inset-0 bg-gradient-to-tr from-brand-lake/20 via-transparent to-transparent z-10"></div>
                <motion.img
                  style={{ y: yImage }}
                  src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=80&w=2070&auto=format&fit=crop"
                  alt="Doctor app interface"
                  className="absolute inset-0 h-[120%] w-full object-cover"
                />
                
                {/* Floating Glass UI Elements */}
                <motion.div 
                  initial={{ x: 50, opacity: 0 }}
                  whileInView={{ x: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3, type: "spring" }}
                  className="absolute top-10 right-10 z-20 flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-4 shadow-2xl backdrop-blur-xl"
                >
                  <div className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Stethoscope className="size-6" />
                  </div>
                  <div>
                    <p className="font-serif text-sm font-medium text-white drop-shadow-md">Dr. Jenkins</p>
                    <p className="font-sans text-xs text-white/80 drop-shadow-md">Available Now</p>
                  </div>
                </motion.div>

                <motion.div 
                  initial={{ y: 50, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5, type: "spring" }}
                  className="absolute bottom-10 left-10 z-20 flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur-xl"
                >
                  <div className="flex size-12 items-center justify-center rounded-full bg-brand-mint text-brand-700 shadow-[0_0_15px_rgba(167,252,205,0.5)]">
                    <CheckCircle2 className="size-6" />
                  </div>
                  <div>
                    <p className="font-serif text-base font-medium text-white drop-shadow-md">Appointment Confirmed</p>
                    <p className="font-sans text-sm text-white/80 drop-shadow-md">Today at 2:30 PM</p>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* === IMMERSIVE CTA SECTION === */}
        <section className="relative w-full overflow-hidden border-y border-border bg-foreground text-background">
          {/* Animated Background Gradients */}
          <div className="absolute inset-0 opacity-40">
            <div className="absolute -top-1/2 left-1/4 h-[800px] w-[800px] animate-[spin_20s_linear_infinite] rounded-full bg-brand-lake blur-[120px]"></div>
            <div className="absolute -bottom-1/2 right-1/4 h-[600px] w-[600px] animate-[spin_15s_linear_infinite_reverse] rounded-full bg-brand-sky blur-[100px]"></div>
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
  );
}
