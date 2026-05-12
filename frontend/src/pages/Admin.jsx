import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';

const PLAN_COLORS = { free: 'bg-surface-container-high text-outline', premium: 'bg-blue-100 text-blue-700', enterprise: 'bg-purple-100 text-purple-700' };
const ROLE_COLORS = { admin: 'bg-red-100 text-red-700', user: 'bg-green-100 text-green-700' };

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [content, setContent] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => { fetchOverview(); }, []);
  useEffect(() => { if (tab === 'users') fetchUsers(1); if (tab === 'content') fetchContent(1); }, [tab]);

  const fetchOverview = async () => {
    setLoading(true);
    try { const r = await adminAPI.getOverview(); setOverview(r.data); }
    catch {} finally { setLoading(false); }
  };

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    try {
      const r = await adminAPI.getUsers({ page, limit: 15, search: search || undefined });
      setUsers(r.data.users || []);
      setPagination(r.data.pagination || {});
    } catch {} finally { setLoading(false); }
  };

  const fetchContent = async (page = 1) => {
    setLoading(true);
    try {
      const r = await adminAPI.getContent({ page, limit: 15 });
      setContent(r.data.articles || []);
      setPagination(r.data.pagination || {});
    } catch {} finally { setLoading(false); }
  };

  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  const handleUpdateUser = async (id, data) => {
    try {
      const r = await adminAPI.updateUser(id, data);
      setUsers(p => p.map(u => u._id === id ? r.data.user : u));
      showToast('User updated');
    } catch { showToast('Update failed'); }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Delete this user permanently?')) return;
    try {
      await adminAPI.deleteUser(id);
      setUsers(p => p.filter(u => u._id !== id));
      showToast('User deleted');
    } catch { showToast('Delete failed'); }
  };

  const handleDeleteContent = async (id) => {
    if (!confirm('Remove this article?')) return;
    try {
      await adminAPI.deleteContent(id);
      setContent(p => p.filter(a => a._id !== id));
      showToast('Article removed');
    } catch { showToast('Remove failed'); }
  };

  const timeAgo = (d) => {
    if (!d) return '—';
    const diff = Date.now() - new Date(d);
    const days = Math.floor(diff / 86400000);
    return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days}d ago`;
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'dashboard' },
    { id: 'users', label: 'Users', icon: 'people' },
    { id: 'content', label: 'Content', icon: 'article' },
  ];

  return (
    <>
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-6 py-3 rounded-xl shadow-xl font-label-md">
          {toast}
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
          <span className="material-symbols-outlined text-red-600">admin_panel_settings</span>
        </div>
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">Admin Panel</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Platform management and analytics</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-container-low rounded-xl p-1 w-fit">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg font-label-md text-label-md transition-all ${tab === t.id ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}>
            <span className="material-symbols-outlined text-[18px]">{t.icon}</span>{t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">{Array(8).fill(0).map((_, i) => <div key={i} className="glass-card rounded-xl p-6 animate-pulse h-24" />)}</div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
                {[
                  { label: 'Total Users', value: overview?.totalUsers || 0, icon: 'people', cls: 'text-primary bg-primary-container/20' },
                  { label: 'Free Users', value: overview?.freeUsers || 0, icon: 'person', cls: 'text-outline bg-surface-container-high' },
                  { label: 'Premium', value: overview?.premiumUsers || 0, icon: 'workspace_premium', cls: 'text-blue-600 bg-blue-100' },
                  { label: 'Enterprise', value: overview?.enterpriseUsers || 0, icon: 'business', cls: 'text-purple-600 bg-purple-100' },
                  { label: 'Total Articles', value: overview?.totalArticles || 0, icon: 'article', cls: 'text-primary bg-primary-container/20' },
                  { label: 'Saved Articles', value: overview?.savedArticles || 0, icon: 'bookmark', cls: 'text-secondary bg-secondary-container/20' },
                  { label: 'Active Alerts', value: overview?.activeAlerts || 0, icon: 'notifications_active', cls: 'text-orange-600 bg-orange-100' },
                  { label: 'Revenue Est.', value: `$${((overview?.premiumUsers||0)*25 + (overview?.enterpriseUsers||0)*50).toLocaleString()}`, icon: 'payments', cls: 'text-green-600 bg-green-100' },
                ].map((s, i) => (
                  <div key={i} className="glass-card rounded-xl p-5 flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.cls}`}>
                      <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
                    </div>
                    <div>
                      <p className="font-label-md text-label-md text-on-surface-variant text-xs">{s.label}</p>
                      <p className="font-headline-sm text-headline-sm text-on-surface font-bold">{s.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {overview?.recentUsers?.length > 0 && (
                <div className="glass-card rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-outline-variant/20 bg-surface-container-low/50">
                    <h3 className="font-headline-sm text-headline-sm">Recent Registrations</h3>
                  </div>
                  <div className="divide-y divide-outline-variant/10">
                    {overview.recentUsers.map((u) => (
                      <div key={u._id} className="flex items-center gap-4 px-6 py-3">
                        <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-white text-sm font-bold">
                          {u.name?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-label-md font-semibold text-on-surface truncate">{u.name}</p>
                          <p className="text-xs text-outline">{u.email}</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${PLAN_COLORS[u.subscriptionType] || ''}`}>{u.subscriptionType}</span>
                        <span className="text-xs text-outline">{timeAgo(u.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant">search</span>
              <input
                className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant/20 rounded-xl text-body-sm text-on-surface focus:border-primary outline-none shadow-sm"
                placeholder="Search users by name or email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchUsers(1)}
              />
            </div>
            <button onClick={() => fetchUsers(1)} className="px-5 py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90">Search</button>
          </div>

          {loading ? (
            <div className="glass-card rounded-xl p-6 animate-pulse h-64" />
          ) : (
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-label-md text-outline uppercase tracking-wider bg-surface-container-low/50 text-xs">
                      <th className="px-6 py-3">User</th>
                      <th className="px-6 py-3">Role</th>
                      <th className="px-6 py-3">Plan</th>
                      <th className="px-6 py-3">Joined</th>
                      <th className="px-6 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/10">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-surface-container-low/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                              {u.name?.charAt(0) || '?'}
                            </div>
                            <div>
                              <p className="font-label-md font-semibold text-on-surface text-sm">{u.name}</p>
                              <p className="text-xs text-outline">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={u.role}
                            onChange={e => handleUpdateUser(u._id, { role: e.target.value })}
                            className={`text-[10px] font-bold px-2 py-1 rounded-full border-0 outline-none cursor-pointer ${ROLE_COLORS[u.role] || ''}`}
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={u.subscriptionType}
                            onChange={e => handleUpdateUser(u._id, { subscriptionType: e.target.value })}
                            className={`text-[10px] font-bold px-2 py-1 rounded-full border-0 outline-none cursor-pointer ${PLAN_COLORS[u.subscriptionType] || ''}`}
                          >
                            <option value="free">Free</option>
                            <option value="premium">Premium</option>
                            <option value="enterprise">Enterprise</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-xs text-outline">{timeAgo(u.createdAt)}</td>
                        <td className="px-6 py-4">
                          <button onClick={() => handleDeleteUser(u._id)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-outline-variant hover:text-red-500 hover:bg-red-50 transition-colors">
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pagination.pages > 1 && (
                <div className="flex justify-center gap-2 p-4 border-t border-outline-variant/10">
                  <button onClick={() => fetchUsers(pagination.page - 1)} disabled={pagination.page <= 1}
                    className="px-4 py-1.5 bg-surface border border-outline-variant/20 rounded-lg text-sm disabled:opacity-50 hover:bg-surface-container-low">Prev</button>
                  <span className="px-3 py-1.5 text-sm text-on-surface-variant">{pagination.page}/{pagination.pages}</span>
                  <button onClick={() => fetchUsers(pagination.page + 1)} disabled={pagination.page >= pagination.pages}
                    className="px-4 py-1.5 bg-surface border border-outline-variant/20 rounded-lg text-sm disabled:opacity-50 hover:bg-surface-container-low">Next</button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Content Tab */}
      {tab === 'content' && (
        loading ? <div className="glass-card rounded-xl p-6 animate-pulse h-64" /> : (
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant/20 bg-surface-container-low/50 flex justify-between items-center">
              <h3 className="font-headline-sm text-headline-sm">Articles ({pagination.total})</h3>
            </div>
            <div className="divide-y divide-outline-variant/10">
              {content.map((art) => (
                <div key={art._id} className="flex items-center gap-4 px-6 py-3 hover:bg-surface-container-low/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-label-md font-semibold text-on-surface text-sm truncate">{art.title}</p>
                    <p className="text-xs text-outline">{art.source} • {art.category} • {timeAgo(art.publishedAt)}</p>
                  </div>
                  {art.sentiment && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                      art.sentiment === 'Positive' ? 'bg-green-100 text-green-700' :
                      art.sentiment === 'Negative' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                    }`}>{art.sentiment}</span>
                  )}
                  <button onClick={() => handleDeleteContent(art._id)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg text-outline-variant hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0">
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              ))}
            </div>
            {pagination.pages > 1 && (
              <div className="flex justify-center gap-2 p-4 border-t border-outline-variant/10">
                <button onClick={() => fetchContent(pagination.page - 1)} disabled={pagination.page <= 1}
                  className="px-4 py-1.5 bg-surface border border-outline-variant/20 rounded-lg text-sm disabled:opacity-50">Prev</button>
                <span className="px-3 py-1.5 text-sm text-on-surface-variant">{pagination.page}/{pagination.pages}</span>
                <button onClick={() => fetchContent(pagination.page + 1)} disabled={pagination.page >= pagination.pages}
                  className="px-4 py-1.5 bg-surface border border-outline-variant/20 rounded-lg text-sm disabled:opacity-50">Next</button>
              </div>
            )}
          </div>
        )
      )}
    </>
  );
}
