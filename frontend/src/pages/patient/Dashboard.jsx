import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { Search, BrainCircuit, Activity, Stethoscope, FileText, ArrowRight, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import HealthTimeline from '../../components/patient/HealthTimeline';

export default function Dashboard() {
  const { user } = useSelector((state) => state.auth);
  
  // Fallback for demo
  const userName = user?.name || 'Jane';

  return (
    <div className="min-h-screen bg-background pt-24 pb-12">
      <main className="mx-auto max-w-7xl px-6">
        
        {/* Header Section */}
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="font-serif text-3xl font-medium text-foreground sm:text-4xl">
              Good morning, {userName}
            </h1>
            <p className="mt-2 font-sans text-muted-foreground">
              Here's your health summary for today.
            </p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex items-center gap-3"
          >
            <div className="flex w-full sm:w-64 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-primary/20">
              <Search className="size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search records or doctors..."
                className="w-full bg-transparent font-sans text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
          </motion.div>
        </div>

        {/* Quick Actions (Dashboard Grid) */}
        <div className="mb-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { icon: Stethoscope, label: 'Book Doctor', color: 'text-brand-lake', bg: 'bg-brand-lake/10' },
            { icon: Activity, label: 'Book Lab Test', color: 'text-brand-mint', bg: 'bg-brand-mint/20' },
            { icon: BrainCircuit, label: 'AI Assistant', color: 'text-brand-sky', bg: 'bg-brand-sky/20' },
            { icon: FileText, label: 'Health Records', color: 'text-foreground', bg: 'bg-muted' },
          ].map((action, i) => (
            <motion.div
              key={action.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="group cursor-pointer rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
            >
              <div className={`mb-4 flex size-12 items-center justify-center rounded-full ${action.bg} transition-transform group-hover:scale-110`}>
                <action.icon className={`size-6 ${action.color}`} />
              </div>
              <h3 className="font-sans text-sm font-medium text-foreground">{action.label}</h3>
            </motion.div>
          ))}
        </div>

        {/* Main Content Split */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          
          {/* Left Column (Primary Focus & Timeline) */}
          <div className="flex flex-col gap-8 lg:col-span-2">
            
            {/* Primary Focus Card: Upcoming Appointment */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
            >
              <div className="absolute -right-10 -top-10 size-40 rounded-full bg-brand-lake/5 blur-3xl"></div>
              
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-full bg-primary/10 px-3 py-1 font-sans text-xs font-semibold uppercase tracking-wider text-primary">
                  Upcoming Appointment
                </span>
                <button className="text-muted-foreground hover:text-foreground">
                  <Bell className="size-5" />
                </button>
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <img
                    src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&q=80"
                    alt="Doctor"
                    className="size-16 rounded-full object-cover ring-4 ring-muted"
                  />
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-foreground">Dr. Sarah Jenkins</h2>
                    <p className="font-sans text-sm text-primary">Cardiology Follow-up</p>
                  </div>
                </div>
                
                <div className="flex flex-col gap-1 rounded-xl bg-muted/50 p-4 text-center">
                  <span className="font-sans text-xs font-medium text-muted-foreground">Today</span>
                  <span className="font-sans text-xl font-bold text-foreground">02:30 PM</span>
                </div>
              </div>
              
              <div className="mt-8 flex gap-3 border-t border-border pt-6">
                <button className="flex-1 rounded-full bg-primary py-3 font-sans text-sm font-medium text-primary-foreground hover:bg-primary/90">
                  Join Video Consult
                </button>
                <button className="flex-1 rounded-full border border-border bg-background py-3 font-sans text-sm font-medium text-foreground hover:bg-muted">
                  Reschedule
                </button>
              </div>
            </motion.div>

            {/* Health Timeline Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-serif text-2xl text-foreground">Health Timeline</h2>
                <Link to="/patient/medical-records" className="flex items-center gap-1 font-sans text-sm text-primary hover:underline">
                  View All <ArrowRight className="size-4" />
                </Link>
              </div>
              
              <HealthTimeline />
            </motion.div>
            
          </div>

          {/* Right Column (Sidebar widgets) */}
          <div className="flex flex-col gap-8">
            
            {/* AI Assistant Widget */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-brand-lake/5 to-brand-periwinkle/20 opacity-50 transition-opacity group-hover:opacity-100"></div>
              
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-background shadow-md ring-1 ring-border">
                  <BrainCircuit className="size-8 text-primary" />
                </div>
                <h3 className="mb-2 font-serif text-lg font-medium text-foreground">Ask Zoheaca AI</h3>
                <p className="mb-6 font-sans text-sm text-muted-foreground">
                  Check symptoms, analyze reports, or ask health questions.
                </p>
                <button className="w-full rounded-full bg-foreground px-4 py-3 font-sans text-sm font-medium text-background transition-colors hover:bg-foreground/90">
                  Start Chat
                </button>
              </div>
            </motion.div>

            {/* Recommended Doctors */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <h3 className="mb-4 font-serif text-lg font-medium text-foreground">Recommended for you</h3>
              
              <div className="flex flex-col gap-4">
                {[
                  { name: 'Dr. Michael Chen', spec: 'Neurology', img: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=100&q=80' },
                  { name: 'Dr. Emily Carter', spec: 'Dermatology', img: 'https://images.unsplash.com/photo-1594824432258-0cb93361413f?w=100&q=80' }
                ].map((doc) => (
                  <div key={doc.name} className="flex items-center gap-4 rounded-2xl border border-border bg-background p-3 transition-colors hover:bg-muted">
                    <img src={doc.img} alt={doc.name} className="size-12 rounded-full object-cover" />
                    <div>
                      <p className="font-sans text-sm font-semibold text-foreground">{doc.name}</p>
                      <p className="font-sans text-xs text-primary">{doc.spec}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

          </div>
        </div>

      </main>
    </div>
  );
}
