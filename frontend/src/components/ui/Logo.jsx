import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function Logo({ className = '' }) {
  return (
    <Link to="/" className={`group flex items-center gap-2.5 ${className}`}>
      {/* Icon Mark */}
      <div className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-brand-sky shadow-lg shadow-primary/25 transition-transform duration-300 group-hover:scale-105 group-hover:shadow-primary/40">
        <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 mix-blend-overlay transition-opacity duration-300 group-hover:opacity-100"></div>
        <span className="font-serif text-2xl font-bold italic leading-none text-white drop-shadow-sm">
          Z
        </span>
      </div>
      
      {/* Text Mark */}
      <span className="font-serif text-2xl font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
        Zoheaca
      </span>
    </Link>
  );
}
