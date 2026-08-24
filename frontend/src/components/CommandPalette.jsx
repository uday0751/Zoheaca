import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Stethoscope, Activity, MapPin, X, ChevronRight, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      // Optional: Add cmd+k to open globally if this was mounted high enough
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Mock search results based on the query
  const results = [
    { type: 'doctor', name: 'Dr. Sarah Jenkins', specialty: 'Cardiology', icon: Stethoscope },
    { type: 'doctor', name: 'Dr. Michael Chen', specialty: 'Neurology', icon: Stethoscope },
    { type: 'lab', name: 'Complete Blood Count (CBC)', provider: 'CityHealth Labs', icon: Activity },
    { type: 'hospital', name: 'Metro General Hospital', location: 'Downtown', icon: MapPin },
  ].filter(item => item.name.toLowerCase().includes(query.toLowerCase()) || item.specialty?.toLowerCase().includes(query.toLowerCase()));

  const handleSelect = (item) => {
    onClose();
    if (item.type === 'doctor') {
      navigate('/patient'); 
    }
  };

  const suggestions = [
    "Cardiologist",
    "MRI Scan",
    "City Hospital",
    "General Physician"
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4">
          {/* Backdrop with heavy blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-background/40 backdrop-blur-md"
          />

          {/* Palette Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.95, y: -10, filter: "blur(10px)" }}
            transition={{ type: "spring", bounce: 0.3, duration: 0.6 }}
            className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] border border-blue-200/20 bg-card/80 shadow-[0_50px_100px_-20px_rgba(43,89,209,0.3)] backdrop-blur-3xl ring-1 ring-white/10"
          >
            {/* Ambient Glows */}
            <div className="absolute -top-40 -right-40 size-80 rounded-full bg-brand-sky/20 blur-[80px] pointer-events-none"></div>
            <div className="absolute -bottom-40 -left-40 size-80 rounded-full bg-brand-mint/20 blur-[80px] pointer-events-none"></div>

            <div className="relative z-10">
              {/* Search Input Area */}
              <div className="flex items-center gap-4 border-b border-border/50 px-6 py-5">
                <Search className="size-6 text-primary/70" />
                <motion.input
                  autoFocus
                  type="text"
                  placeholder="What are you looking for?"
                  className="flex-1 bg-transparent font-serif text-2xl md:text-3xl font-medium outline-none placeholder:text-muted-foreground/40 text-foreground"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button 
                  onClick={onClose} 
                  className="rounded-full bg-muted/50 p-2 hover:bg-muted-foreground/20 transition-colors text-muted-foreground hover:text-foreground"
                >
                  <X className="size-5" />
                </button>
              </div>

              {/* Results Area */}
              <div className="max-h-[60vh] overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                
                {query.length === 0 ? (
                  <div className="px-4 py-12">
                    <div className="flex items-center gap-2 mb-6">
                      <TrendingUp className="size-4 text-muted-foreground" />
                      <h4 className="font-sans text-sm font-medium text-muted-foreground uppercase tracking-wider">Trending Searches</h4>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => setQuery(suggestion)}
                          className="px-4 py-2 rounded-xl bg-muted/30 border border-border/50 text-foreground text-sm font-medium transition-all hover:bg-primary hover:text-primary-foreground hover:border-primary hover:shadow-lg hover:shadow-primary/20 hover:-translate-y-0.5"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : results.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {results.map((item, idx) => (
                      <motion.button
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        whileHover={{ scale: 1.01, backgroundColor: "var(--color-muted)", paddingLeft: "1.5rem" }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSelect(item)}
                        className="group flex w-full items-center gap-5 rounded-2xl px-4 py-3 text-left transition-all focus:bg-muted focus:outline-none border border-transparent hover:border-border/50 hover:shadow-sm"
                      >
                        <div className="flex size-12 items-center justify-center rounded-xl bg-background border border-border shadow-sm group-hover:bg-primary/10 group-hover:border-primary/20 transition-colors">
                          <item.icon className="size-6 text-muted-foreground group-hover:text-primary transition-colors" />
                        </div>
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="font-sans text-lg font-semibold text-foreground truncate">{item.name}</span>
                          <span className="font-sans text-sm text-muted-foreground truncate">
                            {item.specialty || item.provider || item.location}
                          </span>
                        </div>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <ChevronRight className="size-5 text-muted-foreground" />
                        </div>
                      </motion.button>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-16 text-center">
                    <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-muted/50 mb-4">
                      <Search className="size-8 text-muted-foreground/50" />
                    </div>
                    <h3 className="font-serif text-xl font-medium text-foreground mb-1">No results found</h3>
                    <p className="text-muted-foreground text-sm">We couldn't find anything matching "{query}"</p>
                  </div>
                )}
              </div>
              
              {/* Footer */}
              <div className="bg-muted/30 border-t border-border/50 px-6 py-4 text-xs font-medium text-muted-foreground flex justify-between items-center backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span>Press</span>
                  <kbd className="font-mono bg-card border border-border/80 shadow-sm px-2 py-0.5 rounded-md text-foreground">esc</kbd>
                  <span>to close</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>Search powered by</span>
                  <span className="font-bold text-foreground tracking-tight">Zoheaca</span>
                </div>
              </div>

            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
