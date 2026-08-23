import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Apple, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { register } from '../../features/auth/authSlice';
import Logo from '../../components/ui/Logo';
import Hero3D from '../../components/landing/Hero3D';
import GoogleIcon from '../../components/GoogleIcon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

export default function Register() {
  const containerRef = useRef(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'patient',
    profileType: 'hospital',
    facilityName: '',
    address: '',
  });
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [formStatus, setFormStatus] = useState('idle'); // idle, loading, success
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { error } = useSelector((state) => state.auth);

  const isHospital = form.role === 'hospital';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // GSAP Choreography for the visual panel
  useEffect(() => {
    if (prefersReducedMotion) return;
    
    let ctx = gsap.context(() => {
      const tl = gsap.timeline();
      
      tl.fromTo('.visual-panel', 
        { scale: 0.94, opacity: 0, borderRadius: '4rem' },
        { scale: 1, opacity: 1, borderRadius: '1.5rem', duration: 1.2, ease: 'power3.out', clearProps: 'all' }
      );
      
      tl.fromTo('.visual-overlay',
        { opacity: 0 },
        { opacity: 1, duration: 1.5, ease: 'power2.out' },
        "-=0.8"
      );
    }, containerRef);
    
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('loading');
    
    // Simulate slight delay for premium feel, then dispatch
    setTimeout(async () => {
      const result = await dispatch(register(form));
      if (register.fulfilled.match(result)) {
        setFormStatus('success');
        setTimeout(() => {
          navigate(`/${result.payload.user.role}`);
        }, 1200); // Wait for success morph animation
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
      transition: {
        staggerChildren: 0.08,
        delayChildren: prefersReducedMotion ? 0 : 0.6
      }
    }
  };

  const itemFade = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <div ref={containerRef} className="flex min-h-screen w-full bg-background selection:bg-primary/20 selection:text-primary lg:overflow-hidden">
      
      {/* LEFT: VISUAL PANEL (GSAP Animated) */}
      <div className="visual-panel relative hidden lg:flex lg:w-[55%] flex-col p-6 h-screen">
        <div className="relative flex h-full w-full overflow-hidden rounded-[2rem] bg-card border border-border shadow-2xl">
          {/* Abstract 3D Hero Motif */}
          <div className="absolute inset-0 z-0">
            <Hero3D />
          </div>
          
          {/* Gradients and Overlays to blend with the form */}
          <div className="visual-overlay absolute inset-0 z-10 bg-gradient-to-tr from-brand-lake/40 via-background/20 to-transparent mix-blend-overlay"></div>
          <div className="visual-overlay absolute inset-0 z-10 bg-gradient-to-t from-background via-transparent to-transparent"></div>
          
          <div className="relative z-20 flex h-full flex-col justify-between p-12">
            <Logo />
            
            <div className="max-w-xl text-left">
              <div className="visual-overlay mb-6 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-white backdrop-blur-md">
                Patient & Provider Access
              </div>
              <h2 className="font-serif text-5xl font-medium tracking-tight text-white drop-shadow-md">
                Healthcare, <br/>beautifully connected.
              </h2>
              <p className="mt-6 font-sans text-lg text-white/80 drop-shadow-sm">
                Join thousands of patients and leading medical professionals experiencing a unified, intelligent healthcare ecosystem.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: FORM PANEL (Framer Motion Animated) */}
      <div className="flex w-full flex-col justify-center px-6 py-12 sm:px-12 lg:w-[45%] lg:px-20 xl:px-28 z-20 bg-background relative h-screen overflow-y-auto">
        <div className="lg:hidden mb-12">
          <Logo />
        </div>
        
        <motion.div
          variants={formStagger}
          initial="hidden"
          animate="visible"
          className="mx-auto w-full max-w-md flex-1 flex flex-col justify-center py-10"
        >
          <motion.div variants={itemFade} className="mb-8">
            <h1 className="font-serif text-3xl font-medium text-foreground">Create your account</h1>
            <p className="mt-2 font-sans text-muted-foreground">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-primary hover:underline underline-offset-4 transition-all">
                Log in instead
              </Link>
            </p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Animated Role Toggle */}
            <motion.div variants={itemFade} className="flex rounded-xl bg-muted p-1">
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
            </motion.div>

            {/* Form Fields Stack */}
            <motion.div variants={itemFade} className="space-y-4">
              
              {/* Name Field */}
              <div className="space-y-1.5 relative">
                <Label htmlFor="name" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{isHospital ? 'Contact Name' : 'Full Name'}</Label>
                <div className="relative">
                  <Input
                    id="name"
                    required
                    placeholder="John Doe"
                    value={form.name}
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="h-12 bg-transparent transition-all border-border focus:border-transparent focus:ring-0"
                  />
                  {focusedField === 'name' && (
                    <motion.div layoutId="focusRing" className="absolute inset-0 rounded-md border-2 border-primary pointer-events-none" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
                  )}
                </div>
              </div>

              {/* Hospital Specific Fields */}
              <AnimatePresence mode="popLayout">
                {isHospital && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }} 
                    animate={{ opacity: 1, height: 'auto' }} 
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <div className="flex gap-3 pt-2">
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
                    
                    <div className="space-y-1.5">
                      <Label htmlFor="facilityName" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{form.profileType === 'clinic' ? 'Clinic Name' : 'Hospital Name'}</Label>
                      <div className="relative">
                        <Input
                          id="facilityName"
                          required
                          placeholder="City General Hospital"
                          value={form.facilityName}
                          onFocus={() => setFocusedField('facilityName')}
                          onBlur={() => setFocusedField(null)}
                          onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
                          className="h-12 bg-transparent border-border focus:border-transparent focus:ring-0"
                        />
                        {focusedField === 'facilityName' && (
                          <motion.div layoutId="focusRing" className="absolute inset-0 rounded-md border-2 border-primary pointer-events-none" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email Field */}
              <div className="space-y-1.5 relative">
                <Label htmlFor="email" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email Address</Label>
                <div className="relative">
                  <Input
                    id="email"
                    type="email"
                    required
                    placeholder="john@example.com"
                    value={form.email}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="h-12 bg-transparent transition-all border-border focus:border-transparent focus:ring-0"
                  />
                  {focusedField === 'email' && (
                    <motion.div layoutId="focusRing" className="absolute inset-0 rounded-md border-2 border-primary pointer-events-none" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
                  )}
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5 relative">
                <Label htmlFor="password" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Password</Label>
                <div className="relative flex items-center">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    placeholder="At least 8 characters"
                    value={form.password}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="h-12 pr-10 bg-transparent transition-all border-border focus:border-transparent focus:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 p-1 text-muted-foreground hover:text-foreground transition-colors outline-none rounded-md"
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
                  {focusedField === 'password' && (
                    <motion.div layoutId="focusRing" className="absolute inset-0 rounded-md border-2 border-primary pointer-events-none" transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />
                  )}
                </div>
              </div>

            </motion.div>

            {/* Terms and Error */}
            <motion.div variants={itemFade} className="space-y-4">
              <div className="flex items-start gap-3">
                <Checkbox 
                  id="terms" 
                  checked={agreed} 
                  onCheckedChange={(v) => setAgreed(v === true)} 
                  required 
                  className="mt-1"
                />
                <Label htmlFor="terms" className="cursor-pointer font-normal text-muted-foreground leading-relaxed">
                  I agree to the{' '}
                  <a href="#" className="font-medium text-foreground hover:text-primary transition-colors hover:underline">Terms of Service</a>
                  {' '}and{' '}
                  <a href="#" className="font-medium text-foreground hover:text-primary transition-colors hover:underline">Privacy Policy</a>.
                </Label>
              </div>

              {/* Inline Error Banner */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -10, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20" aria-live="polite">
                      <AlertCircle className="size-4 shrink-0" />
                      <p>{error}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit Button with Morphing States */}
              <motion.button
                type="submit"
                disabled={formStatus === 'loading' || formStatus === 'success' || !agreed}
                whileHover={agreed ? { scale: 1.02 } : {}}
                whileTap={agreed ? { scale: 0.98 } : {}}
                className={`relative flex w-full h-12 items-center justify-center overflow-hidden rounded-xl font-sans text-sm font-semibold text-primary-foreground shadow-lg transition-all ${
                  !agreed ? 'bg-muted text-muted-foreground shadow-none' : 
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
                      Create account
                      <ArrowRight className="size-4" />
                    </motion.div>
                  )}
                  {formStatus === 'loading' && (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <Loader2 className="size-5 animate-spin" />
                    </motion.div>
                  )}
                  {formStatus === 'success' && (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', bounce: 0.5 }}
                      className="flex items-center gap-2"
                    >
                      <CheckCircle2 className="size-5" />
                      Welcome to Zoheaca
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </motion.div>

            {/* Social Auth */}
            <motion.div variants={itemFade} className="pt-2">
              <div className="relative mb-6 text-center">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-background px-4 text-xs uppercase tracking-wider text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background hover:bg-muted transition-colors font-medium text-sm">
                  <GoogleIcon className="size-4" />
                  Google
                </button>
                <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background hover:bg-muted transition-colors font-medium text-sm">
                  <Apple className="size-4" />
                  Apple
                </button>
              </div>
            </motion.div>

          </form>
        </motion.div>
      </div>
    </div>
  );
}
