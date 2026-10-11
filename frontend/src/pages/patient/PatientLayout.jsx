import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutAsync } from '../../features/auth/authSlice';
import NotificationBell from '../../components/NotificationBell';
import ZoheacaLogo from '../../components/brand/ZoheacaLogo';
import {
  LayoutDashboard,
  Calendar,
  FolderHeart,
  Pill,
  FlaskConical,
  Stethoscope,
  Users,
  CreditCard,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Bell,
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { path: '/patient/appointments', label: 'My Appointments', icon: Calendar },
  { path: '/patient/health-records', label: 'Health Records', icon: FolderHeart },
  { path: '/patient/prescriptions', label: 'Prescriptions', icon: Pill },
  { path: '/patient/lab-reports', label: 'Lab Reports', icon: FlaskConical },
  { path: '/patient/doctors', label: 'Doctors', icon: Stethoscope },
  { path: '/patient/family-healthcare', label: 'Family / Dependents', icon: Users },
  { path: '/patient/billing', label: 'Payments & Billing', icon: CreditCard },
  { path: '/patient/settings', label: 'Settings', icon: Settings },
];

const FOOTER_ITEMS = [
  { path: '/patient/notifications', label: 'Notifications', icon: Bell },
  { path: '/patient/help-center', label: 'Help & Support', icon: HelpCircle },
];

function navLinkClass({ isActive }) {
  return [
    'group flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
    isActive
      ? 'bg-emerald-50 text-emerald-700 font-semibold shadow-2xs border-r-4 border-emerald-600'
      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
  ].join(' ');
}

export default function PatientLayout({ children }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    dispatch(logoutAsync());
    navigate('/login');
  };

  const patientInitials = (user?.name || 'Patient')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'PT';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation (Desktop Fixed & Mobile Drawer) */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r border-slate-200/80 bg-white transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-2.5">
            <ZoheacaLogo to="/patient/dashboard" size="md" />
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              Patient Portal
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Patient Quick Glance Card */}
        <div className="p-4">
          <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-emerald-50/70 to-teal-50/40 p-3.5 border border-emerald-100/80 shadow-2xs">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-bold text-white shadow-xs">
              {patientInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">{user?.name || 'Patient'}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-medium text-emerald-700">Verified Patient</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Medical & Services
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass({ isActive })}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 transition-colors ${
                    isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-emerald-600'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer Support & Logout */}
        <div className="space-y-1 border-t border-slate-100 p-3">
          {FOOTER_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass({ isActive })}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 transition-colors ${
                    isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-emerald-600'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3.5 rounded-xl px-4 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50/80 hover:text-rose-700"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-72">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          {/* Mobile hamburger & page context */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Protected Patient Session
              </span>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-4">
            <NotificationBell />
            <div className="h-6 w-px bg-slate-200" />
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-900 leading-none">{user?.name || 'Patient'}</p>
                <p className="text-[11px] text-slate-500 mt-1">{user?.email || 'patient@zoheaca.com'}</p>
              </div>
              <div
                title={user?.name || 'Patient Profile'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-xs font-bold text-white shadow-xs ring-2 ring-emerald-100"
              >
                {patientInitials}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out of Patient Portal"
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 bg-[#F8FAFC]">
          {children}
        </main>
      </div>
    </div>
  );
}
