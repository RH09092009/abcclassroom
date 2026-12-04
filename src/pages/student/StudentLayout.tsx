import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, CreditCard, LifeBuoy, Bell, User as UserIcon,
  LogOut, GraduationCap, Menu, X, Settings,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn, getInitials } from '@/utils/helpers';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useEffect } from 'react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/dashboard/courses', label: 'My Courses', icon: BookOpen, end: false },
  { to: '/dashboard/payments', label: 'Payment History', icon: CreditCard, end: false },
  { to: '/dashboard/support', label: 'Support', icon: LifeBuoy, end: false },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, end: false },
  { to: '/dashboard/profile', label: 'Profile', icon: UserIcon, end: false },
];

export function StudentLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('read', false);
      setUnread(count ?? 0);
    })();
  }, [profile]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-ink-50 flex">
      {/* Sidebar */}
      <aside className={cn(
        'fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-ink-200 flex flex-col transition-transform',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}>
        <div className="flex items-center justify-between p-5 border-b border-ink-100">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="font-display text-sm font-extrabold text-ink-900">ABC<span className="text-primary-600"> CLASSROOM</span></span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-ink-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 border-b border-ink-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-bold">
              {profile?.avatar ? <img src={profile.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : getInitials(profile?.name || 'U')}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink-900 truncate">{profile?.name || 'Student'}</p>
              <p className="text-xs text-ink-500 truncate">{profile?.email}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-primary-50 text-primary-700' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
              {item.label === 'Notifications' && unread > 0 && (
                <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-error-500 px-1.5 text-xs font-bold text-white">{unread}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-ink-100">
          <button onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-error-600 hover:bg-error-50 transition-colors">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-40 bg-ink-950/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 glass border-b border-ink-200 lg:hidden">
          <div className="flex items-center justify-between px-4 h-14">
            <button onClick={() => setSidebarOpen(true)} className="p-2 text-ink-600">
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display font-bold text-ink-900">Dashboard</span>
            <Link to="/dashboard/notifications" className="p-2 text-ink-600 relative">
              <Bell className="h-5 w-5" />
              {unread > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-error-500" />}
            </Link>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
