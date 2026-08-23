import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Stethoscope, Activity, MapPin, X } from 'lucide-react';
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

  // Mock search results based on the query (debouncing API call logic goes here)
  const results = [
    { type: 'doctor', name: 'Dr. Sarah Jenkins', specialty: 'Cardiology', icon: Stethoscope },
    { type: 'doctor', name: 'Dr. Michael Chen', specialty: 'Neurology', icon: Stethoscope },
    { type: 'lab', name: 'Complete Blood Count (CBC)', provider: 'CityHealth Labs', icon: Activity },
    { type: 'hospital', name: 'Metro General Hospital', location: 'Downtown', icon: MapPin },
  ].filter(item => item.name.toLowerCase().includes(query.toLowerCase()) || item.specialty?.toLowerCase().includes(query.toLowerCase()));

  const handleSelect = (item) => {
    // Navigate based on type
    onClose();
    if (item.type === 'doctor') {
      navigate('/patient'); // Navigate to FindDoctors or specific profile
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh] sm:pt-[15vh]">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm"
          />

          {/* Palette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl ring-1 ring-black/5"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-border px-4 py-4">
              <Search className="size-5 text-muted-foreground" />
              <motion.input
                autoFocus
                type="text"
                placeholder="Search doctors, hospitals, labs, or tests..."
                className="flex-1 bg-transparent font-sans text-lg outline-none placeholder:text-muted-foreground"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button onClick={onClose} className="rounded-full p-1 hover:bg-muted">
                <X className="size-5 text-muted-foreground" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {query.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Try searching for "Cardiologist", "MRI Scan", or "City Hospital".
                </div>
              ) : results.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {results.map((item, idx) => (
                    <motion.button
                      key={idx}
                      whileHover={{ scale: 1.01, backgroundColor: "var(--color-muted)" }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelect(item)}
                      className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition-colors focus:bg-muted focus:outline-none"
                    >
                      <div className="flex size-10 items-center justify-center rounded-full bg-background border border-border shadow-sm">
                        <item.icon className="size-5 text-primary" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-sans text-base font-medium text-foreground">{item.name}</span>
                        <span className="font-sans text-xs text-muted-foreground">
                          {item.specialty || item.provider || item.location}
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No results found for "{query}"
                </div>
              )}
            </div>
            
            <div className="bg-muted/50 border-t border-border px-4 py-3 text-xs text-muted-foreground flex justify-between">
              <span>Press <kbd className="font-mono bg-background border border-border px-1.5 rounded">esc</kbd> to close</span>
              <span>Search powered by Zoheaca</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
