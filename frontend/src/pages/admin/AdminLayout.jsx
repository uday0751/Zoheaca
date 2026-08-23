import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import NotificationBell from '../../components/NotificationBell';
import { logout } from '../../features/auth/authSlice';

const NAV_ITEMS = [
  ['/admin', 'Overview', 'space_dashboard', true],
  ['/admin/users', 'Users & Access', 'group', false],
  ['/admin/hospitals', 'Facilities', 'local_hospital', false],
  ['/admin/security', 'Trust & Safety', 'shield', false],
  ['/admin/analytics', 'Growth Analytics', 'monitoring', false],
  ['/notifications', 'Notifications', 'notifications', false],
];

export default function AdminLayout({ children }) {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const navClass = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-body-sm font-medium transition-colors ${isActive ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface'}`;
  return (
    <div className="min-h-screen bg-background text-on-background">
      <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface-container-low p-4">
        <NavLink to="/admin" className="mb-8 flex items-center gap-3 px-2 py-2 text-lg font-bold text-on-surface"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary"><span className="material-symbols-outlined text-[20px]">admin_panel_settings</span></span>Zoheaca Admin</NavLink>
        <nav className="flex-1 space-y-1">{NAV_ITEMS.map(([path, label, icon, end]) => <NavLink key={path} to={path} end={end} className={navClass}><span className="material-symbols-outlined text-[19px]">{icon}</span>{label}</NavLink>)}</nav>
        <div className="border-t border-border pt-4"><div className="mb-3 flex items-center gap-3 px-2"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">{user?.name?.[0] || 'A'}</div><div className="min-w-0"><p className="truncate text-body-sm font-semibold text-on-surface">{user?.name}</p><p className="text-[10px] uppercase tracking-wider text-on-surface-variant">Super administrator</p></div></div><button onClick={() => { dispatch(logout()); navigate('/login'); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-body-sm text-on-surface-variant hover:bg-surface-container-highest"><span className="material-symbols-outlined text-[18px]">logout</span>Log out</button></div>
      </aside>
      <div className="pl-64"><header className="fixed left-64 right-0 top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background/85 px-7 backdrop-blur-xl"><div><p className="text-caption-label uppercase tracking-widest text-primary">Platform Control Center</p></div><div className="flex items-center gap-3"><span className="rounded-full bg-primary/10 px-3 py-1 text-caption-label font-semibold text-primary">System operational</span><NotificationBell /></div></header><div className="min-h-screen pt-16">{children}</div></div>
    </div>
  );
}
