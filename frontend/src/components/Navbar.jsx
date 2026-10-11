import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutAsync } from '../features/auth/authSlice';
import ZoheacaLogo from './brand/ZoheacaLogo';

export default function Navbar() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logoutAsync());
    navigate('/login');
  };

  const dashboardPath = user
    ? user.role === 'patient'
      ? '/patient/dashboard'
      : `/${user.role}`
    : '/login';

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <ZoheacaLogo to="/" size="md" />
        <div className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              <Link to={dashboardPath} className="text-slate-600 hover:text-brand-700">
                Dashboard
              </Link>
              <span className="text-slate-400">|</span>
              <span className="text-slate-500">{user.name}</span>
              <button
                onClick={handleLogout}
                className="rounded-md bg-slate-100 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-200"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-600 hover:text-brand-700">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-brand-600 px-4 py-1.5 font-medium text-white hover:bg-brand-700"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
