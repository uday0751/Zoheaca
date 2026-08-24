import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ 
  className, 
  type = "text", 
  label, 
  icon: Icon, 
  error, 
  success, 
  value, 
  id, 
  required,
  ...props 
}, ref) => {
  const [isFocused, setIsFocused] = React.useState(false);
  const inputRef = React.useRef(null);
  
  // Combine refs
  const combinedRef = (node) => {
    inputRef.current = node;
    if (typeof ref === 'function') {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  const hasValue = value !== undefined && value !== null && value.toString().length > 0;
  const isFloating = isFocused || hasValue;

  return (
    <div className={cn("relative w-full", className)}>
      <motion.div 
        animate={error ? { x: [-2, 2, -2, 2, 0] } : {}}
        transition={{ duration: 0.4, type: "spring", bounce: 0.5 }}
        className="relative"
      >
        <div className="relative flex items-center">
          {Icon && (
            <div className={`absolute left-4 z-10 transition-colors duration-300 ${isFocused ? 'text-primary' : error ? 'text-destructive' : 'text-muted-foreground'}`}>
              <Icon className="size-5" strokeWidth={isFocused ? 2.5 : 2} />
            </div>
          )}

          <input
            id={id}
            ref={combinedRef}
            type={type}
            value={value}
            onFocus={(e) => {
              setIsFocused(true);
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              props.onBlur?.(e);
            }}
            className={cn(
              "peer h-14 w-full rounded-xl border bg-transparent px-4 text-base transition-all outline-none",
              Icon ? "pl-12" : "pl-4",
              // Error state overrides
              error 
                ? "border-destructive/50 bg-destructive/5" 
                : isFocused 
                  ? "border-primary bg-background ring-4 ring-primary/20" 
                  : "border-border/80 hover:border-border",
              // Autofill fixing (transparent background hack)
              "[&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[transition-delay:9999s]"
            )}
            {...props}
          />

          {/* Floating Label */}
          {label && (
            <label
              htmlFor={id}
              className={cn(
                "absolute left-4 z-20 origin-[0] transform pointer-events-none transition-all duration-300 ease-out",
                Icon ? "left-12" : "left-4",
                isFloating 
                  ? "scale-75 -translate-y-6 text-primary font-medium" 
                  : "scale-100 translate-y-0 text-muted-foreground font-normal"
              )}
            >
              <span className={cn(isFloating && "bg-background px-1 rounded-sm")}>
                {label} {required && <span className="text-destructive">*</span>}
              </span>
            </label>
          )}

          {/* Validation Icons (Right side) */}
          <div className="absolute right-4 z-10 flex items-center pointer-events-none">
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                >
                  <AlertCircle className="size-5 text-destructive" />
                </motion.div>
              )}
              {success && !error && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                >
                  <CheckCircle2 className="size-5 text-primary" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Inline Error Message */}
        <AnimatePresence>
          {error && typeof error === 'string' && (
            <motion.div
              initial={{ opacity: 0, y: -5, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -5, height: 0 }}
              className="overflow-hidden"
              aria-live="polite"
            >
              <p className="pt-1.5 pl-1 text-xs font-medium text-destructive">
                {error}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
});
Input.displayName = "Input";

export { Input };
