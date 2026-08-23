import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import { Bell, Search, User as UserIcon, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CommandPalette from './CommandPalette';

export default function Navbar() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const navLinks = [
    { name: 'Find Care', path: '/patient' },
    { name: 'Doctors', path: '/patient' },
    { name: 'Hospitals', path: '/patient' },
    { name: 'Labs', path: '/patient' },
  ];

  const dashboardPath = user ? `/${user.role}` : '/login';

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-background/80 py-3 backdrop-blur-md shadow-sm border-b border-border'
          : 'bg-transparent py-5'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <span className="font-serif text-2xl font-bold tracking-tight text-foreground">
            Zoheaca
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 rounded-full border border-border bg-card/50 p-1 backdrop-blur-md lg:flex shadow-sm">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.name}
                to={link.path}
                className={`relative px-4 py-2 font-sans text-sm font-medium transition-colors ${
                  isActive ? 'text-primary-foreground' : 'text-foreground hover:text-primary'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute inset-0 -z-10 rounded-full bg-primary"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-4 lg:flex">
          <button 
            onClick={() => setSearchOpen(true)}
            className="flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted"
          >
            <Search className="size-4" />
          </button>
          
          {user ? (
            <>
              <button className="relative flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted">
                <Bell className="size-4" />
                <span className="absolute top-2 right-2 size-1.5 rounded-full bg-destructive"></span>
              </button>
              <Link
                to={dashboardPath}
                className="flex size-9 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-border"
              >
                <UserIcon className="size-4" />
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-full border border-border px-4 py-2 font-sans text-sm font-medium text-foreground transition-all hover:bg-muted"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="font-sans text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-primary px-5 py-2 font-sans text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-95"
              >
                Book Appointment
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          className="flex size-10 items-center justify-center rounded-full bg-card shadow-sm border border-border lg:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-border bg-background/95 backdrop-blur-md lg:hidden"
          >
            <div className="flex flex-col gap-4 p-6">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-serif text-xl text-foreground"
                >
                  {link.name}
                </Link>
              ))}
              <div className="my-4 h-px w-full bg-border"></div>
              {user ? (
                <>
                  <Link to={dashboardPath} className="font-sans text-base font-medium text-foreground">
                    Dashboard
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="text-left font-sans text-base font-medium text-destructive"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-3">
                  <Link
                    to="/login"
                    className="w-full rounded-xl border border-border py-3 text-center font-sans text-sm font-medium text-foreground"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="w-full rounded-xl bg-primary py-3 text-center font-sans text-sm font-medium text-primary-foreground"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Book Appointment
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </motion.header>
  );
}
