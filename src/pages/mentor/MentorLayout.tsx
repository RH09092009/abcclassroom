import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, FileText, LogOut, GraduationCap, Menu, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn, getInitials } from '@/utils/helpers';
import { useState } from 'react';

const navItems = [
  { to: '/mentor', label: 'My Courses', icon: LayoutDashboard, end: true },
  { to: '/mentor/content', label: 'Upload Content', icon: FileText, end: false },
];

export function MentorLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-ink-50 flex">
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
              {profile?.avatar ? <img src={profile.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : getInitials(profile?.name || 'M')}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink-900 truncate">{profile?.name || 'Mentor'}</p>
              <p className="text-xs text-ink-500 truncate">Mentor</p>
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

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 glass border-b border-ink-200 lg:hidden">
          <div className="flex items-center justify-between px-4 h-14">
            <button onClick={() => setSidebarOpen(true)} className="p-2 text-ink-600">
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display font-bold text-ink-900">Mentor Panel</span>
            <div className="w-9" />
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
