/**
 * Global Motion Configuration
 * A centralized system for unified animations, physics, and interaction feedback.
 */

// Custom Easing Curves for consistent "premium" feel.
// Standard cubic-bezier arrays (Framer Motion syntax).
export const easings = {
  // Confident, slightly decelerating entrance (use for most UI appearing)
  entrance: [0.16, 1, 0.3, 1],
  // Accelerating exit (so things don't feel like they're slowly rewinding)
  exit: [0.32, 0, 0.67, 0],
  // Symmetrical ease for continuous or looping states
  smooth: [0.4, 0, 0.2, 1],
};

// Standard Duration Constants (in seconds)
export const durations = {
  micro: 0.15,    // Hover, focus, fast taps
  base: 0.3,      // Modals, dropdowns, generic UI updates
  page: 0.5,      // Heavy layout changes, page transitions
  slow: 0.8,      // Hero reveals, large image entrances
};

// Shared Interactive Physics (Hover & Tap states)
// Usage: <motion.button variants={physics.button} whileHover="hover" whileTap="tap" />
export const physics = {
  button: {
    hover: { 
      scale: 1.02, 
      transition: { duration: durations.micro, ease: easings.entrance }
    },
    tap: { 
      scale: 0.97, 
      transition: { duration: durations.micro, ease: easings.entrance }
    }
  },
  card: {
    hover: { 
      scale: 1.01, 
      y: -2,
      boxShadow: "0 10px 30px -10px rgba(0,0,0,0.1)",
      transition: { duration: durations.base, ease: easings.entrance }
    },
    tap: { 
      scale: 0.99,
      y: 0,
      transition: { duration: durations.micro, ease: easings.entrance }
    }
  }
};

// Page Transitions for <AnimatePresence> wraps
export const pageTransitions = {
  initial: { opacity: 0, y: 10, filter: "blur(4px)" },
  animate: { 
    opacity: 1, 
    y: 0, 
    filter: "blur(0px)",
    transition: { 
      duration: durations.page, 
      ease: easings.entrance,
      staggerChildren: 0.05
    }
  },
  exit: { 
    opacity: 0, 
    y: -10, 
    filter: "blur(4px)",
    transition: { 
      duration: durations.base, 
      ease: easings.exit 
    }
  }
};

// Scroll Reveal Variants (Use with whileInView)
export const reveals = {
  fadeUp: {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: durations.slow, ease: easings.entrance }
    }
  },
  fade: {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { duration: durations.slow, ease: easings.entrance }
    }
  },
  staggerContainer: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1
      }
    }
  }
};

/**
 * Utility to respect reduced motion safely.
 * If prefers-reduced-motion is enabled, this forces variants to use instant fades.
 */
export function getReducedMotionVariant(shouldReduce, variant) {
  if (!shouldReduce) return variant;
  
  // Strip out layout, scale, y, filter, etc., leaving only instant opacity
  return {
    ...variant,
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0 } },
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0 } },
    exit: { opacity: 0, transition: { duration: 0 } },
    hover: { scale: 1 },
    tap: { scale: 1 }
  };
}
