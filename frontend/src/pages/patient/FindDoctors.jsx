import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, Star, MapPin, Calendar, ArrowRight, ChevronRight, Video, AlertCircle, X, Heart, Activity, Brain, ShieldCheck, Microscope, Bone, Eye, Pill, Stethoscope, Scissors } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import PageTransition from '../../components/layout/PageTransition';

export default function FindDoctors() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  
  // Filters
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showSpecialtyMenu, setShowSpecialtyMenu] = useState(false);

  const getSpecialtyIcon = (spec) => {
    const s = spec.toLowerCase();
    if (s.includes('cardi')) return <Heart className="size-4" />;
    if (s.includes('neuro')) return <Brain className="size-4" />;
    if (s.includes('ortho') || s.includes('bone') || s.includes('physio')) return <Bone className="size-4" />;
    if (s.includes('ophthalm')) return <Eye className="size-4" />;
    if (s.includes('surg')) return <Scissors className="size-4" />;
    if (s.includes('derma') || s.includes('patho') || s.includes('infect')) return <Microscope className="size-4" />;
    if (s.includes('phar') || s.includes('medicine') || s.includes('oncology')) return <Pill className="size-4" />;
    return <Stethoscope className="size-4" />;
  };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch doctors
  useEffect(() => {
    const fetchDoctors = async () => {
      setLoading(true);
      try {
        const res = await api.get('/api/doctors');
        if (res.data.doctors && res.data.doctors.length > 0) {
          setDoctors(res.data.doctors);
        } else {
          throw new Error('No doctors returned from API');
        }
      } catch (err) {
        console.error('Failed to fetch doctors, falling back to mock AI doctors:', err);
        // Fallback to Mock AI Doctors
        setDoctors([
          {
            _id: 'mock-1',
            user: { name: 'Dr. Sarah Jenkins' },
            specialty: 'Cardiologist',
            experienceYears: 12,
            consultationFee: 1500,
            clinicName: 'Metro General Hospital',
            status: 'active'
          },
          {
            _id: 'mock-2',
            user: { name: 'Dr. Michael Chen' },
            specialty: 'Neurologist',
            experienceYears: 15,
            consultationFee: 1800,
            clinicName: 'Metro General Hospital',
            status: 'active'
          },
          {
            _id: 'mock-3',
            user: { name: 'Dr. Emily Carter' },
            specialty: 'Dermatologist',
            experienceYears: 8,
            consultationFee: 1200,
            clinicName: 'Metro General Hospital',
            status: 'away'
          }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctors();
  }, []);

  // Comprehensive list of specialties (Combined standard titles + hospital departments)
  const specialties = [
    'All',
    'Allergy & Immunology',
    'Anesthesiology',
    'Cardiac Sciences',
    'Cardiologist',
    'Cardiology',
    'Cardiothoracic Surgery',
    'Critical Care',
    'Dental Science',
    'Dentist',
    'Dentistry',
    'Dermatologist',
    'Dermatology',
    'Diabetology/Endocrinology',
    'Emergency Medicine',
    'Emergency and Trauma',
    'Endocrine Surgery',
    'Endocrinology',
    'ENT Specialist',
    'ENT',
    'Family Medicine',
    'Foetal Medicine',
    'Gastroenterology',
    'Gastroenterology and Hepatobiliary Sciences',
    'General Physician',
    'General Surgery',
    'Geriatric Medicine',
    'Geriatrics',
    'Gynecologist',
    'Gynecology & Obstetrics',
    'Haematology',
    'Hematology',
    'Infectious Disease',
    'Infectious Diseases',
    'Infertility medicine',
    'Internal Medicine',
    'Liver Transplant and Hepatobiliary Sciences',
    'Medical Genetics',
    'Mental Health and Behavioural Sciences',
    'Nephrology',
    'Neurointerventional Radiology',
    'Neurologist',
    'Neurology',
    'Neurosurgery',
    'Nuclear Medicine',
    'Obstetrics and Gynaecology',
    'Oncology',
    'Ophthalmologist',
    'Ophthalmology',
    'Organ Transplant',
    'Orthopedic',
    'Orthopedics',
    'Orthopaedics',
    'Paediatrics',
    'Pediatrician',
    'Pediatrics',
    'Pain and Palliative Medicine',
    'Palliative Medicine',
    'Physiotherapy and Rehabilitation',
    'Plastic Surgery',
    'Plastic and Reconstructive Surgery',
    'Podiatry',
    'Psychiatrist',
    'Psychiatry',
    'Pulmonology',
    'Radiology',
    'Rheumatology',
    'Sports Medicine',
    'Support Specialties',
    'Thoracic Surgery',
    'Transfusion Medicine',
    'Urologist',
    'Urology',
    'Vascular Surgery'
  ];

  // Filter logic
  const filteredDoctors = useMemo(() => {
    return doctors.filter(doc => {
      const matchSpecialty = selectedSpecialty === 'All' || doc.specialty === selectedSpecialty;
      const searchStr = debouncedSearch.toLowerCase();
      const matchSearch = doc.user?.name?.toLowerCase().includes(searchStr) || 
                          doc.specialty?.toLowerCase().includes(searchStr) ||
                          doc.clinicName?.toLowerCase().includes(searchStr);
      return matchSpecialty && matchSearch;
    });
  }, [doctors, selectedSpecialty, debouncedSearch]);

  const hasActiveFilters = selectedSpecialty !== 'All' || debouncedSearch !== '';

  const clearFilters = () => {
    setSelectedSpecialty('All');
    setSearchQuery('');
  };

  return (
    <PageTransition>
    <div className="min-h-screen pt-24 pb-12 bg-background">
      <main className="mx-auto max-w-7xl px-6">
        
        {/* Massive Animated Search Hero */}
        <div className="mb-16 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary"
          >
            <Star className="size-3.5" /> Over 10,000 Verified Specialists
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="font-serif text-5xl text-foreground sm:text-6xl md:text-7xl drop-shadow-sm mb-6 tracking-tight"
          >
            Find your <span className="italic text-primary">specialist.</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-4xl z-50"
          >
            {/* Ambient Glow behind search bar (Permanent) */}
            <div className="absolute -inset-2 -z-10 rounded-full bg-gradient-to-r from-blue-300 via-primary to-blue-200 opacity-20 dark:opacity-20 blur-[30px]"></div>
            
            {/* The Premium Split Search Bar (Permanent Faint Bluish-White Glow) */}
            <div className="relative group flex w-full flex-col md:flex-row items-center rounded-[2rem] border border-blue-100 dark:border-blue-400/30 bg-white/90 dark:bg-blue-500/5 p-2 shadow-xl shadow-blue-500/10 dark:shadow-[0_0_50px_rgba(59,130,246,0.15)] backdrop-blur-2xl ring-1 ring-blue-50 dark:ring-blue-400/10">
              
              {/* Text Search */}
              <div className="flex w-full flex-1 items-center gap-4 px-4 py-2">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Search className="size-5" />
                </div>
                <input
                  type="text"
                  placeholder="Search doctor, clinic, or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent font-sans text-lg text-foreground outline-none placeholder:text-muted-foreground/60"
                />
              </div>

              {/* Divider (Desktop) */}
              <div className="hidden md:block h-10 w-px bg-border/50 mx-2"></div>

              {/* Specialty Mega-Menu Trigger */}
              <div className="relative w-full md:w-auto z-50">
                <button
                  onClick={() => setShowSpecialtyMenu(!showSpecialtyMenu)}
                  className="flex w-full items-center justify-between gap-3 rounded-[1.5rem] px-5 py-3 md:w-64 font-sans text-base text-foreground transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-2 truncate text-left">
                    <span className="text-muted-foreground">Specialty:</span>
                    <span className="font-semibold truncate">{selectedSpecialty}</span>
                  </div>
                  <ChevronRight className={`size-4 text-muted-foreground transition-transform duration-300 ${showSpecialtyMenu ? '-rotate-90' : 'rotate-90'}`} />
                </button>
              </div>

            </div>

            {/* Mega Menu Popup - Modern SaaS UI */}
            <div style={{ perspective: 1200 }} className="absolute left-0 top-full mt-4 w-full z-40">
              <AnimatePresence>
                {showSpecialtyMenu && (
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, y: -10, scale: 0.98 },
                      visible: { 
                        opacity: 1, y: 0, scale: 1,
                        transition: { type: "spring", bounce: 0.2, duration: 0.5 }
                      },
                      exit: { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.15 } }
                    }}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    style={{ transformOrigin: "top center" }}
                    className="w-full overflow-hidden rounded-[2rem] border border-border/80 bg-card/90 backdrop-blur-2xl shadow-2xl"
                  >
                    <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-6 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                      
                      <div className="mb-4 flex items-center justify-between border-b border-border/50 pb-4 px-2">
                        <div>
                          <h3 className="font-serif text-xl font-medium text-foreground tracking-tight">Select a Specialty</h3>
                          <p className="mt-1 font-sans text-xs text-muted-foreground">Find specific doctors or entire departments.</p>
                        </div>
                        <button 
                          onClick={() => setShowSpecialtyMenu(false)}
                          className="flex size-8 items-center justify-center rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <X className="size-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-1.5">
                        {[...specialties].sort((a, b) => {
                          if (a === 'All') return -1;
                          if (b === 'All') return 1;
                          return a.localeCompare(b);
                        }).map((spec) => (
                          <button
                            key={spec}
                            onClick={() => {
                              setSelectedSpecialty(spec);
                              setShowSpecialtyMenu(false);
                            }}
                            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 ${
                              selectedSpecialty === spec 
                                ? 'bg-primary shadow-md shadow-primary/20 scale-[1.02]' 
                                : 'bg-transparent hover:bg-muted/80'
                            }`}
                          >
                            <div className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                              selectedSpecialty === spec
                                ? 'text-primary-foreground'
                                : 'bg-background text-muted-foreground shadow-sm group-hover:text-primary group-hover:shadow border border-border/50'
                            }`}>
                              {getSpecialtyIcon(spec)}
                            </div>
                            <div className="flex flex-1 flex-col justify-center min-w-0">
                              <span className={`font-sans text-sm leading-tight break-words ${
                                selectedSpecialty === spec ? 'font-medium text-primary-foreground' : 'font-medium text-foreground group-hover:text-primary'
                              }`}>{spec}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                      
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </motion.div>
        </div>

        {/* Filter Bar (Sticky on Desktop) */}
        <div className={`mb-8 ${showMobileFilters ? 'block' : 'hidden lg:block'} sticky top-20 z-30 bg-background/95 py-4 backdrop-blur-md border-y border-border`}>
          <div className="flex flex-wrap items-center justify-end gap-4">
            
            {/* Advanced Filters (Mocked - API Pending) */}
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Video Consult', icon: Video },
                { label: '4+ Stars', icon: Star }
              ].map((f) => (
                <div key={f.label} className="group relative">
                  <button className="flex items-center gap-2 rounded-full border border-border bg-card/50 px-4 py-2 font-sans text-sm text-muted-foreground opacity-60 cursor-not-allowed">
                    <f.icon className="size-4" />
                    {f.label}
                  </button>
                  <div className="absolute bottom-full left-1/2 mb-2 w-max -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs text-background opacity-0 transition-opacity group-hover:opacity-100 pointer-events-none">
                    Coming Soon (API Pending)
                  </div>
                </div>
              ))}
            </div>
            
            {hasActiveFilters && (
              <button 
                onClick={clearFilters}
                className="flex items-center gap-1 text-sm font-medium text-destructive hover:underline ml-auto"
              >
                Clear all <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="mb-6 flex flex-wrap gap-2">
            {selectedSpecialty !== 'All' && (
              <div className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary border border-primary/20">
                {selectedSpecialty}
                <X className="size-3 cursor-pointer" onClick={() => setSelectedSpecialty('All')} />
              </div>
            )}
            {debouncedSearch && (
              <div className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary border border-primary/20">
                "{debouncedSearch}"
                <X className="size-3 cursor-pointer" onClick={() => setSearchQuery('')} />
              </div>
            )}
          </div>
        )}

        {/* Doctor Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card/50 p-4 shadow-sm animate-shimmer bg-[length:200%_100%] bg-[linear-gradient(110deg,rgba(0,0,0,0.02),45%,rgba(0,0,0,0.06),55%,rgba(0,0,0,0.02))] dark:bg-[linear-gradient(110deg,rgba(255,255,255,0.02),45%,rgba(255,255,255,0.06),55%,rgba(255,255,255,0.02))]">
                <div className="flex gap-4">
                  <div className="size-24 rounded-2xl bg-muted/50"></div>
                  <div className="flex-1 py-2">
                    <div className="h-5 w-3/4 rounded-md bg-muted/50 mb-3"></div>
                    <div className="h-4 w-1/2 rounded-md bg-muted/50 mb-4"></div>
                    <div className="h-4 w-full rounded-md bg-muted/50"></div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-border flex justify-between">
                  <div className="h-6 w-1/4 rounded-md bg-muted/50"></div>
                  <div className="h-10 w-1/3 rounded-full bg-muted/50"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredDoctors.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center rounded-[3rem] border border-dashed border-border bg-card/30 py-32 text-center"
          >
            <div className="flex size-20 items-center justify-center rounded-full bg-muted border border-border mb-6">
              <Search className="size-8 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-2xl text-foreground">No doctors found</h3>
            <p className="mt-2 font-sans text-muted-foreground max-w-md">
              We couldn't find any doctors matching your current filters. Try adjusting your search or clearing filters.
            </p>
            <button 
              onClick={clearFilters}
              className="mt-8 rounded-full bg-primary px-6 py-3 font-sans font-medium text-primary-foreground shadow-md transition-colors hover:bg-primary/90"
            >
              Clear all filters
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredDoctors.map((doc, i) => (
              <motion.div
                key={doc._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="group flex flex-col overflow-hidden rounded-[2rem] border border-border bg-card/60 backdrop-blur-md shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl hover:border-primary/30 p-2"
                onClick={() => navigate(`/patient/doctors/${doc._id}`)}
                role="button"
                tabIndex={0}
              >
                <div className="flex gap-4 p-4">
                  {/* Avatar / Photo placeholder */}
                  <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-muted border border-border/50">
                    <img
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(doc.user?.name || 'Doctor')}&size=200&background=2b59d1&color=fff`}
                      alt={doc.user?.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground backdrop-blur-md border border-border/50 shadow-sm whitespace-nowrap">
                      <div className={`size-1.5 rounded-full ${doc.status === 'active' ? 'bg-brand-mint' : 'bg-amber-400'}`}></div>
                      {doc.status === 'active' ? 'Available' : 'Away'}
                    </div>
                  </div>
                  
                  <div className="flex flex-1 flex-col justify-center">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-serif text-xl font-medium text-foreground leading-tight group-hover:text-primary transition-colors">
                          {doc.user?.name || 'Unknown Doctor'}
                        </h3>
                        <p className="mt-1 font-sans text-sm text-primary font-medium">{doc.specialty}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-col gap-1.5 font-sans text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <MapPin className="size-3.5 text-brand-sky" />
                        <span className="truncate">{doc.clinicName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="size-3.5 text-brand-mint" />
                        <span>{doc.experienceYears || 0} Years Experience</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between rounded-xl bg-background/50 border border-border/50 p-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Consultation</span>
                    <span className="font-sans font-semibold text-foreground text-lg">
                      ₹{doc.consultationFee}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/patient/doctors/${doc._id}`);
                    }}
                    className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-sans text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-md hover:shadow-primary/20 active:scale-95"
                  >
                    View Profile
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
    </PageTransition>
  );
}
