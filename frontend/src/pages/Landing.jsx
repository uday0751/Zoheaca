import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Activity, Stethoscope, ArrowRight, ShieldCheck, Clock, BrainCircuit, HeartPulse, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Hero3D from '../components/landing/Hero3D';
import CommandPalette from '../components/CommandPalette';

export default function Landing() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* 3D Background */}
      <Hero3D />

      <main className="relative z-10 flex flex-col items-center justify-center">
        
        {/* === HERO SECTION === */}
        <section className="flex min-h-[90vh] w-full flex-col items-center justify-center px-6 pt-24 pb-12 text-center">
          {/* Animated Eyebrow */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-8 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary backdrop-blur-sm"
          >
            The Future of Connected Healthcare
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="max-w-4xl font-serif text-5xl font-medium tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-8xl"
          >
            Healthcare, <br className="hidden sm:block" />
            <span className="italic text-primary">connected</span> around you.
          </motion.h1>

          {/* Subhead */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-6 max-w-2xl font-sans text-lg text-muted-foreground sm:text-xl"
          >
            Discover doctors, hospitals, and diagnostic services. Manage appointments and keep your health records connected in one intelligent platform.
          </motion.p>

          {/* Product-grade Search Interface */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-12 w-full max-w-3xl cursor-text rounded-2xl bg-card/80 p-2 shadow-xl ring-1 ring-border backdrop-blur-xl sm:p-3"
            onClick={() => setSearchOpen(true)}
          >
            <div className="pointer-events-none flex flex-col items-center gap-2 sm:flex-row">
              <div className="flex flex-1 items-center gap-3 px-4 py-3 sm:py-0">
                <Search className="size-5 text-muted-foreground" />
                <span className="font-sans text-base text-muted-foreground">
                  Search doctors, hospitals, labs or tests...
                </span>
              </div>
              
              <div className="hidden h-8 w-px bg-border sm:block"></div>
              
              <div className="flex w-full items-center gap-3 px-4 py-3 sm:w-auto sm:py-0">
                <MapPin className="size-5 text-muted-foreground" />
                <span className="font-sans text-sm text-foreground">Near me</span>
              </div>
              
              <button className="pointer-events-auto w-full rounded-xl bg-primary px-6 py-4 font-sans text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] sm:w-auto sm:py-3 shadow-lg shadow-primary/20">
                Find Care
              </button>
            </div>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="mt-20 grid grid-cols-2 gap-4 sm:grid-cols-4"
          >
            {[
              { icon: Stethoscope, label: 'Doctors', color: 'text-brand-lake', bg: 'bg-brand-lake/10' },
              { icon: Activity, label: 'Lab Tests', color: 'text-brand-mint', bg: 'bg-brand-mint/20' },
              { icon: MapPin, label: 'Hospitals', color: 'text-brand-sky', bg: 'bg-brand-sky/20' },
              { icon: ArrowRight, label: 'Explore All', color: 'text-foreground', bg: 'bg-border' },
            ].map((item, i) => (
              <Link
                to="/patient"
                key={i}
                className="group flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-border bg-card/50 p-6 backdrop-blur-md transition-all hover:-translate-y-1 hover:bg-card hover:shadow-lg"
              >
                <div className={`flex size-12 items-center justify-center rounded-full ${item.bg}`}>
                  <item.icon className={`size-6 ${item.color}`} />
                </div>
                <span className="font-sans text-sm font-medium text-foreground">{item.label}</span>
              </Link>
            ))}
          </motion.div>
        </section>

        {/* === FEATURES SECTION === */}
        <section className="w-full bg-card py-24 sm:py-32 border-t border-border relative">
          <div className="absolute inset-0 bg-gradient-to-b from-background to-card opacity-50"></div>
          <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-2xl sm:text-center">
              <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">Everything you need to manage your health.</h2>
              <p className="mt-6 font-sans text-lg leading-8 text-muted-foreground">
                We've redesigned the healthcare experience from the ground up to be seamless, intelligent, and entirely focused on you.
              </p>
            </div>

            <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
              <div className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
                {[
                  {
                    name: 'Unified Health Records',
                    description: 'Your prescriptions, lab reports, and appointment history are automatically synced to an interactive timeline.',
                    icon: ShieldCheck,
                    color: 'text-brand-lake',
                    bg: 'bg-brand-lake/10'
                  },
                  {
                    name: 'AI Healthcare Assistant',
                    description: 'Check symptoms and get personalized insights instantly with our secure, built-in AI intelligence orb.',
                    icon: BrainCircuit,
                    color: 'text-brand-mint',
                    bg: 'bg-brand-mint/20'
                  },
                  {
                    name: 'Zero-Wait Booking',
                    description: 'See real-time availability for top-rated specialists and book confirmed appointments in under 30 seconds.',
                    icon: Clock,
                    color: 'text-brand-sky',
                    bg: 'bg-brand-sky/20'
                  },
                ].map((feature, i) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                    key={feature.name} 
                    className="flex flex-col rounded-3xl border border-border bg-background p-8 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className={`mb-6 flex size-14 items-center justify-center rounded-2xl ${feature.bg}`}>
                      <feature.icon className={`size-7 ${feature.color}`} aria-hidden="true" />
                    </div>
                    <dt className="font-serif text-xl font-medium text-foreground">
                      {feature.name}
                    </dt>
                    <dd className="mt-4 flex flex-auto flex-col font-sans text-base leading-7 text-muted-foreground">
                      <p className="flex-auto">{feature.description}</p>
                    </dd>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* === HOW IT WORKS SECTION === */}
        <section className="w-full py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-x-16 gap-y-12 lg:grid-cols-2">
              <motion.div 
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
                  Intelligent care, <br />simplified into 3 steps.
                </h2>
                <p className="mt-6 font-sans text-lg text-muted-foreground">
                  No more waiting on hold or dealing with fragmented paper records. Zoheaca connects the dots between you and your healthcare providers.
                </p>

                <div className="mt-10 max-w-xl space-y-8 text-base leading-7 text-foreground">
                  {[
                    { title: 'Search & Compare', desc: 'Find specialists by insurance, location, or rating.' },
                    { title: 'Book Instantly', desc: 'Select a time slot and confirm your appointment.' },
                    { title: 'Track & Manage', desc: 'Access your post-visit summary and lab results securely.' }
                  ].map((step, i) => (
                    <div key={i} className="flex gap-x-4">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold font-sans">
                        {i + 1}
                      </div>
                      <div>
                        <h3 className="font-serif text-xl font-medium text-foreground">{step.title}</h3>
                        <p className="mt-1 font-sans text-muted-foreground">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="relative overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-2xl"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-brand-lake/10 to-transparent"></div>
                <img
                  src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=80&w=2070&auto=format&fit=crop"
                  alt="Doctor app interface"
                  className="relative z-10 w-full rounded-2xl object-cover shadow-inner"
                />
                
                {/* Floating UI Element */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 }}
                  className="absolute bottom-6 left-6 z-20 flex items-center gap-4 rounded-2xl border border-border bg-background/80 p-4 shadow-lg backdrop-blur-md"
                >
                  <div className="flex size-12 items-center justify-center rounded-full bg-brand-mint/20">
                    <CheckCircle2 className="size-6 text-brand-mint" />
                  </div>
                  <div>
                    <p className="font-serif text-sm font-medium text-foreground">Appointment Confirmed</p>
                    <p className="font-sans text-xs text-muted-foreground">Today at 2:30 PM</p>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* === CTA SECTION === */}
        <section className="relative w-full overflow-hidden border-t border-border bg-card">
          <div className="absolute inset-0 bg-brand-lake/5"></div>
          <div className="relative px-6 py-24 sm:px-6 sm:py-32 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <HeartPulse className="mx-auto mb-6 size-12 text-primary" />
              <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
                Take control of your health today.
              </h2>
              <p className="mx-auto mt-6 max-w-xl font-sans text-lg leading-8 text-muted-foreground">
                Join thousands of patients who are experiencing healthcare the way it should be—seamless, secure, and smart.
              </p>
              <div className="mt-10 flex items-center justify-center gap-x-6">
                <Link
                  to="/register"
                  className="rounded-full bg-primary px-8 py-3.5 font-sans text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:scale-105 active:scale-95"
                >
                  Create free account
                </Link>
                <Link to="/login" className="font-sans text-sm font-semibold leading-6 text-foreground hover:text-primary transition-colors">
                  Sign in <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* === FOOTER === */}
        <footer className="w-full border-t border-border bg-background">
          <div className="mx-auto max-w-7xl px-6 py-12 md:flex md:items-center md:justify-between lg:px-8">
            <div className="flex justify-center space-x-6 md:order-2">
              <span className="font-sans text-sm text-muted-foreground">Privacy Policy</span>
              <span className="font-sans text-sm text-muted-foreground">Terms of Service</span>
              <span className="font-sans text-sm text-muted-foreground">Contact Support</span>
            </div>
            <div className="mt-8 md:order-1 md:mt-0">
              <p className="text-center font-sans text-xs leading-5 text-muted-foreground">
                &copy; 2026 Zoheaca Healthcare, Inc. All rights reserved.
              </p>
            </div>
          </div>
        </footer>

      </main>
      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
