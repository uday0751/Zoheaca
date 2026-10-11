import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  UserCheck,
  Zap,
} from 'lucide-react';
import AuthPortalLayout from '../../components/auth/AuthPortalLayout';
import { login, logoutAsync } from '../../features/auth/authSlice';

export default function PatientLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [roleMismatch, setRoleMismatch] = useState(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleDemoFill = () => {
    setEmail('patient@zoheaca.com');
    setPassword('Patient@123');
    setError(null);
    setRoleMismatch(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setRoleMismatch(null);

    if (!email.trim()) {
      setError('Email address is required');
      return;
    }
    if (!password) {
      setError('Password is required');
      return;
    }

    setLoading(true);
    try {
      const result = await dispatch(login({ email: email.trim().toLowerCase(), password }));
      if (login.fulfilled.match(result)) {
        const user = result.payload.user;
        // Role mismatch security enforcement
        if (user.role !== 'patient') {
          dispatch(logoutAsync());
          setRoleMismatch({
            detectedRole: user.role,
            message: `This account is registered as a "${user.role.toUpperCase()}". To maintain role security, please use the ${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Portal.`,
            redirectPath: `/${user.role}/login`,
          });
          return;
        }
        navigate('/patient/dashboard');
      } else {
        setError(result.payload || 'Invalid email or password. Please try again.');
      }
    } catch (err) {
      setError(err?.message || 'Login failed. Please verify server connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPortalLayout
      portal="patient"
      badgeText="PATIENT ACCESS"
      title="Welcome to Patient Portal"
      subtitle="Sign in to book doctor appointments, view consultation history, access lab reports, and manage family healthcare."
      benefits={[
        'Instant appointment booking with verified medical specialists',
        '24/7 access to your clinical documents and test results',
        'Direct consultation notes and prescriptions from your doctor',
        'Complete privacy protected by medical-grade data isolation',
      ]}
      heroImage="/patient-priya-sharma.jpg"
    >
      <div className="space-y-6 text-left">
        {/* Card Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                Patient Sign In
              </h2>
              <p className="text-xs text-slate-500">
                Enter your credentials to access your account
              </p>
            </div>
          </div>

          {/* Quick Demo Fill Button */}
          <button
            type="button"
            onClick={handleDemoFill}
            className="flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            title="Fill pre-seeded demo patient credentials"
          >
            <Zap className="w-3 h-3 text-blue-600" />
            <span>Demo Fill</span>
          </button>
        </div>

        {/* Role Mismatch Error Notice */}
        {roleMismatch && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-amber-800">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Portal Role Mismatch</span>
            </div>
            <p className="text-amber-800 leading-relaxed">{roleMismatch.message}</p>
            <div className="pt-1">
              <Link
                to={roleMismatch.redirectPath}
                className="inline-flex items-center gap-1 font-bold text-xs text-amber-900 underline hover:text-amber-950"
              >
                Go to {roleMismatch.detectedRole.toUpperCase()} Login &rarr;
              </Link>
            </div>
          </div>
        )}

        {/* General Error */}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                placeholder="patient@zoheaca.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Password
              </label>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Sign In CTA */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In to Patient Portal</span>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="pt-2 text-center border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Don't have a patient account?{' '}
            <Link to="/patient/signup" className="font-bold text-blue-600 hover:underline">
              Create a new account &rarr;
            </Link>
          </p>
        </div>
      </div>
    </AuthPortalLayout>
  );
}
