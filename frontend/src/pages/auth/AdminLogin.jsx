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
  Settings,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import AuthPortalLayout from '../../components/auth/AuthPortalLayout';
import { login, logoutAsync } from '../../features/auth/authSlice';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [roleMismatch, setRoleMismatch] = useState(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleDemoFill = () => {
    setEmail('admin@zoheaca.com');
    setPassword('Admin@123');
    setError(null);
    setRoleMismatch(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setRoleMismatch(null);

    if (!email.trim()) {
      setError('Admin email address is required');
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
        // Strictly enforce admin role
        if (user.role !== 'admin') {
          dispatch(logoutAsync());
          setRoleMismatch({
            detectedRole: user.role,
            message: `Unauthorized portal access: The authenticated account has the role "${user.role.toUpperCase()}". The Admin Control Center is strictly restricted to system administrators.`,
            redirectPath: `/${user.role}/login`,
          });
          return;
        }
        navigate('/admin');
      } else {
        setError(result.payload || 'Invalid administrator credentials.');
      }
    } catch (err) {
      setError(err?.message || 'Login failed. Please verify server connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPortalLayout
      portal="admin"
      badgeText="PLATFORM ADMINISTRATION"
      title="Admin Access Platform Administration"
      subtitle="Authorized control center for system governance, clinical verification, platform security, and audit oversight."
      benefits={[
        'Manage users and organizations across the entire platform',
        'Monitor platform activity, security events, and audit logs',
        'Handle clinical verifications for doctors and facilities',
        'Access system-wide analytics, financial reports, and metrics',
        'Configure platform settings, feature flags, and CMS content',
      ]}
      heroImage={
        <div className="w-full py-8 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 rounded-3xl bg-amber-100/80 border border-amber-200 text-amber-600 flex items-center justify-center shadow-inner mb-3">
            <ShieldCheck className="w-10 h-10" />
          </div>
          <span className="text-xs font-bold text-amber-800 uppercase tracking-widest">
            Restricted System Boundary
          </span>
          <span className="text-[11px] text-amber-700 mt-1 max-w-xs">
            All administrative actions are cryptographically signed and recorded in PostgreSQL audit logs.
          </span>
        </div>
      }
    >
      <div className="space-y-6 text-left">
        {/* Card Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                Admin Sign In
              </h2>
              <p className="text-xs text-slate-500">
                Platform administration & governance
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDemoFill}
            className="flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            title="Fill pre-seeded demo admin credentials"
          >
            <Zap className="w-3 h-3 text-amber-600" />
            <span>Demo Fill</span>
          </button>
        </div>

        {/* Security / No Public Registration Notice */}
        <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3 text-xs text-amber-900 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Security Notice:</strong> Administrative accounts are provisioned exclusively through authorized platform controls. Public administrative registration is disabled.
          </p>
        </div>

        {/* Role Mismatch Notice */}
        {roleMismatch && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs space-y-2 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Unauthorized Portal Access</span>
            </div>
            <p className="text-red-800 leading-relaxed">{roleMismatch.message}</p>
            <div className="pt-1">
              <Link
                to={roleMismatch.redirectPath}
                className="inline-flex items-center gap-1 font-bold text-xs text-red-900 underline hover:text-red-950"
              >
                Go to {roleMismatch.detectedRole.toUpperCase()} Portal &rarr;
              </Link>
            </div>
          </div>
        )}

        {/* Error */}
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
              Administrator Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                placeholder="admin@zoheaca.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-100 transition-all"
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
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-100 transition-all"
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

          {/* CTA */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-500/20 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Administrator...</span>
              </>
            ) : (
              <span>Sign In to Admin Portal</span>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="pt-2 text-center border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Looking for patient care or doctor portals?{' '}
            <Link to="/" className="font-bold text-amber-700 hover:underline">
              Return to Zoheaca Home &rarr;
            </Link>
          </p>
        </div>
      </div>
    </AuthPortalLayout>
  );
}
