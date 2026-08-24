import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Calendar, Clock, Star, ArrowLeft, Video, ShieldCheck, GraduationCap, ChevronRight, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import BookingWidget from '../../components/BookingWidget';

export default function DoctorProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('about');
  const [showBookingWidget, setShowBookingWidget] = useState(false);

  useEffect(() => {
    const fetchDoctor = async () => {
      try {
        const res = await api.get(`/api/doctors/${id}`);
        setDoctor(res.data.doctor);
      } catch (err) {
        console.error('Failed to fetch doctor profile, falling back to mock data:', err);
        
        // Mock DB for preview purposes
        const mockDb = {
          'mock-1': {
            _id: 'mock-1',
            user: { name: 'Dr. Sarah Jenkins' },
            specialty: 'Cardiologist',
            experienceYears: 12,
            consultationFee: 1500,
            clinicName: 'Metro General Hospital',
            clinicAddress: '123 Health Ave, Downtown',
            bio: 'Dr. Jenkins is a renowned cardiologist specializing in heart failure and structural heart disease.',
            status: 'active',
            workingHours: [
              { day: 'mon', start: '09:00 AM', end: '05:00 PM' },
              { day: 'wed', start: '10:00 AM', end: '04:00 PM' },
            ]
          },
          'mock-2': {
            _id: 'mock-2',
            user: { name: 'Dr. Michael Chen' },
            specialty: 'Neurologist',
            experienceYears: 15,
            consultationFee: 1800,
            clinicName: 'Metro General Hospital',
            clinicAddress: '123 Health Ave, Downtown',
            bio: 'Dr. Chen brings 15 years of experience treating complex neurological disorders.',
            status: 'active',
            workingHours: [
              { day: 'tue', start: '08:00 AM', end: '02:00 PM' },
              { day: 'thu', start: '10:00 AM', end: '06:00 PM' },
            ]
          },
          'mock-3': {
            _id: 'mock-3',
            user: { name: 'Dr. Emily Carter' },
            specialty: 'Dermatologist',
            experienceYears: 8,
            consultationFee: 1200,
            clinicName: 'Metro General Hospital',
            clinicAddress: '123 Health Ave, Downtown',
            bio: 'Dr. Carter is passionate about skin health, aesthetic dermatology, and treating severe acne.',
            status: 'away',
            workingHours: [
              { day: 'fri', start: '09:00 AM', end: '05:00 PM' },
            ]
          }
        };
        
        setDoctor(mockDb[id] || null);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctor();
  }, [id]);

  // Derive "Next Available Slot" based on workingHours (Theoretical)
  const nextAvailableSlot = useMemo(() => {
    if (!doctor || !doctor.workingHours || doctor.workingHours.length === 0) return null;
    // Just pick the first working hour as a theoretical next slot for the UI
    const firstDay = doctor.workingHours[0];
    return {
      day: firstDay.day.charAt(0).toUpperCase() + firstDay.day.slice(1),
      time: firstDay.start
    };
  }, [doctor]);

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-12 bg-background flex justify-center items-center">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin"></div>
          <p className="font-sans text-muted-foreground animate-pulse">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen pt-24 pb-12 bg-background flex flex-col justify-center items-center">
        <h2 className="font-serif text-3xl text-foreground">Doctor not found</h2>
        <button onClick={() => navigate('/patient')} className="mt-4 text-primary hover:underline">
          Return to directory
        </button>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-background overflow-hidden selection:bg-primary/20 selection:text-primary pt-24 pb-24">
      {/* Ambient Animated Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-1/4 -right-1/4 size-[800px] rounded-full bg-brand-lake/20 blur-[150px]"
        />
        <motion.div 
          animate={{ scale: [1, 1.5, 1], x: [0, -100, 0], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/3 -left-1/4 size-[600px] rounded-full bg-brand-sky/20 blur-[120px]"
        />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
      </div>

      {/* Booking Modal (Using existing component) */}
      {showBookingWidget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-xl" onClick={() => setShowBookingWidget(false)}></div>
          <div className="relative z-10 w-full max-w-lg">
            <BookingWidget doctor={{ name: doctor.user?.name, id: doctor._id }} onClose={() => setShowBookingWidget(false)} />
          </div>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-7xl px-6">
        
        {/* Top Navigation Bar */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 flex items-center justify-between"
        >
          <button 
            onClick={() => navigate('/patient')}
            className="group flex items-center gap-3 rounded-full border border-border/50 bg-card/40 px-5 py-2.5 font-sans text-sm font-medium text-foreground backdrop-blur-md transition-all hover:bg-card/80 hover:shadow-lg"
          >
            <div className="flex size-6 items-center justify-center rounded-full bg-background shadow-sm transition-transform group-hover:-translate-x-1">
              <ArrowLeft className="size-3" />
            </div>
            Back to Directory
          </button>

          <div className="flex items-center gap-2 rounded-full border border-brand-mint/30 bg-brand-mint/10 px-4 py-2 backdrop-blur-md shadow-[0_0_15px_rgba(167,252,205,0.2)]">
            <ShieldCheck className="size-4 text-brand-700" />
            <span className="font-sans text-xs font-bold uppercase tracking-wider text-brand-800">Verified Specialist</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          
          {/* Main Content (Left Col) */}
          <div className="lg:col-span-8 flex flex-col gap-10">
            
            {/* 3D Glass Hero Card */}
            <motion.section 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden rounded-[3rem] border border-white/20 bg-gradient-to-br from-card/80 to-background/40 p-1 shadow-2xl backdrop-blur-3xl"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-brand-lake/10 via-transparent to-brand-sky/10 pointer-events-none"></div>
              
              <div className="relative rounded-[2.8rem] bg-card/40 p-8 sm:p-12 border border-white/10 flex flex-col md:flex-row items-center gap-10 overflow-hidden">
                
                {/* 3D Floating Avatar */}
                <motion.div 
                  whileHover={{ scale: 1.05, rotateY: 10, rotateX: 5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="relative size-48 shrink-0 rounded-[2.5rem] border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.15)] bg-gradient-to-b from-primary/20 to-transparent p-1"
                  style={{ perspective: 1000 }}
                >
                  <img
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.user?.name || 'Doctor')}&size=400&background=2b59d1&color=fff`}
                    alt={doctor.user?.name}
                    className="h-full w-full rounded-[2.2rem] object-cover"
                  />
                  
                  {/* Status Indicator Floating */}
                  <motion.div 
                    initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5, type: "spring" }}
                    className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-white/30 bg-background/80 px-4 py-2 font-sans text-xs font-bold text-foreground shadow-xl backdrop-blur-xl whitespace-nowrap"
                  >
                    <div className={`size-2.5 rounded-full shadow-[0_0_10px_currentColor] ${doctor.status === 'active' ? 'bg-brand-mint text-brand-mint' : 'bg-amber-400 text-amber-400'} animate-pulse`}></div>
                    {doctor.status === 'active' ? 'Available Now' : 'Away'}
                  </motion.div>
                </motion.div>

                {/* Hero Details */}
                <div className="flex flex-col items-center text-center md:items-start md:text-left relative z-10">
                  <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-foreground drop-shadow-sm mb-2">
                    {doctor.user?.name}
                  </h1>
                  <p className="font-sans text-xl font-medium text-primary mb-6 drop-shadow-md">
                    {doctor.specialty}
                  </p>
                  
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                    <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 backdrop-blur-md shadow-sm">
                      <Star className="size-5 fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
                      <span className="font-sans text-sm font-semibold text-foreground">4.9 <span className="text-muted-foreground font-normal">(120 Reviews)</span></span>
                    </div>
                    <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 backdrop-blur-md shadow-sm">
                      <MapPin className="size-4 text-brand-sky drop-shadow-[0_0_8px_rgba(43,89,209,0.5)]" />
                      <span className="font-sans text-sm font-medium text-foreground truncate max-w-[180px]">{doctor.clinicName}</span>
                    </div>
                  </div>
                </div>
                
                {/* Abstract decorative elements */}
                <div className="absolute top-0 right-0 -mr-20 -mt-20 size-[300px] bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none mask-image-gradient-b"></div>
              </div>
            </motion.section>

            {/* Content Tabs (Premium Glass Styling) */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}
              className="sticky top-24 z-30 flex gap-2 overflow-x-auto rounded-full border border-border/40 bg-card/40 p-2 shadow-lg backdrop-blur-2xl scrollbar-none"
            >
              {['About', 'Education', 'Availability', 'Reviews'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab.toLowerCase())}
                  className={`relative flex-1 rounded-full px-6 py-3 font-sans text-sm font-semibold transition-all whitespace-nowrap ${
                    activeTab === tab.toLowerCase()
                      ? 'bg-foreground text-background shadow-md scale-[1.02]'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </motion.div>

            {/* Dynamic Tab Content with Presence */}
            <div className="min-h-[400px] relative">
              
              {activeTab === 'about' && (
                <motion.section 
                  key="about" initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5, type: "spring" }}
                  className="flex flex-col gap-6"
                >
                  <div className="rounded-[2.5rem] border border-border/50 bg-gradient-to-b from-card/60 to-background/40 p-8 sm:p-10 shadow-xl backdrop-blur-md">
                    <h3 className="font-serif text-2xl font-medium text-foreground mb-6 flex items-center gap-3">
                      <div className="size-2 rounded-full bg-primary"></div>
                      Biography
                    </h3>
                    <p className="font-sans text-base leading-loose text-muted-foreground whitespace-pre-wrap">
                      {doctor.bio || 'This doctor has not provided a biography yet.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <motion.div whileHover={{ y: -5 }} className="rounded-[2.5rem] border border-border/50 bg-gradient-to-br from-brand-sky/10 to-transparent p-8 shadow-lg backdrop-blur-md relative overflow-hidden group">
                      <div className="absolute -right-10 -top-10 size-40 rounded-full bg-brand-sky/20 blur-3xl group-hover:bg-brand-sky/30 transition-colors"></div>
                      <div className="flex size-14 items-center justify-center rounded-2xl bg-white shadow-sm mb-6 border border-brand-sky/20">
                        <Calendar className="size-7 text-brand-sky" />
                      </div>
                      <h4 className="font-serif text-xl font-medium text-foreground mb-2">Experience</h4>
                      <p className="font-sans text-muted-foreground">{doctor.experienceYears} Years of active practice.</p>
                    </motion.div>
                    
                    <motion.div whileHover={{ y: -5 }} className="rounded-[2.5rem] border border-border/50 bg-gradient-to-br from-brand-lake/10 to-transparent p-8 shadow-lg backdrop-blur-md relative overflow-hidden group">
                      <div className="absolute -right-10 -top-10 size-40 rounded-full bg-brand-lake/20 blur-3xl group-hover:bg-brand-lake/30 transition-colors"></div>
                      <div className="flex size-14 items-center justify-center rounded-2xl bg-white shadow-sm mb-6 border border-brand-lake/20">
                        <MapPin className="size-7 text-brand-lake" />
                      </div>
                      <h4 className="font-serif text-xl font-medium text-foreground mb-2">Primary Clinic</h4>
                      <p className="font-sans text-muted-foreground">{doctor.clinicName}<br/>{doctor.clinicAddress}</p>
                    </motion.div>
                  </div>
                </motion.section>
              )}

              {activeTab === 'education' && (
                <motion.section key="edu" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="h-full">
                  <div className="flex h-[300px] flex-col items-center justify-center rounded-[3rem] border border-dashed border-border bg-card/20 p-12 text-center backdrop-blur-sm">
                    <GraduationCap className="size-16 text-muted-foreground/30 mb-6 drop-shadow-sm" />
                    <h3 className="font-serif text-2xl text-foreground">Education records unavailable</h3>
                    <p className="font-sans text-base text-muted-foreground mt-3 max-w-sm">The hospital has not synced this doctor's educational background yet.</p>
                  </div>
                </motion.section>
              )}

              {activeTab === 'availability' && (
                <motion.section key="avail" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-6">
                  <h3 className="font-serif text-3xl font-medium text-foreground mb-2 drop-shadow-sm">Weekly Schedule</h3>
                  {doctor.workingHours && doctor.workingHours.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {doctor.workingHours.map((wh, idx) => (
                        <motion.div 
                          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.1 }}
                          key={idx} 
                          className="flex items-center justify-between rounded-2xl border border-border/50 bg-card/60 p-5 shadow-sm backdrop-blur-md hover:border-primary/30 hover:bg-card/80 transition-colors"
                        >
                          <span className="font-sans font-semibold text-foreground capitalize text-lg">{wh.day}</span>
                          <div className="flex items-center gap-2 rounded-xl bg-brand-mint/10 border border-brand-mint/20 px-4 py-2 text-sm font-bold text-brand-700 shadow-inner">
                            <Clock className="size-4" />
                            {wh.start} - {wh.end}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-sans text-muted-foreground">No specific working hours provided.</p>
                  )}
                </motion.section>
              )}

              {activeTab === 'reviews' && (
                <motion.section key="reviews" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="h-full">
                  <div className="flex h-[300px] flex-col items-center justify-center rounded-[3rem] border border-dashed border-border bg-card/20 p-12 text-center backdrop-blur-sm">
                    <Star className="size-16 text-muted-foreground/30 mb-6 drop-shadow-sm" />
                    <h3 className="font-serif text-2xl text-foreground">No reviews yet</h3>
                    <p className="font-sans text-base text-muted-foreground mt-3 max-w-sm">Be the first to leave a review after your verified consultation.</p>
                  </div>
                </motion.section>
              )}

            </div>
          </div>

          {/* Right Col - Sticky Premium Booking Widget */}
          <div className="lg:col-span-4 relative">
            <motion.div 
              initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.4, type: "spring" }}
              className="sticky top-24 flex flex-col gap-6"
            >
              
              {/* Floating Glass Booking Panel */}
              <div className="relative overflow-hidden rounded-[3rem] border border-white/20 bg-card/70 p-1 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.3)] backdrop-blur-3xl">
                <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>
                
                <div className="relative rounded-[2.8rem] bg-background/50 border border-white/5 p-8 flex flex-col">
                  
                  {/* Fee Section */}
                  <div className="mb-8 text-center">
                    <span className="block font-sans text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Consultation Fee</span>
                    <div className="inline-flex items-end justify-center gap-1">
                      <span className="font-sans text-2xl text-foreground font-medium">₹</span>
                      <span className="font-serif text-5xl text-foreground drop-shadow-md">{doctor.consultationFee}</span>
                    </div>
                  </div>

                  {/* Segmented Control for Consultation Type */}
                  <div className="mb-8 rounded-2xl border border-white/10 bg-black/5 p-1.5 flex relative shadow-inner">
                    <button className="flex-1 rounded-xl bg-background py-3 text-sm font-bold text-foreground shadow-sm ring-1 ring-border/50 transition-all">
                      In-Person
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-black/5 transition-all">
                      <Video className="size-4" /> Video
                    </button>
                    {/* API Flag */}
                    <div className="absolute -top-3 -right-2 rounded-full bg-destructive border border-white/20 px-3 py-1 text-[9px] font-black tracking-widest text-destructive-foreground uppercase shadow-lg">
                      UI Only
                    </div>
                  </div>

                  {/* Auto-suggested Next Slot */}
                  <div className="mb-10">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-sans text-sm font-bold uppercase tracking-wider text-muted-foreground">Next Available</h4>
                      <div className="rounded bg-amber-400/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-600 border border-amber-400/30">Theoretical</div>
                    </div>
                    
                    {nextAvailableSlot ? (
                      <motion.div 
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={() => setShowBookingWidget(true)}
                        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 to-transparent p-5 transition-colors hover:border-primary/60 shadow-inner"
                      >
                        <div className="flex items-center gap-4 relative z-10">
                          <div className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_15px_rgba(43,89,209,0.5)]">
                            <CheckCircle2 className="size-6" />
                          </div>
                          <div>
                            <p className="font-sans text-base font-bold text-foreground">{nextAvailableSlot.day}</p>
                            <p className="font-sans text-sm text-primary font-semibold">{nextAvailableSlot.time}</p>
                          </div>
                          <ChevronRight className="ml-auto size-5 text-muted-foreground group-hover:text-primary transition-colors group-hover:translate-x-1" />
                        </div>
                      </motion.div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-center">
                        <p className="text-sm font-medium text-muted-foreground">No upcoming slots found.</p>
                      </div>
                    )}
                  </div>

                  {/* Primary CTA */}
                  <motion.button 
                    whileHover={{ scale: 1.03, boxShadow: "0 20px 40px -10px rgba(43,89,209,0.5)" }} 
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setShowBookingWidget(true)}
                    className="relative w-full overflow-hidden rounded-full bg-primary p-1"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-brand-sky via-primary to-brand-mint opacity-50 blur-md"></div>
                    <div className="relative flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 font-sans text-lg font-bold text-primary-foreground border border-white/20">
                      Schedule Appointment
                      <ChevronRight className="size-5" />
                    </div>
                  </motion.button>
                  
                  <p className="mt-5 text-center font-sans text-xs font-medium text-muted-foreground">
                    No payment required to book.
                  </p>
                </div>
              </div>

            </motion.div>
          </div>

        </div>
      </main>
    </div>
  );
}
