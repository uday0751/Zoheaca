import { motion, useReducedMotion } from 'framer-motion';
import { reveals, getReducedMotionVariant } from '@/lib/motion';

export default function ScrollReveal({ 
  children, 
  variant = 'fadeUp', 
  className = "", 
  once = true, 
  margin = "-10%" 
}) {
  const shouldReduceMotion = useReducedMotion();
  const baseVariant = reveals[variant] || reveals.fadeUp;
  const safeVariant = getReducedMotionVariant(shouldReduceMotion, baseVariant);

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin }}
      variants={safeVariant}
      className={className}
    >
      {children}
    </motion.div>
  );
}
