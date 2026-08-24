import { motion, useReducedMotion } from 'framer-motion';
import { pageTransitions, getReducedMotionVariant } from '@/lib/motion';

export default function PageTransition({ children, className = "" }) {
  const shouldReduceMotion = useReducedMotion();
  const variants = getReducedMotionVariant(shouldReduceMotion, pageTransitions);

  return (
    <motion.div
      initial="initial"
      animate="animate"
      exit="exit"
      variants={variants}
      className={`w-full h-full ${className}`}
    >
      {children}
    </motion.div>
  );
}
