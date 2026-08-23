import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Apple, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { login } from '../../features/auth/authSlice';
import Logo from '../../components/ui/Logo';
import GoogleIcon from '../../components/GoogleIcon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const TEST_CREDENTIALS = [
  { role: 'Patient', email: 'patient@zoheaca.com', password: 'Patient@123' },
  { role: 'Hospital', email: 'hospital@zoheaca.com', password: 'Hospital@123' },
  { role: 'Staff', email: 'staff@zoheaca.com', password: 'Staff@123' },
  { role: 'Doctor', email: 'doctor@zoheaca.com', password: 'Doctor@123' },
  { role: 'Admin', email: 'admin@zoheaca.com', password: 'Admin@123' },
];

export default function Login() {
  const containerRef = useRef(null);
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [formStatus, setFormStatus] = useState('idle'); // idle, loading, success
  const [showTestCreds, setShowTestCreds] = useState(false);
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { error } = useSelector((state) => state.auth);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // GSAP Choreography for the visual panel
  useEffect(() => {
    if (prefersReducedMotion) return;
    
    let ctx = gsap.context(() => {
      const tl = gsap.timeline();
      
      // Image scale & fade in
      tl.fromTo('.visual-image', 
        { scale: 1.05, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1.5, ease: 'power2.out' }
      );
      
      // Overlays and text stagger
      tl.fromTo('.visual-overlay',
        { opacity: 0 },
        { opacity: 1, duration: 1, ease: 'power2.inOut' },
        "-=1"
      );
      
      tl.fromTo('.visual-text',
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.15, ease: 'power3.out' },
        "-=0.5"
      );
    }, containerRef);
    
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('loading');
    
    // Simulate slight delay for premium feel
    setTimeout(async () => {
      const result = await dispatch(login(form));
      if (login.fulfilled.match(result)) {
        setFormStatus('success');
        setTimeout(() => {
          navigate(`/${result.payload.user.role}`);
        }, 800); // Shorter wait for login success morph
      } else {
        setFormStatus('idle');
      }
    }, 600);
  };

  // Pre-fill test credentials
  const handlePrefill = (cred) => {
    setForm({ email: cred.email, password: cred.password });
    setShowTestCreds(false);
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
      <div className="relative hidden lg:flex lg:w-[55%] flex-col p-6 h-screen">
        <div className="relative flex h-full w-full overflow-hidden rounded-[2rem] bg-card border border-border shadow-2xl">
          
          {/* Doctor Image */}
          <div className="absolute inset-0 z-0 bg-brand-parchment">
            <img 
              src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop" 
              alt="Doctor consulting with a patient" 
              className="visual-image h-full w-full object-cover object-[center_20%]"
            />
          </div>
          
          {/* Warm Duotone Overlays */}
          <div className="visual-overlay absolute inset-0 z-10 bg-gradient-to-tr from-brand-lake/80 via-primary/30 to-transparent mix-blend-multiply"></div>
          <div className="visual-overlay absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80"></div>
          
          <div className="relative z-20 flex h-full flex-col justify-between p-12">
            <Logo className="visual-text [&_span]:text-white" />
            
            <div className="max-w-xl text-left">
              <div className="visual-text mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-white backdrop-blur-md">
                <ShieldCheck className="size-4" />
                Secure Portal
              </div>
              <h2 className="visual-text font-serif text-5xl font-medium tracking-tight text-white drop-shadow-md">
                Welcome back to <br/> Zoheaca.
              </h2>
              <p className="visual-text mt-6 font-sans text-lg text-white/90 drop-shadow-sm max-w-md">
                Trusted by 10,000+ doctors and hospitals worldwide to securely manage patient care.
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
          <motion.div variants={itemFade} className="mb-10">
            <h1 className="font-serif text-3xl font-medium text-foreground">Sign in to your account</h1>
            <p className="mt-2 font-sans text-muted-foreground">
              New here?{' '}
              <Link to="/register" className="font-medium text-primary hover:underline underline-offset-4 transition-all">
                Create an account
              </Link>
            </p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Form Fields Stack */}
            <motion.div variants={itemFade} className="space-y-5">
              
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Password</Label>
                  <a href="#" className="text-sm font-medium text-primary hover:underline underline-offset-4 transition-all">
                    Forgot password?
                  </a>
                </div>
                <div className="relative flex items-center">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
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

            {/* Error and Submit */}
            <motion.div variants={itemFade} className="space-y-4 pt-2">
              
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
                      <p>{error === 'Invalid credentials' ? "That email and password don't match." : error}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit Button with Morphing States */}
              <motion.button
                type="submit"
                disabled={formStatus === 'loading' || formStatus === 'success'}
                whileHover={formStatus === 'idle' ? { scale: 1.02 } : {}}
                whileTap={formStatus === 'idle' ? { scale: 0.98 } : {}}
                className={`relative flex w-full h-12 items-center justify-center overflow-hidden rounded-xl font-sans text-sm font-semibold text-primary-foreground shadow-lg transition-all ${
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
                      Log in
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
                      Redirecting...
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </motion.div>

            {/* Social Auth */}
            <motion.div variants={itemFade} className="pt-4">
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

          {/* Developer Test Credentials Overlay */}
          <motion.div variants={itemFade} className="mt-12 text-center">
            <button 
              onClick={() => setShowTestCreds(!showTestCreds)}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
            >
              Developer: Auto-fill test credentials
            </button>
            
            <AnimatePresence>
              {showTestCreds && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-12 left-1/2 -translate-x-1/2 w-72 rounded-xl border border-border bg-card p-4 shadow-xl z-50 backdrop-blur-md"
                >
                  <p className="mb-3 text-xs font-semibold text-foreground text-left">Select Role to Login:</p>
                  <div className="flex flex-col gap-2">
                    {TEST_CREDENTIALS.map((cred) => (
                      <button
                        key={cred.role}
                        onClick={() => handlePrefill(cred)}
                        className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-xs hover:bg-muted transition-colors"
                      >
                        <span className="font-medium text-foreground">{cred.role}</span>
                        <span className="text-muted-foreground">{cred.email}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

        </motion.div>
      </div>
    </div>
  );
}
