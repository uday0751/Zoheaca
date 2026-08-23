import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Activity, Stethoscope, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Hero3D from '../components/landing/Hero3D';
import CommandPalette from '../components/CommandPalette';

export default function Landing() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* 3D Background */}
      <Hero3D />

      <main className="relative z-10 flex min-h-[90vh] flex-col items-center justify-center px-6 pt-24 pb-12 text-center">
        
        {/* Animated Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary"
        >
          The Future of Connected Healthcare
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="max-w-4xl text-5xl font-medium tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-8xl"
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
          className="mt-12 w-full max-w-3xl rounded-2xl bg-card p-2 shadow-xl ring-1 ring-border sm:p-3 cursor-text"
          onClick={() => setSearchOpen(true)}
        >
          <div className="flex flex-col items-center gap-2 sm:flex-row pointer-events-none">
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
            
            <button className="w-full rounded-xl bg-primary px-6 py-4 font-sans text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] sm:w-auto sm:py-3 pointer-events-auto">
              Find Care
            </button>
          </div>
        </motion.div>

        {/* Quick Actions / Floating elements representing the ecosystem */}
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
            <div
              key={i}
              className="group flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-border bg-card/50 p-6 backdrop-blur-sm transition-all hover:-translate-y-1 hover:shadow-lg hover:bg-card"
            >
              <div className={`flex size-12 items-center justify-center rounded-full ${item.bg}`}>
                <item.icon className={`size-6 ${item.color}`} />
              </div>
              <span className="font-sans text-sm font-medium text-foreground">{item.label}</span>
            </div>
          ))}
        </motion.div>

      </main>
      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
