import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutAsync } from '../../features/auth/authSlice';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Stethoscope,
  Building2,
  DoorOpen,
  ClipboardCheck,
  Bed,
  HeartPulse,
  FileText,
  FlaskConical,
  FolderHeart,
  Receipt,
  CreditCard,
  BarChart3,
  BadgePercent,
  Clock,
  Settings,
  HelpCircle,
  LogOut,
  Search,
  Bell,
  ChevronDown,
  Menu,
  X,
  ShieldCheck,
  Building,
} from 'lucide-react';
import HospitalBranchSwitcher from './components/HospitalBranchSwitcher';
import HospitalGlobalSearchModal from './components/HospitalGlobalSearchModal';
import { ZoheacaLogoMark } from '../../components/brand/ZoheacaLogo';
import HospitalNotificationDrawer from './components/HospitalNotificationDrawer';
import { getMyHospitalOrganization } from '../../api/hospital';
import { getUnreadNotificationCount } from '../../api/notifications';

export default function HospitalLayout({ children, activeTitle }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [organization, setOrganization] = useState(null);
  const [orgLoading, setOrgLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getMyHospitalOrganization()
      .then((org) => { if (!cancelled) setOrganization(org); })
      .catch(() => { if (!cancelled) setOrganization(null); })
      .finally(() => { if (!cancelled) setOrgLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchUnread = () => {
      getUnreadNotificationCount()
        .then((count) => { if (!cancelled) setUnreadCount(count); })
        .catch(() => {});
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [notificationsOpen]);

  const handleLogout = () => {
    dispatch(logoutAsync());
    navigate('/login');
  };

  const adminName = user?.name || 'Hospital Administrator';
  const adminRole = user?.role === 'staff' ? 'Hospital Staff' : 'Hospital Administrator';
  const adminInitials = adminName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'H';

  const NAV_SECTIONS = [
    {
      title: 'OVERVIEW',
      items: [
        { path: '/hospital', label: 'Dashboard', icon: LayoutDashboard, exact: true },
      ],
    },
    {
      title: 'OPERATIONS',
      items: [
        { path: '/hospital/appointments', label: 'Appointments', icon: Calendar },
        { path: '/hospital/patients', label: 'Patients', icon: Users },
        { path: '/hospital/doctors', label: 'Doctors', icon: Stethoscope },
        { path: '/hospital/departments', label: 'Departments', icon: Building2 },
        { path: '/hospital/reception', label: 'Reception / OPD', icon: DoorOpen },
        { path: '/hospital/admissions', label: 'Admissions', icon: ClipboardCheck },
        { path: '/hospital/beds', label: 'Beds & Wards', icon: Bed },
      ],
    },
    {
      title: 'CLINICAL',
      items: [
        { path: '/hospital/consultations', label: 'Consultations', icon: HeartPulse },
        { path: '/hospital/prescriptions', label: 'Prescriptions', icon: FileText },
        { path: '/hospital/lab-reports', label: 'Lab Reports', icon: FlaskConical },
        { path: '/hospital/medical-records', label: 'Medical Records', icon: FolderHeart },
      ],
    },
    {
      title: 'FINANCE',
      items: [
        { path: '/hospital/billing', label: 'Billing', icon: Receipt },
        { path: '/hospital/payments', label: 'Payments', icon: CreditCard },
      ],
    },
    {
      title: 'MANAGEMENT',
      items: [
        { path: '/hospital/reports', label: 'Reports', icon: BarChart3 },
        { path: '/hospital/staff', label: 'Staff', icon: Users },
        { path: '/hospital/availability', label: 'Availability', icon: Clock },
        { path: '/hospital/settings', label: 'Settings', icon: Settings },
        { path: '/hospital/help', label: 'Help & Support', icon: HelpCircle },
      ],
    },
  ];

  const getBreadcrumbTitle = () => {
    if (activeTitle) return activeTitle;
    const allItems = NAV_SECTIONS.flatMap((s) => s.items);
    const match = allItems.find((i) =>
      i.exact ? location.pathname === i.path : location.pathname.startsWith(i.path)
    );
    return match ? match.label : 'Dashboard';
  };

  const sidebarContent = (
    <div className="flex h-full w-[260px] flex-col justify-between border-r border-slate-200 bg-white text-slate-800">
      {/* Top Header & Org Switcher */}
      <div className="flex flex-col min-h-0">
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <ZoheacaLogoMark size="md" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-slate-900">Zoheaca</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#0FA87A]"></span>
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block -mt-0.5">
                HOSPITAL OPERATIONS
              </span>
            </div>
          </div>
        </div>

        {/* Organization identity */}
        <div className="p-3 border-b border-slate-100 bg-slate-50/40">
          <HospitalBranchSwitcher organization={organization} loading={orgLoading} />
        </div>

        {/* Scrollable Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 max-h-[calc(100vh-190px)]">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-0.5">
              <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {section.title}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.exact}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
                        isActive
                          ? 'bg-emerald-50/90 text-emerald-700 font-semibold shadow-xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Administrator Profile Card */}
      <div className="border-t border-slate-200 bg-slate-50 p-3">
        <div className="relative flex items-center justify-between rounded-lg border border-slate-200/80 bg-white p-2 shadow-xs">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600 shadow-xs ring-2 ring-white">
              <span className="text-[11px] font-bold text-white">{adminInitials}</span>
              <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"></span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 leading-snug">{adminName}</p>
              <p className="truncate text-[10px] text-slate-500 leading-none">{adminRole}</p>
            </div>
          </div>
          <button
            onClick={() => setProfileMenuOpen(!profileMenuOpen)}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <ChevronDown className="h-4 w-4" />
          </button>

          {/* Quick Profile Dropdown Menu */}
          {profileMenuOpen && (
            <div className="absolute bottom-14 left-0 z-50 w-full rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs space-y-1 animate-in fade-in slide-in-from-bottom-2 duration-100">
              <div className="px-2.5 py-1.5 border-b border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400">Admin Role</span>
                <p className="text-xs font-semibold text-slate-800">{adminName}</p>
                <div className="mt-1 flex items-center gap-1.5 text-emerald-600 text-[11px] font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Active Duty • Super Admin
                </div>
              </div>
              <button
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/hospital/settings');
                }}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700"
              >
                <Building className="h-3.5 w-3.5 text-slate-400" />
                Organization Profile
              </button>
              <button
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/hospital/staff');
                }}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                Staff &amp; Roles
              </button>
              <button
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/hospital/settings');
                }}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Settings
              </button>
              <button
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/hospital/help');
                }}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700"
              >
                <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
                Help &amp; Support
              </button>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-red-50 text-red-600 font-semibold"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased">
      {/* Desktop Persistent Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-50 flex w-[260px] flex-col bg-white animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="lg:pl-[260px]">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur-md">
          {/* Left: Mobile Toggle & Breadcrumb */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-400">Hospital Workspace</span>
              <span>/</span>
              <span className="font-semibold text-slate-900">{getBreadcrumbTitle()}</span>
            </div>
          </div>

          {/* Right Controls: Global Search, Notification, Profile */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Global Search Input Button */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-400 hover:border-slate-300 hover:bg-white transition-all w-44 sm:w-64"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="truncate">Search patients, doctors, appointments...</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-mono text-slate-600">
                ⌘K
              </kbd>
            </button>

            {/* Notification Bell */}
            <button
              onClick={() => setNotificationsOpen(true)}
              className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors"
              title="Hospital Alerts"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-0.5 text-[9px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div className="h-4 w-px bg-slate-200"></div>

            {/* Profile Dropdown Header Trigger */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <div className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600 ring-2 ring-emerald-100 shadow-xs">
                  <span className="text-[11px] font-bold text-white">{adminInitials}</span>
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-bold text-slate-900 leading-tight">{adminName}</p>
                  <p className="text-[10px] text-slate-500 leading-none">{adminRole}</p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </div>
          </div>
        </header>

        {/* Global Search Palette Modal */}
        <HospitalGlobalSearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelectResult={(item) => {
            if (item.type === 'patient') navigate('/hospital/patients');
            else if (item.type === 'doctor') navigate('/hospital/doctors');
            else if (item.type === 'appointment') navigate('/hospital/appointments');
          }}
        />

        {/* Notifications Slide-over Drawer */}
        <HospitalNotificationDrawer
          isOpen={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
        />

        {/* Main Content Area */}
        <main className="p-4 sm:p-6 lg:p-7 min-h-[calc(100vh-56px)]">
          {children}
        </main>
      </div>
    </div>
  );
}
