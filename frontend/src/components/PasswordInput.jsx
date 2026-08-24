import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// --- Password Strength Meter ---
export function PasswordStrength({ password = '' }) {
  // Simple strength calculation
  let score = 0;
  if (!password) score = 0;
  else if (password.length > 0) score += 1;
  
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  // Max score is 5, map to 3 segments for UI simplicity
  let strengthLevel = 0; // 0: empty, 1: weak, 2: fair, 3: strong
  if (score === 0) strengthLevel = 0;
  else if (score < 3) strengthLevel = 1;
  else if (score < 5) strengthLevel = 2;
  else strengthLevel = 3;

  const getSegmentColor = (index) => {
    if (strengthLevel === 0) return 'bg-muted';
    if (strengthLevel === 1) return index === 0 ? 'bg-destructive' : 'bg-muted';
    if (strengthLevel === 2) return index <= 1 ? 'bg-yellow-400' : 'bg-muted';
    if (strengthLevel === 3) return 'bg-brand-mint';
    return 'bg-muted';
  };

  const getLabel = () => {
    if (strengthLevel === 0) return 'Enter password';
    if (strengthLevel === 1) return 'Weak';
    if (strengthLevel === 2) return 'Fair';
    if (strengthLevel === 3) return 'Strong';
    return '';
  };

  const labelColor = 
    strengthLevel === 1 ? 'text-destructive' :
    strengthLevel === 2 ? 'text-yellow-600 dark:text-yellow-400' :
    strengthLevel === 3 ? 'text-brand-700 dark:text-brand-mint' :
    'text-muted-foreground';

  return (
    <div className="mt-2 flex w-full flex-col gap-1.5" aria-live="polite">
      <div className="flex w-full gap-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            initial={false}
            animate={{ backgroundColor: getSegmentColor(i) === 'bg-muted' ? 'hsl(var(--muted))' : undefined }}
            className={cn("h-1 flex-1 rounded-full transition-colors duration-500", getSegmentColor(i))}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span className={cn("text-[10px] font-medium uppercase tracking-wider transition-colors", labelColor)}>
          {getLabel()}
        </span>
        <span className="text-[10px] text-muted-foreground">
          Min 8 characters
        </span>
      </div>
    </div>
  );
}

// --- Password Input Wrapper ---
const PasswordInput = React.forwardRef(({ className, showStrength = false, ...props }, ref) => {
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <div className={cn("w-full", className)}>
      <div className="relative">
        <Input
          type={showPassword ? "text" : "password"}
          icon={Lock}
          ref={ref}
          className={cn("pr-10", props.className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={showPassword ? 'hide' : 'show'}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </motion.div>
          </AnimatePresence>
        </button>
      </div>
      
      {showStrength && (
        <PasswordStrength password={props.value} />
      )}
    </div>
  );
});
PasswordInput.displayName = "PasswordInput";

export { PasswordInput };
