import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../features/auth/authSlice';
import NotificationBell from '../../components/NotificationBell';

const NAV_ITEMS = [
  { path: '/hospital', label: 'Dashboard', icon: 'space_dashboard', end: true },
  { path: '/hospital/appointments', label: 'Appointments', icon: 'calendar_month' },
  { path: '/hospital/doctors', label: 'Doctors', icon: 'stethoscope' },
  { path: '/hospital/staff', label: 'Staff Management', icon: 'badge' },
  { path: '/hospital/activity-logs', label: 'Activity Logs', icon: 'history' },
  { path: '/notifications', label: 'Notifications', icon: 'notifications' },
];

function navLinkClass({ isActive }) {
  return [
    'flex items-center px-4 py-2.5 rounded-md transition-all text-body-sm font-medium',
    isActive
      ? 'bg-surface-container text-on-surface'
      : 'text-on-surface-variant hover:bg-surface-container/50 hover:text-on-surface',
  ].join(' ');
}

export default function HospitalLayout({ children }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background text-on-background">
      <aside className="fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r border-border bg-background pb-8 pt-6">
        <div className="mb-10 flex items-center gap-3 px-8 text-lg font-semibold text-on-surface">
          Zoheaca
        </div>
        <nav className="flex-1 space-y-2 px-4">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.end} className={navLinkClass}>
              <span className="material-symbols-outlined mr-3 text-[20px]">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t border-border px-4 pt-4">
          <NavLink to="/hospital/settings" className={navLinkClass}>
            <span className="material-symbols-outlined mr-3 text-[20px]">settings</span>
            Settings
          </NavLink>
          <button
            onClick={handleLogout}
            className="flex w-full items-center px-4 py-2.5 rounded-md text-body-sm font-medium text-on-surface-variant transition-all hover:bg-surface-container/50 hover:text-on-surface"
          >
            <span className="material-symbols-outlined mr-3 text-[20px]">logout</span>
            Log out
          </button>
        </div>
      </aside>

      <div className="pl-72">
        <header className="fixed left-72 right-0 top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background/80 px-8 backdrop-blur-xl">
          <div className="flex max-w-xl flex-1 items-center gap-2 text-body-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-[18px]">home</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="font-medium text-on-surface">Facility Status</span>
          </div>
          <div className="flex items-center gap-6">
            <NotificationBell />
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center gap-3 pl-2">
              <div className="hidden text-right sm:block">
                <p className="mb-1 text-body-sm font-medium leading-none text-on-surface">{user?.name}</p>
                <p className="text-[10px] uppercase tracking-wide text-on-surface-variant">
                  {user?.role} account
                </p>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-sm font-semibold text-primary">
                {user?.name?.charAt(0) || '?'}
              </div>
            </div>
          </div>
        </header>
        <main className="relative flex min-h-screen flex-col bg-background pt-16">{children}</main>
      </div>
    </div>
  );
}
