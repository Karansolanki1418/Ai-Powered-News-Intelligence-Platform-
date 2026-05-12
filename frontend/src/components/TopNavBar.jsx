import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { notificationsAPI } from '../services/api';

export default function TopNavBar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Fetch unread count on mount and every 30s
  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await notificationsAPI.getUnreadCount();
      setUnreadCount(res.data.count || 0);
    } catch {}
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  // Fetch full notifications when dropdown opens
  useEffect(() => {
    if (notifOpen) {
      fetchNotifications();
    }
  }, [notifOpen]);

  const fetchNotifications = async () => {
    setNotifLoading(true);
    try {
      const res = await notificationsAPI.getAll({ limit: 15 });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {}
    finally { setNotifLoading(false); }
  };

  const handleMarkRead = async (notif) => {
    // Navigate to linked page
    if (notif.link) {
      navigate(notif.link);
    }
    // Mark as read
    if (!notif.read) {
      try {
        await notificationsAPI.markRead(notif._id);
        setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch {}
    }
    setNotifOpen(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/news?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const timeAgo = (date) => {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <header className="sticky top-0 z-40 w-full h-16 bg-surface/80 backdrop-blur-lg border-b border-outline-variant/20 shadow-sm flex items-center justify-between px-margin-desktop gap-4">
      {/* Search */}
      <form onSubmit={handleSearch} className="flex items-center flex-1 max-w-2xl bg-surface-container-low rounded-full px-4 py-2 border border-outline-variant/10 group focus-within:border-primary/40 transition-colors">
        <span className="material-symbols-outlined text-outline-variant mr-2 group-focus-within:text-primary transition-colors">search</span>
        <input
          className="bg-transparent border-none focus:ring-0 focus:outline-none text-body-sm font-body-sm w-full placeholder:text-outline-variant text-on-surface"
          placeholder="Search articles, topics or insights..."
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery('')}
            className="text-outline-variant hover:text-on-surface transition-colors ml-2">
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        )}
      </form>

      {/* Right section */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => { setNotifOpen(p => !p); setProfileOpen(false); }}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container-low transition-colors relative"
          >
            <span className="material-symbols-outlined text-on-surface-variant">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-error rounded-full text-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-12 w-80 bg-surface rounded-2xl shadow-2xl border border-outline-variant/20 overflow-hidden z-50">
              <div className="px-5 py-4 border-b border-outline-variant/10 flex items-center justify-between">
                <h4 className="font-headline-sm text-headline-sm text-on-surface">Notifications</h4>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <>
                      <span className="text-[10px] bg-primary text-on-primary px-2 py-0.5 rounded-full font-bold">{unreadCount} new</span>
                      <button onClick={handleMarkAllRead}
                        className="text-[10px] text-primary font-semibold hover:underline">
                        Mark all read
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="divide-y divide-outline-variant/10 max-h-72 overflow-y-auto">
                {notifLoading ? (
                  <div className="px-5 py-8 text-center">
                    <span className="material-symbols-outlined text-[24px] text-outline-variant animate-spin">autorenew</span>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <span className="material-symbols-outlined text-[32px] text-outline-variant block mb-2">notifications_off</span>
                    <p className="text-sm text-on-surface-variant">No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button key={n._id} onClick={() => handleMarkRead(n)}
                      className={`flex items-start gap-3 px-5 py-3 hover:bg-surface-container-low/50 transition-colors w-full text-left ${!n.read ? 'bg-primary/[0.03]' : ''}`}>
                      <span className={`material-symbols-outlined text-[18px] mt-0.5 flex-shrink-0 ${!n.read ? 'text-primary' : 'text-outline-variant'}`}>
                        {n.icon || 'notifications'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-body-sm text-body-sm text-on-surface text-sm">{n.message}</p>
                        <p className="text-[10px] text-outline mt-0.5">{timeAgo(n.createdAt)}</p>
                      </div>
                      {!n.read && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />}
                    </button>
                  ))
                )}
              </div>
              <div className="px-5 py-3 border-t border-outline-variant/10">
                <Link to="/alerts" onClick={() => setNotifOpen(false)}
                  className="text-xs text-primary font-semibold hover:underline">
                  Manage Alerts →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <div className="flex bg-surface-container-low rounded-full p-1 border border-outline-variant/10">
          <button
            onClick={() => setTheme('light')}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${theme === 'light' ? 'bg-surface-container-highest shadow-sm text-primary' : 'text-on-surface-variant hover:bg-surface-container-highest'}`}
          >
            <span className="material-symbols-outlined text-[18px]">light_mode</span>
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${theme === 'dark' ? 'bg-surface-container-highest shadow-sm text-primary' : 'text-on-surface-variant hover:bg-surface-container-highest'}`}
          >
            <span className="material-symbols-outlined text-[18px]">dark_mode</span>
          </button>
        </div>

        {/* User profile dropdown */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => { setProfileOpen(p => !p); setNotifOpen(false); }}
            className="flex items-center gap-2 pl-4 border-l border-outline-variant/20 hover:opacity-80 transition-opacity"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-white text-sm font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="hidden lg:block text-left">
              <p className="font-label-md text-label-md text-on-surface leading-tight">{user?.name || 'User'}</p>
              <p className="text-[10px] text-outline capitalize">{user?.subscriptionType || 'free'} plan</p>
            </div>
            <span className={`material-symbols-outlined text-on-surface-variant text-[20px] transition-transform ${profileOpen ? 'rotate-180' : ''}`}>keyboard_arrow_down</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 w-52 bg-surface rounded-2xl shadow-2xl border border-outline-variant/20 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-outline-variant/10">
                <p className="font-label-md text-label-md font-semibold text-on-surface">{user?.name}</p>
                <p className="text-[10px] text-outline truncate">{user?.email}</p>
              </div>
              {[
                { to: '/settings', icon: 'person', label: 'My Profile' },
                { to: '/settings', icon: 'settings', label: 'Account Settings' },
                { to: '/subscription', icon: 'receipt_long', label: 'Billing' },
                { to: '/subscription', icon: 'workspace_premium', label: 'Subscription' },
                { to: '/help', icon: 'help', label: 'Help & Support' },
                ...(user?.role === 'admin' ? [{ to: '/admin', icon: 'admin_panel_settings', label: 'Admin Panel' }] : []),
              ].map((item) => (
                <Link key={item.label} to={item.to} onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-surface-container-low transition-colors">
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">{item.icon}</span>
                  <span className="font-body-sm text-body-sm text-on-surface">{item.label}</span>
                </Link>
              ))}
              <div className="border-t border-outline-variant/10">
                <button onClick={logout}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-red-500/10 w-full text-left transition-colors">
                  <span className="material-symbols-outlined text-[18px] text-red-500">logout</span>
                  <span className="font-body-sm text-body-sm text-red-500">Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
