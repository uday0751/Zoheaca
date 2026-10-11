import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutAsync } from '../../features/auth/authSlice';
import { Menu, X, Calendar, ChevronRight, User, LogOut, LayoutDashboard, ShieldCheck } from 'lucide-react';
import MoreDropdown from './MoreDropdown';
import SignInDropdown from './SignInDropdown';
import ZoheacaLogo from '../brand/ZoheacaLogo';

export default function PatientNavbar({ activePage = '', onBookAppointment, theme = 'green' }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Existing auth source of truth
  const { user, token } = useSelector((state) => state.auth);
  const isAuthenticated = Boolean(user && token);

  const handleMobileLogout = () => {
    setMobileMenuOpen(false);
    dispatch(logoutAsync());
    navigate('/login');
  };

  const isGreen = theme === 'green';
  const isBlue = theme === 'blue';

  const handleBookClick = () => {
    if (onBookAppointment) {
      onBookAppointment();
    } else {
      navigate('/find-doctors');
    }
  };

  const navLinks = [
    { key: 'find-doctors', label: 'Find Doctors', path: '/find-doctors' },
    { key: 'hospitals', label: 'Hospitals', path: '/hospitals' },
    { key: 'lab-tests', label: 'Lab Tests', path: '/lab-tests' },
    { key: 'health-records', label: 'Health Records', path: '/health-records' },
  ];

  const moreKeys = [
    'more', 'health-packages', 'family-healthcare', 'ai-health-assistant',
    'appointments', 'my-appointments', 'payments', 'payments-and-billing',
    'billing', 'help-center', 'help', 'contact', 'contact-us',
    'emergency', 'emergency-help', 'reviews', 'patient-reviews',
    'about', 'careers', 'blog', 'partner'
  ];
  const isMoreActive = moreKeys.includes(activePage);

  return (
    <header
      className={`sticky top-0 z-50 w-full backdrop-blur-md border-b transition-colors duration-300 ${
        isGreen
          ? 'bg-gradient-to-r from-[#0C8F68] via-[#0FA87A] to-[#0A7D5B] text-white border-emerald-600/50 shadow-md'
          : isBlue
          ? 'bg-white/95 text-slate-800 border-slate-200/80 shadow-[0_4px_20px_rgba(51,71,232,0.06)]'
          : 'bg-white/95 text-slate-800 border-slate-200 shadow-2xs'
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

        {/* Left: Brand Logo & Tagline */}
        <ZoheacaLogo
          to="/"
          size="md"
          textColor={isGreen ? 'text-white' : 'text-slate-900'}
          tagline={true}
          taglineColor={isGreen ? 'text-emerald-100' : 'text-slate-500'}
        />

        {/* Center: Main Navigation Links */}
        <nav
          className={`hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium ${
            isGreen ? 'text-emerald-50' : 'text-slate-700'
          }`}
        >
          {navLinks.map((link) => {
            const isActive = activePage === link.key;
            return (
              <Link
                key={link.key}
                to={link.path}
                className={`relative py-1 transition-colors ${
                  isActive
                    ? isGreen
                      ? 'text-white font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-[2.5px] after:bg-white after:rounded-full shadow-2xs'
                      : isBlue
                      ? 'text-[#3347E8] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#3347E8] after:rounded-full'
                      : 'text-[#0FA87A] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-[2.5px] after:bg-[#0FA87A] after:rounded-full'
                    : isGreen
                    ? 'text-emerald-100 hover:text-white'
                    : isBlue
                    ? 'text-slate-600 hover:text-[#3347E8]'
                    : 'text-slate-600 hover:text-[#0FA87A]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <MoreDropdown isDarkNav={isGreen} isActive={isMoreActive} />
        </nav>

        {/* Right: Book Appointment Button & Mobile Toggle */}
        <div className="flex items-center gap-3">
          <SignInDropdown isDarkNav={isGreen} />
          <button
            type="button"
            onClick={handleBookClick}
            className={`font-bold text-xs sm:text-sm rounded-full px-4 sm:px-5 py-2 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 ${
              isGreen
                ? 'bg-white text-[#0FA87A] hover:bg-emerald-50 shadow-emerald-950/20'
                : isBlue
                ? 'bg-[#3347E8] hover:bg-[#263ac7] text-white shadow-[0_6px_20px_rgba(51,71,232,0.35)]'
                : 'bg-[#0FA87A] hover:bg-[#0c8e66] text-white shadow-[#0FA87A]/25'
            }`}
          >
            <Calendar className={`w-3.5 h-3.5 ${isGreen ? 'text-[#0FA87A]' : ''}`} />
            <span>Book Appointment</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden p-2 rounded-lg transition cursor-pointer ${
              isGreen ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'
            }`}
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-slate-200 px-6 py-4 flex flex-col gap-2 text-sm text-left shadow-lg animate-in slide-in-from-top-2">
          {/* Mobile Authenticated User Status or Sign In Link */}
          {isAuthenticated && user ? (
            <div className="mb-2 space-y-2">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs">
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                    <p className="text-[10px] text-emerald-700 capitalize font-medium">{user.role} Account</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleMobileLogout}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>

              <Link
                to={
                  user.role === 'doctor'
                    ? '/doctor'
                    : user.role === 'hospital' || user.role === 'staff'
                    ? '/hospital'
                    : user.role === 'admin'
                    ? '/admin'
                    : '/patient/dashboard'
                }
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-xl bg-emerald-600 text-white font-semibold text-xs flex items-center justify-between shadow-xs"
              >
                <span className="flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  Go to {user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : ''} Dashboard
                </span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="p-3 mb-2 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Portal Access</span>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/patient/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 px-2.5 rounded-lg bg-emerald-50 text-[#0FA87A] font-semibold text-xs border border-emerald-200/80 hover:bg-emerald-100"
                >
                  Patient Login
                </Link>
                <Link
                  to="/doctor/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 px-2.5 rounded-lg bg-blue-50 text-blue-700 font-semibold text-xs border border-blue-200/80 hover:bg-blue-100"
                >
                  Doctor Login
                </Link>
              </div>
            </div>
          )}

          {navLinks.map((link) => {
            const isActive = activePage === link.key;
            return (
              <Link
                key={link.key}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`py-2 border-b border-slate-100 flex items-center justify-between transition-colors ${
                  isActive ? 'text-[#0FA87A] font-bold' : 'text-slate-700 hover:text-[#0FA87A]'
                }`}
              >
                <span>{link.label}</span>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </Link>
            );
          })}

          <div className="pt-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            More Services
          </div>
          <Link
            to="/health-packages"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 text-slate-600 hover:text-[#0FA87A] flex items-center justify-between"
          >
            <span>Health Packages</span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </Link>
          <Link
            to="/family-healthcare"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 text-slate-600 hover:text-[#0FA87A] flex items-center justify-between"
          >
            <span>Family Healthcare</span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </Link>
          <Link
            to="/ai-health-assistant"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 text-slate-600 hover:text-[#0FA87A] flex items-center justify-between"
          >
            <span>AI Health Assistant</span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </Link>
          <Link
            to="/patient/appointments"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 text-slate-600 hover:text-[#0FA87A] flex items-center justify-between"
          >
            <span>My Appointments</span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </Link>
          <Link
            to="/patient/billing"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 text-slate-600 hover:text-[#0FA87A] flex items-center justify-between"
          >
            <span>Payments & Billing</span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </Link>
          <Link
            to="/help-center"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 text-slate-600 hover:text-[#0FA87A] flex items-center justify-between"
          >
            <span>Help Center</span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 text-slate-600 hover:text-[#0FA87A] flex items-center justify-between"
          >
            <span>Contact Us</span>
            <ChevronRight className="w-4 h-4 opacity-40" />
          </Link>
        </div>
      )}
    </header>
  );
}
