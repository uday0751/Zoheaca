import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutAsync } from '../../features/auth/authSlice';
import { getUnreadNotificationCount } from '../../api/notifications';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Stethoscope,
  FileText,
  FlaskConical,
  FolderHeart,
  Clock,
  CircleDollarSign,
  HelpCircle,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronDown,
  Menu,
  X,
  ShieldCheck,
  Activity,
  CheckCircle2
} from 'lucide-react';
import GlobalSearchModal from '../../components/doctor/GlobalSearchModal';
import NotificationPanel from '../../components/doctor/NotificationPanel';
import { ZoheacaLogoMark } from '../../components/brand/ZoheacaLogo';

export default function DoctorLayout({ children, activeTab, setActiveTab }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [doctorStatus, setDoctorStatus] = useState('Available');
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = () => {
    getUnreadNotificationCount()
      .then((count) => setUnreadCount(count))
      .catch(() => {
        // Leave the last-known count in place — a transient failure here
        // shouldn't clear a real unread badge to a misleading zero.
      });
  };

  useEffect(() => {
    refreshUnreadCount();
  }, []);

  const handleLogout = () => {
    dispatch(logoutAsync());
    navigate('/login');
  };

  // Doctor display details fallback
  const doctorName = user?.name ? (user.name.startsWith('Dr.') ? user.name : `Dr. ${user.name}`) : 'Dr. Sarah Johnson';
  const doctorSpecialty = 'Dermatologist';
  const doctorAvatar = user?.avatar || '/doctor-sarah-johnson.jpg';

  const NAV_SECTIONS = [
    {
      title: 'MAIN',
      items: [
        { path: '/doctor', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { path: '/doctor/appointments', label: 'Appointments', icon: Calendar },
        { path: '/doctor/patients', label: 'Patients', icon: Users },
        { key: 'consultations', label: 'Consultations', icon: Stethoscope, isTab: true },
      ],
    },
    {
      title: 'CLINICAL',
      items: [
        { key: 'prescriptions', label: 'Prescriptions', icon: FileText, isTab: true },
        { key: 'lab-reports', label: 'Lab Reports', icon: FlaskConical, isTab: true },
        { key: 'medical-records', label: 'Medical Records', icon: FolderHeart, isTab: true },
      ],
    },
    {
      title: 'PRACTICE',
      items: [
        { key: 'availability', label: 'Availability', icon: Clock, isTab: true },
        { key: 'earnings', label: 'Earnings', icon: CircleDollarSign, isTab: true },
      ],
    },
    {
      title: 'SYSTEM',
      items: [
        { key: 'help', label: 'Help & Support', icon: HelpCircle, isTab: true },
        { path: '/doctor/profile', label: 'Settings', icon: Settings },
      ],
    },
  ];

  // Helper for Breadcrumb title
  const getBreadcrumbTitle = () => {
    if (activeTab) {
      const match = NAV_SECTIONS.flatMap(s => s.items).find(i => i.key === activeTab);
      if (match) return match.label;
    }
    if (location.pathname === '/doctor/appointments') return 'Appointments';
    if (location.pathname === '/doctor/patients') return 'Patients';
    if (location.pathname === '/doctor/profile') return 'Doctor Settings & Profile';
    return 'Dashboard';
  };

  const sidebarContent = (
    <div className="flex h-full w-[245px] flex-col justify-between border-r border-slate-200 bg-white text-slate-800">
      {/* Top Logo & App Title */}
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ZoheacaLogoMark size="lg" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-bold tracking-tight text-slate-900">Zoheaca</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#0FA87A]"></span>
              </div>
              <span className="inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-700 border border-emerald-200/80">
                DOCTOR PORTAL
              </span>
            </div>
          </div>
        </div>

        {/* Sidebar Nav Sections */}
        <div className="space-y-5 px-3 py-4 overflow-y-auto max-h-[calc(100vh-140px)]">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {section.title}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;

                // Check active state
                const searchParams = new URLSearchParams(location.search);
                const currentTab = activeTab || searchParams.get('tab') || '';

                let isActive = false;
                if (item.isTab && currentTab === item.key) {
                  isActive = true;
                } else if (!item.isTab && item.path) {
                  if (item.exact) {
                    isActive = location.pathname === item.path && !currentTab;
                  } else {
                    isActive = location.pathname.startsWith(item.path) && !currentTab;
                  }
                }

                if (item.isTab) {
                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        if (setActiveTab) setActiveTab(item.key);
                        navigate(`/doctor?tab=${item.key}`);
                        setMobileDrawerOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 font-bold border-l-[3px] border-emerald-600 shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                }

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => {
                      if (setActiveTab) setActiveTab('');
                      setMobileDrawerOpen(false);
                    }}
                    className={({ isActive: linkActive }) => {
                      const active = linkActive && !activeTab;
                      return `flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                        active
                          ? 'bg-emerald-50 text-emerald-700 font-bold border-l-[3px] border-emerald-600 shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`;
                    }}
                  >
                    {({ isActive: linkActive }) => {
                      const active = linkActive && !activeTab;
                      return (
                        <>
                          <Icon className={`h-4 w-4 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                          <span>{item.label}</span>
                        </>
                      );
                    }}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Doctor Profile Card */}
      <div className="border-t border-slate-200 bg-slate-50 p-3">
        <div className="relative flex items-center justify-between rounded-lg border border-slate-200/80 bg-white p-2.5 shadow-xs">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600 shadow-xs ring-2 ring-white">
              <img src={doctorAvatar} alt={doctorName} className="h-full w-full object-cover" />
              <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"></span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 leading-snug">{doctorName}</p>
              <p className="truncate text-[10px] text-slate-500 leading-none">{doctorSpecialty}</p>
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
            <div className="absolute bottom-14 left-0 z-50 w-full rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl text-xs space-y-1 animate-in fade-in slide-in-from-bottom-2 duration-100">
              <div className="px-2 py-1.5 border-b border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400">Doctor Status</span>
                <div className="mt-1 flex items-center gap-1.5 text-emerald-600 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  {doctorStatus}
                </div>
              </div>
              <button
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/doctor/profile');
                }}
                className="flex w-full items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-50 text-slate-700"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                Profile Settings
              </button>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-2 py-1.5 rounded hover:bg-red-50 text-red-600 font-medium"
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
    <div className="doctor-portal min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased">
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
          <div className="relative z-50 flex w-[245px] flex-col bg-white animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area Wrapper */}
      <div className="lg:pl-[245px]">
        {/* Top Header */}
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
              <span className="font-medium text-slate-400">Doctor Workspace</span>
              <span>/</span>
              <span className="font-bold text-emerald-600">{getBreadcrumbTitle()}</span>
            </div>
          </div>

          {/* Right Controls: Search, Notifications, Profile */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Global Search Input Trigger */}
            <div className="relative">
              <button
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-400 hover:border-emerald-300 hover:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all w-44 sm:w-64"
              >
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <span className="truncate">Search patients, MRN...</span>
                <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-mono text-slate-600">
                  Ctrl K
                </kbd>
              </button>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200 transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <NotificationPanel
                isOpen={notificationsOpen}
                onClose={() => setNotificationsOpen(false)}
                onUnreadCountChange={refreshUnreadCount}
              />
            </div>

            <div className="h-4 w-px bg-slate-200"></div>

            {/* Doctor Avatar Header Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <div className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600 shadow-xs ring-2 ring-emerald-500">
                  <img src={doctorAvatar} alt={doctorName} className="h-full w-full object-cover" />
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-bold text-slate-900 leading-tight">{doctorName}</p>
                  <p className="text-[10px] text-slate-500 leading-none">{doctorSpecialty}</p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </div>
          </div>
        </header>

        {/* Global Search Dialog Modal */}
        <GlobalSearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelectPatient={(p) => navigate('/doctor/patients')}
        />

        {/* Main Dashboard Content */}
        <main className="p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-56px)]">
          {children}
        </main>
      </div>
    </div>
  );
}
