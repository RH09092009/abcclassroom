import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { GraduationCap, Menu, X, LayoutDashboard, LogOut, Bell, Search, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/utils/helpers';
import { getInitials } from '@/utils/helpers';

export function Navbar() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Courses', path: '/courses' },
    { label: 'About', path: '/#about' },
    { label: 'FAQ', path: '/#faq' },
    { label: 'Contact', path: '/#contact' },
  ];

  const dashboardLink = role === 'admin' ? '/admin' : role === 'mentor' ? '/mentor' : '/dashboard';

  return (
    <header className={cn('sticky top-0 z-40 transition-all duration-300', scrolled ? 'glass shadow-sm' : 'bg-transparent')}>
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white shadow-glow transition-transform group-hover:scale-105">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-ink-900">ABC<span className="text-primary-600"> CLASSROOM</span></span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((l) => (
            <Link key={l.path} to={l.path} className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900">
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <Link to={dashboardLink} className="btn-secondary !py-2 !px-4">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <div className="relative">
                <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-ink-100 transition-colors">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700 text-sm font-bold">
                    {profile?.avatar ? <img src={profile.avatar} alt="" className="h-8 w-8 rounded-full object-cover" /> : getInitials(profile?.name || 'U')}
                  </div>
                  <ChevronDown className="h-4 w-4 text-ink-400" />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-white shadow-float ring-1 ring-ink-200 py-2 z-20 animate-scale-in">
                      <div className="px-3 py-2 border-b border-ink-100">
                        <p className="text-sm font-semibold text-ink-900 truncate">{profile?.name || 'User'}</p>
                        <p className="text-xs text-ink-500 truncate">{profile?.email}</p>
                      </div>
                      <Link to={dashboardLink} onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-ink-700 hover:bg-ink-50">
                        <LayoutDashboard className="h-4 w-4" /> Dashboard
                      </Link>
                      <Link to="/dashboard/notifications" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-ink-700 hover:bg-ink-50">
                        <Bell className="h-4 w-4" /> Notifications
                      </Link>
                      <button onClick={() => { setMenuOpen(false); signOut(); navigate('/'); }} className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-error-600 hover:bg-error-50">
                        <LogOut className="h-4 w-4" /> Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Sign In</Link>
              <Link to="/signup" className="btn-primary">Get Started</Link>
            </>
          )}
        </div>

        <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden rounded-lg p-2 hover:bg-ink-100">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="md:hidden glass border-t border-ink-200 animate-fade-in">
          <div className="px-4 py-4 space-y-1">
            {navLinks.map((l) => (
              <Link key={l.path} to={l.path} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-100">
                {l.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-ink-200">
              {user ? (
                <Link to={dashboardLink} className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-primary-600 hover:bg-primary-50">
                  Dashboard
                </Link>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="btn-secondary flex-1">Sign In</Link>
                  <Link to="/signup" className="btn-primary flex-1">Get Started</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
