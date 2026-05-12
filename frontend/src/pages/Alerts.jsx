import { useState, useEffect } from 'react';
import { alertsAPI } from '../services/api';

const ALERT_TYPES = [
  { value: 'keyword', label: 'Keyword', icon: 'search' },
  { value: 'category', label: 'Category', icon: 'category' },
  { value: 'source', label: 'Source', icon: 'newspaper' },
  { value: 'sentiment', label: 'Sentiment', icon: 'sentiment_satisfied' },
];

const PRESET_CATEGORIES = ['Technology','Finance & Markets','AI & Robotics','Healthcare Tech','Government','Crypto','Science'];

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'keyword', value: '', emailNotify: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => { loadAlerts(); }, []);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const [ar, sr] = await Promise.all([alertsAPI.getAll(), alertsAPI.getStats()]);
      setAlerts(ar.data.alerts || []);
      setStats(sr.data || { total: 0, active: 0 });
    } catch {}
    finally { setLoading(false); }
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleCreate = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const res = await alertsAPI.create(form);
      setAlerts(p => [res.data.alert, ...p]);
      setStats(p => ({ total: p.total + 1, active: p.active + 1 }));
      setForm({ name: '', type: 'keyword', value: '', emailNotify: true });
      setShowForm(false); showToast('Alert created');
    } catch (err) { showToast(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleToggle = async (id, isActive) => {
    try {
      const res = await alertsAPI.update(id, { isActive: !isActive });
      setAlerts(p => p.map(a => a._id === id ? res.data.alert : a));
      setStats(p => ({ ...p, active: !isActive ? p.active + 1 : p.active - 1 }));
    } catch {}
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this alert?')) return;
    try {
      await alertsAPI.delete(id);
      const del = alerts.find(a => a._id === id);
      setAlerts(p => p.filter(a => a._id !== id));
      setStats(p => ({ total: p.total - 1, active: del?.isActive ? p.active - 1 : p.active }));
      showToast('Alert deleted');
    } catch {}
  };

  return (
    <>
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-6 py-3 rounded-xl shadow-xl font-label-md">
          {toast}
        </div>
      )}

      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">Alerts & Notifications</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Custom keyword, category and sentiment triggers.</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-xl font-label-md shadow-lg shadow-primary/20 hover:opacity-90 transition-all">
          <span className="material-symbols-outlined text-[18px]">add</span>New Alert
        </button>
      </div>

      <div className="grid grid-cols-3 gap-gutter">
        {[
          { label: 'Total', value: stats.total, icon: 'notifications', cls: 'text-primary bg-primary-container/20' },
          { label: 'Active', value: stats.active, icon: 'check_circle', cls: 'text-secondary bg-secondary-container/20' },
          { label: 'Paused', value: stats.total - stats.active, icon: 'pause_circle', cls: 'text-outline bg-surface-container-high' },
        ].map((s, i) => (
          <div key={i} className="glass-card rounded-xl p-6 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.cls}`}>
              <span className="material-symbols-outlined">{s.icon}</span>
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface-variant">{s.label}</p>
              <p className="font-headline-md text-headline-md text-on-surface font-bold">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-surface rounded-2xl p-8 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-headline-sm text-headline-sm">Create Alert</h3>
              <button onClick={() => setShowForm(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-low">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant block mb-1">Alert Name *</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. AI News Alert"
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-4 py-2.5 font-body-sm focus:border-primary outline-none transition-all" />
              </div>
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant block mb-2">Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALERT_TYPES.map(t => (
                    <button key={t.value} type="button" onClick={() => setForm(f => ({ ...f, type: t.value, value: '' }))}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border font-label-md text-sm transition-all ${form.type === t.value ? 'border-primary bg-primary/5 text-primary' : 'border-outline-variant/20 text-on-surface-variant hover:bg-surface-container-low'}`}>
                      <span className="material-symbols-outlined text-[18px]">{t.icon}</span>{t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="font-label-md text-label-md text-on-surface-variant block mb-1">Value *</label>
                {form.type === 'category' ? (
                  <select required value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-4 py-2.5 font-body-sm focus:border-primary outline-none">
                    <option value="">Select...</option>
                    {PRESET_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : form.type === 'sentiment' ? (
                  <select required value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-4 py-2.5 font-body-sm focus:border-primary outline-none">
                    <option value="">Select...</option>
                    {['Positive','Negative','Neutral'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                ) : (
                  <input required value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))}
                    placeholder={form.type === 'source' ? 'e.g. Reuters' : 'e.g. artificial intelligence'}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-4 py-2.5 font-body-sm focus:border-primary outline-none" />
                )}
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.emailNotify} onChange={e => setForm(f => ({ ...f, emailNotify: e.target.checked }))}
                  className="rounded text-primary border-outline-variant" />
                <span className="font-body-sm text-body-sm text-on-surface">Email notifications</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 py-2.5 border border-outline-variant/30 rounded-xl font-label-md text-on-surface-variant hover:bg-surface-container-low">Cancel</button>
                <button type="submit" disabled={saving}
                  className="flex-1 py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 disabled:opacity-50">
                  {saving ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">{Array(4).fill(0).map((_, i) => (
          <div key={i} className="glass-card rounded-xl p-5 animate-pulse flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-surface-container-highest" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-surface-container-highest rounded w-1/3" />
              <div className="h-3 bg-surface-container-highest rounded w-1/2" />
            </div>
          </div>
        ))}</div>
      ) : alerts.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 text-center">
          <span className="material-symbols-outlined text-[72px] text-outline-variant block mb-4">notifications_off</span>
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">No alerts yet</h3>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">Create alerts to stay notified about relevant news.</p>
          <button onClick={() => setShowForm(true)}
            className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90">
            Create Your First Alert
          </button>
        </div>
      ) : (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-outline-variant/20 bg-surface-container-low/50">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Your Alerts ({alerts.length})</h3>
          </div>
          <div className="divide-y divide-outline-variant/10">
            {alerts.map((alert) => (
              <div key={alert._id} className="flex items-center gap-4 px-6 py-4 hover:bg-surface-container-low/30 transition-colors">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${alert.isActive ? 'bg-primary-container/20 text-primary' : 'bg-surface-container-high text-outline'}`}>
                  <span className="material-symbols-outlined">{ALERT_TYPES.find(t => t.value === alert.type)?.icon || 'notifications'}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-label-md text-label-md font-semibold text-on-surface truncate">{alert.name}</p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${alert.isActive ? 'bg-green-100 text-green-700' : 'bg-surface-container-high text-outline'}`}>
                      {alert.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {ALERT_TYPES.find(t => t.value === alert.type)?.label}: <strong>{alert.value}</strong>
                    {alert.emailNotify && <span className="ml-2 text-[10px] text-primary">• Email</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={alert.isActive} onChange={() => handleToggle(alert._id, alert.isActive)} className="sr-only peer" />
                    <div className="w-10 h-5 bg-surface-variant rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary" />
                  </label>
                  <button onClick={() => handleDelete(alert._id)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-outline-variant hover:text-red-500 hover:bg-red-50 transition-colors">
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
