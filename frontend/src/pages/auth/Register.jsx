import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Apple, Loader2, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft, Mail, User, Building, MapPin, KeyRound, Shield, Star, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { register } from '../../features/auth/authSlice';
import Logo from '../../components/ui/Logo';
import GoogleIcon from '../../components/GoogleIcon';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '../../components/PasswordInput';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import AuthLayout from '../../components/layout/AuthLayout';

// Floating Card for Register
const RegisterFloatingCard = (
  <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl shadow-2xl w-[320px]">
    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-brand-mint opacity-80"></div>
    <div className="flex gap-1 mb-4 text-brand-mint">
      <Star className="size-4 fill-current" />
      <Star className="size-4 fill-current" />
      <Star className="size-4 fill-current" />
      <Star className="size-4 fill-current" />
      <Star className="size-4 fill-current" />
    </div>
    <p className="font-serif text-[1.1rem] leading-snug text-white/90 drop-shadow-sm mb-6">
      "Zoheaca didn't just digitize our hospital records—it completely re-engineered how our doctors and patients interact."
    </p>
    <div className="flex items-center gap-4">
      <img 
        src="https://images.unsplash.com/photo-1594824432257-252a12152865?q=80&w=256&auto=format&fit=crop" 
        alt="Dr. Sarah Jenkins" 
        className="size-10 rounded-full border border-white/20 object-cover"
      />
      <div>
        <h4 className="font-sans text-sm font-bold text-white tracking-wide">Dr. Sarah Jenkins</h4>
        <p className="text-[10px] font-medium text-white/60">Chief of Surgery, Metro General</p>
      </div>
    </div>
  </div>
);

export default function Register() {
  const containerRef = useRef(null);
  
  // Multi-step state
  const [step, setStep] = useState(0);
  const steps = ['Account Details', 'Security', 'Verification'];
  
  // Form state
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'patient',
    profileType: 'hospital',
    facilityName: '',
    address: '',
    otp: ''
  });
  const [agreed, setAgreed] = useState(false);
  const [formStatus, setFormStatus] = useState('idle'); // idle, loading, success
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { error } = useSelector((state) => state.auth);

  const isHospital = form.role === 'hospital';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Validation logic per step
  const canProceed = () => {
    if (step === 0) {
      const basicValid = form.name.length > 2 && form.email.includes('@');
      if (isHospital) return basicValid && form.facilityName.length > 2 && form.address.length > 5;
      return basicValid;
    }
    if (step === 1) {
      return form.password.length >= 8 && agreed;
    }
    if (step === 2) {
      return form.otp.length === 6;
    }
    return false;
  };

  const handleNext = () => {
    if (canProceed()) setStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const handleBack = () => {
    setStep((s) => Math.max(s - 1, 0));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < 2) {
      handleNext();
      return;
    }
    
    setFormStatus('loading');
    
    // Simulate delay
    setTimeout(async () => {
      const result = await dispatch(register(form));
      if (register.fulfilled.match(result)) {
        setFormStatus('success');
        setTimeout(() => {
          navigate(`/${result.payload.user.role}`);
        }, 1200);
      } else {
        setFormStatus('idle');
      }
    }, 800);
  };

  // Framer Motion Variants
  const formStagger = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08, delayChildren: prefersReducedMotion ? 0 : 0.3 }
    }
  };
  const itemFade = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };
  const slideVariants = {
    enter: (direction) => ({ x: direction > 0 ? 20 : -20, opacity: 0 }),
    center: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 28 } },
    exit: (direction) => ({ x: direction < 0 ? 20 : -20, opacity: 0, transition: { duration: 0.2 } })
  };

  return (
    <AuthLayout
      imageSrc="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?q=80&w=2053&auto=format&fit=crop"
      imageAlt="Modern medical facility"
      headline={<>Healthcare, <br/>beautifully connected.</>}
      floatingCard={RegisterFloatingCard}
    >
        <motion.div
          variants={formStagger}
          initial="hidden"
          animate="visible"
          className="mx-auto w-full max-w-md flex-1 flex flex-col justify-center py-4"
        >
          {/* Progress Indicator */}
          <motion.div variants={itemFade} className="mb-10">
            <div className="flex items-center gap-2 mb-2">
              {steps.map((_, i) => (
                <div key={i} className="h-1 flex-1 rounded-full bg-muted overflow-hidden">
                  <motion.div 
                    initial={false}
                    animate={{ width: i <= step ? '100%' : '0%' }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="h-full bg-primary"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between items-end">
              <div>
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">Step {step + 1} of {steps.length}</span>
                <h1 className="font-serif text-3xl font-medium text-foreground mt-1">{steps[step]}</h1>
              </div>
              {step > 0 && (
                <button onClick={handleBack} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowLeft className="size-4" /> Back
                </button>
              )}
            </div>
          </motion.div>

          <form onSubmit={handleSubmit} className="relative min-h-[400px]">
            <AnimatePresence mode="wait" custom={1}>
              
              {/* STEP 1: Account Details */}
              {step === 0 && (
                <motion.div 
                  key="step0"
                  custom={1}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="space-y-6"
                >
                  {/* Animated Role Toggle */}
                  <div className="flex rounded-xl bg-muted p-1">
                    {[
                      { value: 'patient', label: 'Patient' },
                      { value: 'hospital', label: 'Hospital / Clinic' },
                    ].map((r) => (
                      <button
                        type="button"
                        key={r.value}
                        onClick={() => setForm({ ...form, role: r.value })}
                        className="relative flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                      >
                        {form.role === r.value && (
                          <motion.div
                            layoutId="activeRole"
                            className="absolute inset-0 rounded-lg bg-background shadow-sm"
                            transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                          />
                        )}
                        <span className={`relative z-10 ${form.role === r.value ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>
                          {r.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-5">
                    <Input
                      id="name"
                      label={isHospital ? 'Contact Name' : 'Full Name'}
                      icon={User}
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                    <Input
                      id="email"
                      type="email"
                      label="Email Address"
                      icon={Mail}
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />

                    {/* Hospital Specific Fields */}
                    <AnimatePresence mode="popLayout">
                      {isHospital && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }} 
                          animate={{ opacity: 1, height: 'auto' }} 
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-5 pt-2 border-t border-border"
                        >
                          <div className="flex gap-3 mb-2">
                            {['hospital', 'clinic'].map((t) => (
                              <button
                                type="button"
                                key={t}
                                onClick={() => setForm({ ...form, profileType: t })}
                                className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium capitalize transition-all ${
                                  form.profileType === t
                                    ? 'border-primary bg-primary/5 text-primary'
                                    : 'border-border text-muted-foreground hover:bg-muted'
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                          
                          <Input
                            id="facilityName"
                            label={form.profileType === 'clinic' ? 'Clinic Name' : 'Hospital Name'}
                            icon={Building}
                            required={isHospital}
                            value={form.facilityName}
                            onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
                          />
                          <Input
                            id="address"
                            label="Full Address"
                            icon={MapPin}
                            required={isHospital}
                            value={form.address}
                            onChange={(e) => setForm({ ...form, address: e.target.value })}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: Security */}
              {step === 1 && (
                <motion.div 
                  key="step1"
                  custom={1}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="space-y-6"
                >
                  <PasswordInput
                    id="password"
                    label="Create Password"
                    required
                    showStrength
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />

                  <div className="rounded-xl border border-border bg-card p-4 flex items-start gap-3 shadow-sm">
                    <Checkbox 
                      id="terms" 
                      checked={agreed} 
                      onCheckedChange={(v) => setAgreed(v === true)} 
                      required 
                      className="mt-0.5"
                    />
                    <Label htmlFor="terms" className="cursor-pointer font-normal text-muted-foreground text-sm leading-relaxed">
                      I agree to the <a href="#" className="font-medium text-foreground hover:text-primary transition-colors underline">Terms of Service</a> and <a href="#" className="font-medium text-foreground hover:text-primary transition-colors underline">Privacy Policy</a>.
                    </Label>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: OTP Verification (Mock) */}
              {step === 2 && (
                <motion.div 
                  key="step2"
                  custom={1}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="space-y-6"
                >
                  <p className="text-muted-foreground text-sm">
                    We've sent a secure 6-digit code to <strong>{form.email || 'your email'}</strong>. Enter it below to verify your identity.
                  </p>
                  
                  <div className="space-y-2">
                    <Label htmlFor="otp" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Verification Code</Label>
                    <input
                      id="otp"
                      type="text"
                      maxLength={6}
                      placeholder="• • • • • •"
                      className="w-full h-16 rounded-xl border border-border bg-transparent text-center font-mono text-3xl tracking-[0.5em] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/40"
                      value={form.otp}
                      onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/[^0-9]/g, '') })}
                    />
                  </div>
                  
                  <div className="text-center">
                    <button type="button" className="text-sm font-medium text-primary hover:underline transition-all">
                      Resend code
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Banner */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -10, height: 0 }}
                  className="mt-6 overflow-hidden"
                >
                  <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20" aria-live="polite">
                    <AlertCircle className="size-4 shrink-0" />
                    <p>{error}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <motion.div variants={itemFade} className="mt-8 pt-6 border-t border-border">
              <motion.button
                type={step === 2 ? "submit" : "button"}
                onClick={step === 2 ? undefined : handleNext}
                disabled={!canProceed() || formStatus === 'loading' || formStatus === 'success'}
                whileHover={canProceed() ? { scale: 1.02 } : {}}
                whileTap={canProceed() ? { scale: 0.98 } : {}}
                className={`relative flex w-full h-12 items-center justify-center overflow-hidden rounded-xl font-sans text-sm font-semibold text-primary-foreground shadow-lg transition-all ${
                  !canProceed() ? 'bg-muted text-muted-foreground shadow-none' : 
                  formStatus === 'success' ? 'bg-brand-mint text-brand-900 shadow-brand-mint/30' : 
                  'bg-primary shadow-primary/25 hover:bg-primary/90'
                }`}
              >
                <AnimatePresence mode="wait">
                  {formStatus === 'idle' && (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      className="flex items-center gap-2"
                    >
                      {step === 2 ? 'Verify & Create Account' : 'Continue'}
                      <ArrowRight className="size-4" />
                    </motion.div>
                  )}
                  {formStatus === 'loading' && (
                    <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <Loader2 className="size-5 animate-spin" />
                    </motion.div>
                  )}
                  {formStatus === 'success' && (
                    <motion.div key="success" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-2">
                      <CheckCircle2 className="size-5" /> Account Verified
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
              
              <div className="flex items-center justify-center gap-1.5 mt-6 text-muted-foreground">
                <Lock className="size-3" />
                <span className="text-[10px] uppercase tracking-wider font-medium">Your health data is encrypted and private</span>
              </div>
              
              {step === 0 && (
                <p className="mt-6 text-center text-sm text-muted-foreground">
                  Already have an account?{' '}
                  <Link to="/login" className="font-medium text-primary hover:underline underline-offset-4 transition-all">
                    Log in
                  </Link>
                </p>
              )}
            </motion.div>

          </form>
        </motion.div>
    </AuthLayout>
  );
}
