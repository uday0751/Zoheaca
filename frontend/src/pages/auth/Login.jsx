import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Apple, Loader2, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck, Mail, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { login } from '../../features/auth/authSlice';
import Logo from '../../components/ui/Logo';
import GoogleIcon from '../../components/GoogleIcon';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '../../components/PasswordInput';
import AuthLayout from '../../components/layout/AuthLayout';
import { Star, Users } from 'lucide-react';

// Floating Card for Login

const TEST_CREDENTIALS = [
  { role: 'Patient', email: 'patient@zoheaca.com', password: 'Patient@123' },
  { role: 'Hospital', email: 'hospital@zoheaca.com', password: 'Hospital@123' },
  { role: 'Staff', email: 'staff@zoheaca.com', password: 'Staff@123' },
  { role: 'Doctor', email: 'doctor@zoheaca.com', password: 'Doctor@123' },
  { role: 'Admin', email: 'admin@zoheaca.com', password: 'Admin@123' },
];
const LoginFloatingCard = (
  <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-xl shadow-2xl w-64">
    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-brand-mint opacity-80"></div>
    <div className="flex items-center gap-3 mb-2">
      <div className="flex -space-x-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`size-8 rounded-full border-2 border-brand-lake bg-primary/20 flex items-center justify-center`}>
            <Users className="size-4 text-white" />
          </div>
        ))}
      </div>
      <div className="flex gap-0.5 text-brand-mint">
        <Star className="size-3 fill-current" />
        <Star className="size-3 fill-current" />
        <Star className="size-3 fill-current" />
        <Star className="size-3 fill-current" />
        <Star className="size-3 fill-current" />
      </div>
    </div>
    <h4 className="font-sans text-sm font-bold text-white tracking-wide mt-2">Trusted by 10,000+</h4>
    <p className="text-xs font-medium text-white/70">Healthcare professionals globally</p>
  </div>
);

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [formStatus, setFormStatus] = useState('idle'); // idle, loading, success
  const [showTestCreds, setShowTestCreds] = useState(false);
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { error } = useSelector((state) => state.auth);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('loading');
    
    setTimeout(async () => {
      const result = await dispatch(login(form));
      if (login.fulfilled.match(result)) {
        setFormStatus('success');
        setTimeout(() => {
          navigate(`/${result.payload.user.role}`);
        }, 800);
      } else {
        setFormStatus('idle');
      }
    }, 600);
  };

  const handlePrefill = (cred) => {
    setForm({ email: cred.email, password: cred.password });
    setShowTestCreds(false);
  };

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

  return (
    <AuthLayout
      imageSrc="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=2070&auto=format&fit=crop"
      imageAlt="Doctor consulting with a patient"
      headline={<>Welcome back to <br/> Zoheaca.</>}
      subheadline="Trusted by 10,000+ doctors and hospitals worldwide to securely manage patient care."
      floatingCard={LoginFloatingCard}
    >
      <motion.div
        variants={formStagger}
        initial="hidden"
        animate="visible"
        className="w-full"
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
            <motion.div variants={itemFade} className="space-y-6">
              
              {/* Email Field */}
              <Input
                id="email"
                type="email"
                required
                label="Email Address"
                icon={Mail}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />

              {/* Password Field */}
              <div className="space-y-2">
                <PasswordInput
                  id="password"
                  required
                  label="Password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <div className="flex justify-end">
                  <a href="#" className="text-xs font-medium text-primary hover:underline underline-offset-4 transition-all">
                    Forgot password?
                  </a>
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
              
              <div className="flex items-center justify-center gap-1.5 mt-4 text-muted-foreground">
                <Lock className="size-3" />
                <span className="text-[10px] uppercase tracking-wider font-medium">Your health data is encrypted and private</span>
              </div>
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
    </AuthLayout>
  );
}
