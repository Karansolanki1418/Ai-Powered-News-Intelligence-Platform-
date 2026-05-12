import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DatastrawLogo from './DatastrawLogo';

const navItems = [
  { path: '/', label: 'Dashboard', icon: 'dashboard' },
  { path: '/news', label: 'News Feed', icon: 'newspaper' },
  { path: '/trending', label: 'Trending Topics', icon: 'trending_up' },
  { path: '/analytics', label: 'Analytics', icon: 'analytics' },
  { path: '/saved', label: 'Saved Articles', icon: 'bookmark' },
  { path: '/insights', label: 'AI Insights', icon: 'auto_awesome' },
  { path: '/alerts', label: 'Alerts', icon: 'notifications' },
];

const bottomItems = [
  { path: '/settings', label: 'Settings', icon: 'settings' },
  { path: '/help', label: 'Help', icon: 'help' },
];

export default function Sidebar() {
  const location = useLocation();
  const { logout, user } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const NavLink = ({ item }) => (
    <Link
      to={item.path}
      className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-200 group ${
        isActive(item.path)
          ? 'bg-white/15 backdrop-blur-md text-white shadow-sm'
          : 'text-outline-variant hover:text-white hover:bg-white/8'
      }`}
    >
      <span
        className="material-symbols-outlined text-[22px]"
        style={isActive(item.path) ? { fontVariationSettings: "'FILL' 1" } : undefined}
      >
        {item.icon}
      </span>
      <span className="font-label-md text-label-md">{item.label}</span>
      {isActive(item.path) && (
        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/70" />
      )}
    </Link>
  );

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 z-50 bg-inverse-surface flex flex-col py-6 gap-2 shadow-2xl shadow-black/20">
      {/* Logo */}
      <div className="px-6 mb-6">
        <div className="flex items-center gap-3">
          <DatastrawLogo size={38} />
          <div>
            <h1 className="font-headline-sm text-headline-sm font-black text-white leading-tight">Datastraw</h1>
            <p className="text-[10px] text-outline-variant/70 tracking-widest uppercase">Technologies</p>
          </div>
        </div>
      </div>

      {/* Subscription Badge */}
      {user?.subscriptionType && user.subscriptionType !== 'free' && (
        <div className="mx-4 mb-2 px-3 py-2 bg-white/5 rounded-xl flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
          <span className="text-[11px] font-bold text-white/80 capitalize">{user.subscriptionType} Plan</span>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-4 flex flex-col gap-0.5 overflow-y-auto">
        {navItems.map((item) => <NavLink key={item.path} item={item} />)}

        {/* System section */}
        <div className="mt-6 mb-2 mx-2">
          <span className="text-outline-variant/50 text-[9px] uppercase font-bold tracking-widest">System</span>
        </div>
        {bottomItems.map((item) => <NavLink key={item.path} item={item} />)}

        {/* Admin link — only for admin users */}
        {user?.role === 'admin' && (
          <>
            <div className="mt-2 mb-2 mx-2">
              <span className="text-red-400/70 text-[9px] uppercase font-bold tracking-widest">Admin</span>
            </div>
            <NavLink item={{ path: '/admin', label: 'Admin Panel', icon: 'admin_panel_settings' }} />
          </>
        )}
      </nav>

      {/* User + Logout */}
      <div className="px-4 mt-2 space-y-2">
        <Link
          to="/subscription"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-outline-variant hover:text-white hover:bg-white/8 transition-all duration-200"
        >
          <span className="material-symbols-outlined text-[22px]">workspace_premium</span>
          <span className="font-label-md text-label-md">Upgrade Plan</span>
        </Link>
        <button
          onClick={logout}
          className="flex items-center gap-3 text-outline-variant hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 rounded-xl px-4 py-3 w-full text-left"
        >
          <span className="material-symbols-outlined text-[22px]">logout</span>
          <span className="font-label-md text-label-md">Sign Out</span>
        </button>

        {/* User info — clickable profile dropdown (Issue 5) */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-3 px-4 py-3 border-t border-white/10 mt-1 w-full text-left rounded-xl hover:bg-white/8 transition-all duration-200 cursor-pointer"
            aria-haspopup="true"
            aria-expanded={profileOpen}
          >
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-label-md text-label-md text-white/90 truncate text-sm">{user?.name || 'User'}</p>
              <p className="text-[10px] text-outline-variant/70 truncate">{user?.email || ''}</p>
            </div>
            <span className={`material-symbols-outlined text-outline-variant/70 text-[18px] transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`}>
              expand_less
            </span>
          </button>

          {/* Profile dropdown — opens upward */}
          {profileOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-2 bg-[#1e2136] rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-50 animate-[slideUp_0.2s_ease-out]">
              <div className="px-4 py-3 border-b border-white/10">
                <p className="font-label-md text-label-md font-semibold text-white">{user?.name}</p>
                <p className="text-[10px] text-outline-variant/70 truncate">{user?.email}</p>
              </div>
              {[
                { to: '/settings', icon: 'person', label: 'My Profile' },
                { to: '/settings', icon: 'settings', label: 'Account Settings' },
                { to: '/subscription', icon: 'receipt_long', label: 'Billing' },
                { to: '/subscription', icon: 'workspace_premium', label: 'Subscription' },
              ].map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-white/70 hover:text-white hover:bg-white/8 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                  <span className="font-body-sm text-body-sm">{item.label}</span>
                </Link>
              ))}
              <div className="border-t border-white/10">
                <button
                  onClick={() => { setProfileOpen(false); logout(); }}
                  className="flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/10 w-full text-left transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  <span className="font-body-sm text-body-sm">Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
