import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutAsync } from '../../features/auth/authSlice';
import {
  LayoutDashboard,
  Activity,
  Users,
  UserCheck,
  Stethoscope,
  Building2,
  BadgeCheck,
  Calendar,
  MessageSquare,
  Bell,
  CreditCard,
  LifeBuoy,
  BarChart3,
  DownloadCloud,
  FileCode,
  ShieldAlert,
  Settings,
  Shield,
  Search,
  ChevronDown,
  Menu,
  X,
  LogOut,
  User,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ZoheacaLogoMark } from '../../components/brand/ZoheacaLogo';
import AdminGlobalSearchModal from './components/AdminGlobalSearchModal';
import AdminNotificationDrawer from './components/AdminNotificationDrawer';
import { getAttentionRequired } from '../../api/adminPg';

export default function AdminLayout({ children, activeTitle }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Toast notification state
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleLogout = () => {
    dispatch(logoutAsync());
    navigate('/login');
  };

  const adminName = user?.name || 'Zoheaca Admin';
  // No admin-tier concept exists in the schema (User.role is just
  // 'admin') — showing a fabricated tier like "Super Administrator" would
  // claim a distinction that isn't real.
  const adminRole = 'Administrator';
  const adminEmail = user?.email || 'admin@zoheaca.com';

  // Real counts for the Verification Queue / Support sidebar badges —
  // derived from GET /admin/attention-required, the same real endpoint
  // the Dashboard's "Needs Attention" panel uses. No badge shown when the
  // count is 0, rather than a hardcoded number.
  const [verificationCount, setVerificationCount] = useState(null);
  const [supportCount, setSupportCount] = useState(null);
  useEffect(() => {
    getAttentionRequired()
      .then((items) => {
        const verification = items.filter((i) => i.category === 'Verification').reduce((sum, i) => sum + i.count, 0);
        const support = items.filter((i) => i.category === 'Support & Escalations').reduce((sum, i) => sum + i.count, 0);
        setVerificationCount(verification);
        setSupportCount(support);
      })
      .catch(() => { setVerificationCount(null); setSupportCount(null); });
  }, []);

  // /admin/users is, in reality, the Patients directory (its own query is
  // hardcoded to role: 'patient' — there is no separate generic "all
  // platform users" page). Labeled "Patients" here to match what it
  // actually shows rather than the more generic "Users".
  const NAV_GROUPS = [
    {
      group: 'Overview',
      items: [
        { path: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { path: '/admin/activity', label: 'Activity Centre', icon: Activity },
      ],
    },
    {
      group: 'Platform',
      items: [
        { path: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
        { path: '/admin/users', label: 'Patients', icon: Users },
        { path: '/admin/hospitals', label: 'Hospitals', icon: Building2 },
        { path: '/admin/staff', label: 'Managers & Staff', icon: UserCheck },
        { path: '/admin/verifications', label: 'Verifications', icon: BadgeCheck, badge: verificationCount > 0 ? String(verificationCount) : undefined, badgeTone: 'warning' },
      ],
    },
    {
      group: 'Operations',
      items: [
        { path: '/admin/appointments', label: 'Appointments', icon: Calendar },
        { path: '/admin/messaging', label: 'Messaging & WhatsApp', icon: MessageSquare },
        { path: '/admin/notifications', label: 'Notifications', icon: Bell },
        { path: '/admin/support', label: 'Support', icon: LifeBuoy, badge: supportCount > 0 ? String(supportCount) : undefined, badgeTone: 'danger' },
      ],
    },
    {
      group: 'Finance',
      items: [
        { path: '/admin/payments', label: 'Payments', icon: CreditCard },
        { path: '/admin/exports', label: 'Export Centre', icon: DownloadCloud },
      ],
    },
    {
      group: 'Insights',
      items: [
        { path: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      ],
    },
    {
      group: 'Content',
      items: [
        { path: '/admin/content', label: 'Content & Services', icon: FileCode },
      ],
    },
    {
      group: 'Security',
      items: [
        { path: '/admin/security', label: 'Security & Audit Trail', icon: Shield },
      ],
    },
    {
      group: 'System',
      items: [
        { path: '/admin/roles', label: 'Roles & Permissions', icon: ShieldAlert },
        { path: '/admin/settings', label: 'System Settings', icon: Settings },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      
      {/* Search Modal */}
      <AdminGlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Notifications Drawer */}
      <AdminNotificationDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        onShowToast={showToast}
      />

      {/* Global Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── 1. Desktop Left Sidebar ── */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200 bg-white transition-all duration-300 sticky top-0 h-screen z-40 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
          <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
            <ZoheacaLogoMark size="md" />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="font-extrabold text-sm tracking-tight text-slate-900 block truncate">
                  Zoheaca Admin
                </span>
                <span className="text-[10px] uppercase tracking-wider font-bold text-amber-700 block">
                  Central Platform
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin">
          {NAV_GROUPS.map((group, gIdx) => (
            <div key={gIdx}>
              {!sidebarCollapsed && (
                <p className="px-3 mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  {group.group}
                </p>
              )}
              <nav className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.exact
                    ? location.pathname === item.path
                    : location.pathname.startsWith(item.path);

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.exact}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-amber-50 text-amber-700 shadow-2xs font-bold'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                      title={sidebarCollapsed ? item.label : undefined}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                        {!sidebarCollapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </div>

                      {!sidebarCollapsed && item.badge && (
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                            item.badgeTone === 'warning'
                              ? 'bg-amber-100 text-amber-800'
                              : item.badgeTone === 'danger'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Footer Admin User Profile */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 font-bold text-xs border border-amber-200">
              ZA
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900">{adminName}</p>
                <p className="truncate text-[10px] text-slate-400">{adminRole}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ── 2. Mobile Drawer ── */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-white shadow-2xl flex flex-col z-50">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <ZoheacaLogoMark size="sm" />
                <span className="font-bold text-sm text-slate-900">Zoheaca Admin</span>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {NAV_GROUPS.map((group, gIdx) => (
                <div key={gIdx}>
                  <p className="px-3 mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {group.group}
                  </p>
                  <nav className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.exact
                        ? location.pathname === item.path
                        : location.pathname.startsWith(item.path);

                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          end={item.exact}
                          onClick={() => setMobileDrawerOpen(false)}
                          className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold ${
                            isActive
                              ? 'bg-amber-50 text-amber-700 font-bold'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className={`h-4 w-4 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                            <span>{item.label}</span>
                          </div>
                          {item.badge && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              {item.badge}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </nav>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-slate-100">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign Out of Platform
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. Main Area ── */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          
          {/* Left: Mobile Toggle & Breadcrumbs / Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">Admin Platform</span>
              <span>/</span>
              <span className="text-amber-700 font-medium">
                {activeTitle || 'Overview & Dashboard'}
              </span>
            </div>
          </div>

          {/* Center / Right: Global Search & Actions */}
          <div className="flex items-center gap-3">
            
            {/* Global Search Bar */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs text-slate-400 hover:border-slate-300 hover:bg-white hover:text-slate-600 transition-all w-48 sm:w-64"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="truncate text-left flex-1">Search platform...</span>
              <kbd className="hidden sm:inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                ⌘K
              </kbd>
            </button>

            {/* System Status Pill */}
            <div className="hidden md:flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>System Operational</span>
            </div>

            {/* Notifications Bell */}
            <button
              onClick={() => setNotificationsOpen(true)}
              className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
              title="Admin Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>

            {/* Profile Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 font-bold text-xs border border-amber-200 shadow-2xs">
                  ZA
                </div>
                <div className="hidden xl:block text-left text-xs">
                  <span className="font-bold text-slate-900 block leading-tight">{adminName}</span>
                  <span className="text-[10px] text-slate-400 block">{adminRole}</span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden xl:block" />
              </button>

              {/* Profile Dropdown Menu */}
              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <p className="text-xs font-bold text-slate-900">{adminName}</p>
                      <p className="text-[11px] text-slate-400 truncate">{adminEmail}</p>
                    </div>

                    <Link
                      to="/admin/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      My Profile &amp; Role
                    </Link>

                    <Link
                      to="/admin/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Sliders className="h-3.5 w-3.5 text-slate-400" />
                      Preferences
                    </Link>

                    <Link
                      to="/admin/security"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Shield className="h-3.5 w-3.5 text-slate-400" />
                      Security &amp; 2FA
                    </Link>

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>

          </div>
        </header>

        {/* Page Main Content Area */}
        <main className="flex-1 p-3.5 sm:p-5 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

    </div>
  );
}
