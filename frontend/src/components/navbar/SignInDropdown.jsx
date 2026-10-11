import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutAsync } from '../../features/auth/authSlice';
import {
  User,
  Stethoscope,
  Building2,
  Settings,
  ChevronDown,
  ChevronRight,
  UserPlus,
  ArrowRight,
  LogOut,
  LayoutDashboard,
  Calendar,
  FolderHeart,
  Pill,
  FlaskConical,
  Users,
  ShieldCheck,
  Activity,
} from 'lucide-react';

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'U'
  );
}

const AUTH_MENUS = {
  patient: {
    badge: 'Patient Account',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: User,
    iconColor: 'text-[#0FA87A]',
    avatarBg: 'bg-gradient-to-br from-[#0FA87A] to-teal-600 text-white',
    dashboardPath: '/patient/dashboard',
    items: [
      { label: 'Patient Dashboard', path: '/patient/dashboard', icon: LayoutDashboard },
      { label: 'Health Records', path: '/patient/health-records', icon: FolderHeart },
      { label: 'My Appointments', path: '/patient/appointments', icon: Calendar },
      { label: 'Prescriptions', path: '/patient/prescriptions', icon: Pill },
      { label: 'Lab Reports', path: '/patient/lab-reports', icon: FlaskConical },
      { label: 'Settings & Profile', path: '/patient/settings', icon: Settings },
    ],
  },
  doctor: {
    badge: 'Doctor Account',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Stethoscope,
    iconColor: 'text-blue-600',
    avatarBg: 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white',
    dashboardPath: '/doctor',
    items: [
      { label: 'Doctor Dashboard', path: '/doctor', icon: LayoutDashboard },
      { label: 'Appointments', path: '/doctor/appointments', icon: Calendar },
      { label: 'My Patients', path: '/doctor/patients', icon: Users },
      { label: 'Profile & Settings', path: '/doctor/profile', icon: Settings },
    ],
  },
  hospital: {
    badge: 'Hospital / Clinic',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Building2,
    iconColor: 'text-[#0FA87A]',
    avatarBg: 'bg-gradient-to-br from-[#0FA87A] to-slate-700 text-white',
    dashboardPath: '/hospital',
    items: [
      { label: 'Hospital Dashboard', path: '/hospital', icon: Building2 },
      { label: 'Appointments', path: '/hospital/appointments', icon: Calendar },
      { label: 'Staff Management', path: '/hospital/staff', icon: Users },
      { label: 'Hospital Settings', path: '/hospital/settings', icon: Settings },
    ],
  },
  staff: {
    badge: 'Hospital Staff',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Building2,
    iconColor: 'text-[#0FA87A]',
    avatarBg: 'bg-gradient-to-br from-[#0FA87A] to-slate-700 text-white',
    dashboardPath: '/hospital',
    items: [
      { label: 'Hospital Dashboard', path: '/hospital', icon: Building2 },
      { label: 'Appointments', path: '/hospital/appointments', icon: Calendar },
      { label: 'Hospital Settings', path: '/hospital/settings', icon: Settings },
    ],
  },
  admin: {
    badge: 'Administrator',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: ShieldCheck,
    iconColor: 'text-amber-600',
    avatarBg: 'bg-gradient-to-br from-amber-600 to-orange-700 text-white',
    dashboardPath: '/admin',
    items: [
      { label: 'Admin Dashboard', path: '/admin', icon: LayoutDashboard },
      { label: 'Activity Centre', path: '/admin/activity', icon: Activity },
      { label: 'User Directory', path: '/admin/users', icon: Users },
      { label: 'System Settings', path: '/admin/settings', icon: Settings },
    ],
  },
};

export default function SignInDropdown({ isDarkNav = false, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Existing auth source of truth
  const { user, token, status } = useSelector((state) => state.auth);
  const isAuthenticated = Boolean(user && token);
  const authLoading = status === 'loading';

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleNavigate = (path) => {
    setIsOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setIsOpen(false);
    dispatch(logoutAsync());
    navigate('/login');
  };

  // ── Auth Loading State Skeleton (Avoids flashing "Sign In" during state hydration) ──
  if (authLoading) {
    return (
      <div
        className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full border animate-pulse select-none ${
          isDarkNav ? 'bg-white/10 border-white/20' : 'bg-slate-100 border-slate-200'
        } ${className}`}
      >
        <div className="w-4 h-4 rounded-full bg-slate-300/60" />
        <div className="w-14 h-3.5 rounded bg-slate-300/60" />
      </div>
    );
  }

  // ── AUTHENTICATED USER DROPDOWN ──
  if (isAuthenticated && user) {
    const roleConfig = AUTH_MENUS[user.role] || AUTH_MENUS.patient;
    const RoleIcon = roleConfig.icon;
    const initials = getInitials(user.name);
    const displayName = user.name || 'My Account';

    return (
      <div className={`relative inline-flex items-center ${className}`} ref={dropdownRef}>
        {/* Authenticated Account Button */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full font-semibold text-xs sm:text-sm border transition-all cursor-pointer select-none active:scale-95 ${
            isOpen
              ? isDarkNav
                ? 'bg-white text-[#0FA87A] border-white shadow-md'
                : 'bg-emerald-50 text-[#0FA87A] border-[#0FA87A] shadow-xs'
              : isDarkNav
              ? 'bg-white/15 text-white border-white/30 hover:bg-white/25 shadow-xs backdrop-blur-xs'
              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-2xs'
          }`}
          aria-haspopup="true"
          aria-expanded={isOpen}
        >
          {/* Avatar circle */}
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold shadow-2xs ${
              isDarkNav && !isOpen ? 'bg-white text-[#0FA87A]' : roleConfig.avatarBg
            }`}
          >
            {initials}
          </span>
          <span className="truncate max-w-[100px] sm:max-w-[140px] text-left">{displayName}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
              isDarkNav && !isOpen ? 'text-emerald-100' : 'text-slate-500'
            } ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {/* Authenticated Dropdown Panel */}
        {isOpen && (
          <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl shadow-slate-300/60 border border-slate-100 p-2 z-50 text-left animate-in fade-in slide-in-from-top-2 duration-150">
            {/* User Identity Header */}
            <div className="flex items-center gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100/80 mb-1.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-xs ${roleConfig.avatarBg}`}
              >
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 truncate leading-tight">{user.name}</p>
                <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
                <span
                  className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${roleConfig.badgeClass}`}
                >
                  <RoleIcon className="w-2.5 h-2.5" />
                  {roleConfig.badge}
                </span>
              </div>
            </div>

            {/* Role-Specific Navigation Options */}
            <div className="flex flex-col gap-0.5">
              {roleConfig.items.map((item) => {
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavigate(item.path)}
                    className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-emerald-50/60 transition-colors text-left w-full cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-emerald-100 group-hover:text-[#0FA87A] text-slate-600 flex items-center justify-center shrink-0 transition-colors">
                        <ItemIcon className="w-4 h-4" />
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-slate-700 group-hover:text-slate-900">
                        {item.label}
                      </span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform group-hover:translate-x-0.5 shrink-0" />
                  </button>
                );
              })}
            </div>

            <div className="my-1.5 border-t border-slate-100" />

            {/* Sign Out Action Button */}
            <button
              type="button"
              onClick={handleLogout}
              className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-rose-50/80 transition-colors text-left w-full cursor-pointer text-rose-600 hover:text-rose-700"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 group-hover:bg-rose-100 transition-colors">
                  <LogOut className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold leading-tight">Sign Out</div>
                  <div className="text-[11px] text-slate-400 leading-normal">
                    End current authenticated session
                  </div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-rose-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // ── UNAUTHENTICATED STATE: PORTAL SIGN IN DROPDOWN ──
  const portalOptions = [
    {
      id: 'patient',
      title: 'Patient Portal',
      subtitle: 'Book appointments, view records',
      path: '/patient/login',
      icon: User,
      iconBg: 'bg-emerald-50 text-[#0FA87A] group-hover:bg-[#0FA87A] group-hover:text-white',
      accentHover: 'hover:bg-emerald-50/50',
    },
    {
      id: 'doctor',
      title: 'Doctor Portal',
      subtitle: 'Manage patients, consultations',
      path: '/doctor/login',
      icon: Stethoscope,
      iconBg: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
      accentHover: 'hover:bg-blue-50/50',
    },
    {
      id: 'hospital',
      title: 'Hospital / Clinic Portal',
      subtitle: 'Manage staff, appointments',
      path: '/hospital/login',
      icon: Building2,
      iconBg: 'bg-emerald-50 text-[#0FA87A] group-hover:bg-[#0FA87A] group-hover:text-white',
      accentHover: 'hover:bg-emerald-50/50',
    },
    {
      id: 'admin',
      title: 'Admin Portal',
      subtitle: 'Platform administration',
      path: '/admin/login',
      icon: Settings,
      iconBg: 'bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
      accentHover: 'hover:bg-amber-50/50',
    },
  ];

  return (
    <div className={`relative inline-flex items-center ${className}`} ref={dropdownRef}>
      {/* Sign In Trigger Button matching UI Reference */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full font-semibold text-xs sm:text-sm border transition-all cursor-pointer select-none active:scale-95 ${
          isOpen
            ? 'bg-emerald-50 text-[#0FA87A] border-[#0FA87A] shadow-xs'
            : isDarkNav
            ? 'bg-white text-[#0FA87A] border-white/80 hover:bg-emerald-50 shadow-xs'
            : 'bg-white text-[#0FA87A] border-[#0FA87A]/40 hover:border-[#0FA87A] hover:bg-emerald-50/50 shadow-xs'
        }`}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0FA87A]" />
        <span>Sign In</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 text-[#0FA87A] ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu Panel */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl shadow-slate-300/60 border border-slate-100 p-2 z-50 text-left animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col gap-1">
            {portalOptions.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleNavigate(opt.path)}
                  className={`group flex items-center justify-between p-2.5 rounded-xl transition-all text-left w-full cursor-pointer ${opt.accentHover}`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-150 ${opt.iconBg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-800 group-hover:text-slate-900 leading-tight">
                        {opt.title}
                      </div>
                      <div className="text-xs text-slate-500 group-hover:text-slate-600 leading-normal">
                        {opt.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 transition-transform group-hover:translate-x-0.5 shrink-0 ml-2" />
                </button>
              );
            })}
          </div>

          <div className="my-1.5 border-t border-slate-100" />

          {/* Footer Item: Don't have an account? Create a new account -> */}
          <button
            type="button"
            onClick={() => handleNavigate('/signup')}
            className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-emerald-50/40 transition-all text-left w-full cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-[#0FA87A] flex items-center justify-center shrink-0 transition-colors">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium leading-tight">
                  Don't have an account?
                </div>
                <div className="text-xs font-bold text-[#0FA87A] group-hover:text-[#0c8e66] flex items-center gap-1 mt-0.5">
                  <span>Create a new account</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
