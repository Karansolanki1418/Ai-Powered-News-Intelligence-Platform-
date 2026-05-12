import { useState, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';

const ALL_CATEGORIES = [
  'Technology', 'Finance & Markets', 'AI & Robotics', 'Healthcare Tech',
  'Government', 'Science', 'Crypto', 'Startups', 'Politics',
  'Sports', 'Entertainment', 'Global News', 'Business',
];

const TABS = [
  { id: 'profile', label: 'Profile', icon: 'person' },
  { id: 'preferences', label: 'News Preferences', icon: 'tune' },
  { id: 'notifications', label: 'Notifications', icon: 'notifications' },
  { id: 'security', label: 'Security', icon: 'security' },
  { id: 'subscription', label: 'Subscription', icon: 'workspace_premium' },
];

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  // Profile form
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    title: user?.title || '',
    organization: user?.organization || '',
    bio: user?.bio || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  // Avatar
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // Password form
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);

  // Preferences
  const [selectedCats, setSelectedCats] = useState(user?.preferences?.categories || ['Technology', 'AI & Robotics']);
  const [prefSaving, setPrefSaving] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState({
    breakingNewsAlerts: user?.preferences?.breakingNewsAlerts ?? true,
    aiInsightsDigest: user?.preferences?.aiInsightsDigest ?? true,
    collaboratorActivity: user?.preferences?.collaboratorActivity ?? false,
    emailAlerts: user?.preferences?.emailAlerts ?? true,
    pushNotifications: user?.preferences?.pushNotifications ?? true,
    industryAlerts: user?.preferences?.industryAlerts ?? true,
  });
  const [notifSaving, setNotifSaving] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 3500);
  };

  // --- Avatar handlers ---
  const handleAvatarSelect = (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be under 5 MB', 'error');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      showToast('Only JPEG, PNG, GIF, WebP allowed', 'error');
      return;
    }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setAvatarPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = async () => {
    if (!avatarFile) return;
    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', avatarFile);
      const { data } = await authAPI.uploadAvatar(formData);
      if (data.user) updateUser(data.user);
      setAvatarFile(null);
      showToast('Profile picture updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) handleAvatarSelect(e.dataTransfer.files[0]);
  }, []);

  // --- Profile save ---
  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile({
        name: form.name, title: form.title, organization: form.organization,
        bio: form.bio, phone: form.phone,
      });
      if (data.user) updateUser(data.user);
      showToast('Profile updated successfully');
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error');
    } finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('Passwords do not match', 'error'); return;
    }
    if (pwForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error'); return;
    }
    setPwSaving(true);
    try {
      await authAPI.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password changed successfully');
    } catch (err) {
      showToast(err.response?.data?.message || 'Password change failed', 'error');
    } finally { setPwSaving(false); }
  };

  const handleSavePreferences = async () => {
    setPrefSaving(true);
    try {
      const { data } = await authAPI.updatePreferences({ categories: selectedCats });
      if (data.user) updateUser(data.user);
      showToast('News preferences saved');
    } catch (err) {
      showToast('Failed to save preferences', 'error');
    } finally { setPrefSaving(false); }
  };

  const handleSaveNotifications = async () => {
    setNotifSaving(true);
    try {
      const { data } = await authAPI.updatePreferences(notifications);
      if (data.user) updateUser(data.user);
      showToast('Notification settings saved');
    } catch (err) {
      showToast('Failed to save notifications', 'error');
    } finally { setNotifSaving(false); }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) return;
    logout();
    navigate('/login');
  };

  const toggleCat = (cat) => {
    setSelectedCats(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  const Toggle = ({ checked, onChange }) => (
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="sr-only peer" />
      <div className="w-11 h-6 bg-surface-variant rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
    </label>
  );

  return (
    <>
      {/* Toast */}
      {toast.msg && (
        <div className={`fixed top-6 right-6 z-50 px-6 py-3 rounded-xl shadow-xl font-label-md transition-all ${toast.type === 'error' ? 'bg-error text-white' : 'bg-inverse-surface text-inverse-on-surface'}`}>
          {toast.msg}
        </div>
      )}

      <div>
        <h2 className="font-headline-lg text-headline-lg text-on-surface">Account Settings</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">Manage your profile, preferences, notifications, and security.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
        {/* Tab Sidebar */}
        <div className="lg:col-span-3">
          <div className="glass-card rounded-xl overflow-hidden">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-5 py-4 text-left transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary/5 text-primary border-l-4 border-primary font-semibold'
                    : 'text-on-surface-variant hover:bg-surface-container-low border-l-4 border-transparent'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" style={activeTab === tab.id ? { fontVariationSettings: "'FILL' 1" } : undefined}>{tab.icon}</span>
                <span className="font-label-md text-label-md">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="lg:col-span-9 space-y-gutter">

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="glass-card rounded-xl p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-headline-sm text-headline-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">person</span>Profile Details
                </h3>
                <button onClick={handleSaveProfile} disabled={saving}
                  className="px-5 py-2 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 transition-all disabled:opacity-50 active:scale-95">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
              <div className="flex flex-col md:flex-row gap-8">
                {/* Avatar upload with drag/drop */}
                <div className="flex-shrink-0 flex flex-col items-center gap-3">
                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative w-28 h-28 rounded-2xl overflow-hidden ring-4 cursor-pointer group transition-all ${
                      dragActive ? 'ring-primary/40 scale-105' : 'ring-primary/10 hover:ring-primary/30'
                    }`}
                  >
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-primary-container flex items-center justify-center text-white text-4xl font-bold">
                        {form.name?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="material-symbols-outlined text-white text-[24px]">photo_camera</span>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      className="hidden"
                      onChange={(e) => handleAvatarSelect(e.target.files[0])}
                    />
                  </div>
                  {avatarFile && (
                    <button onClick={handleAvatarUpload} disabled={avatarUploading}
                      className="px-4 py-1.5 bg-secondary text-on-secondary rounded-lg text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-all">
                      {avatarUploading ? 'Uploading...' : 'Upload Photo'}
                    </button>
                  )}
                  <p className="text-[10px] text-outline text-center">Click or drag to upload<br />Max 5 MB • JPG, PNG, GIF, WebP</p>
                  <p className="font-label-md text-label-md font-bold text-on-surface">{form.name}</p>
                  <p className="font-body-sm text-body-sm text-outline">{form.title || 'No title set'}</p>
                </div>
                {/* Form fields */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: 'Full Name', key: 'name', type: 'text' },
                    { label: 'Email Address', key: 'email', type: 'email', disabled: true },
                    { label: 'Professional Title', key: 'title', type: 'text' },
                    { label: 'Organization', key: 'organization', type: 'text' },
                    { label: 'Phone Number', key: 'phone', type: 'tel' },
                  ].map(f => (
                    <div key={f.key} className="space-y-1">
                      <label className="font-label-md text-label-md text-on-surface-variant block">{f.label}</label>
                      <input
                        type={f.type}
                        value={form[f.key]}
                        disabled={f.disabled}
                        onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                        className={`w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-4 py-2.5 font-body-sm text-on-surface focus:border-primary outline-none transition-all ${f.disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                      />
                    </div>
                  ))}
                  <div className="md:col-span-2 space-y-1">
                    <label className="font-label-md text-label-md text-on-surface-variant block">Bio</label>
                    <textarea
                      rows={3}
                      value={form.bio}
                      onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-4 py-2.5 font-body-sm text-on-surface focus:border-primary outline-none transition-all resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PREFERENCES TAB */}
          {activeTab === 'preferences' && (
            <div className="glass-card rounded-xl p-8 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-headline-sm text-headline-sm flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">tune</span>News Categories
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                    Select topics you want to see in your personalized feed. ({selectedCats.length} selected)
                  </p>
                </div>
                <button onClick={handleSavePreferences} disabled={prefSaving}
                  className="px-5 py-2 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 disabled:opacity-50 active:scale-95 transition-all">
                  {prefSaving ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {ALL_CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => toggleCat(cat)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border font-label-md text-label-md text-sm transition-all ${
                      selectedCats.includes(cat)
                        ? 'border-primary bg-primary/8 text-primary ring-2 ring-primary/20'
                        : 'border-outline-variant/20 text-on-surface-variant hover:border-primary/40 hover:bg-surface-container-low'
                    }`}
                  >
                    {selectedCats.includes(cat) && (
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    )}
                    {cat}
                  </button>
                ))}
              </div>
              {selectedCats.length === 0 && (
                <p className="text-sm text-error text-center">Please select at least one category.</p>
              )}
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="glass-card rounded-xl p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-headline-sm text-headline-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">notifications</span>Notification Settings
                </h3>
                <button onClick={handleSaveNotifications} disabled={notifSaving}
                  className="px-5 py-2 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 disabled:opacity-50 active:scale-95 transition-all">
                  {notifSaving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
              <div className="space-y-4">
                {[
                  { key: 'breakingNewsAlerts', label: 'Breaking News Alerts', desc: 'Get notified for breaking and high-priority news' },
                  { key: 'aiInsightsDigest', label: 'AI Insights Digest', desc: 'Daily AI-powered insight summaries' },
                  { key: 'industryAlerts', label: 'Industry Alerts', desc: 'Notifications for your selected categories' },
                  { key: 'emailAlerts', label: 'Email Notifications', desc: 'Receive alerts to your registered email' },
                  { key: 'pushNotifications', label: 'Push Notifications', desc: 'Browser push notifications' },
                  { key: 'collaboratorActivity', label: 'Collaborator Activity', desc: 'Updates from team members and collaborators' },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl border border-outline-variant/10">
                    <div>
                      <p className="font-label-md text-label-md font-semibold text-on-surface">{item.label}</p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">{item.desc}</p>
                    </div>
                    <Toggle
                      checked={notifications[item.key]}
                      onChange={val => setNotifications(p => ({ ...p, [item.key]: val }))}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECURITY TAB */}
          {activeTab === 'security' && (
            <div className="space-y-gutter">
              <div className="glass-card rounded-xl p-8 space-y-6">
                <h3 className="font-headline-sm text-headline-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">key</span>Change Password
                </h3>
                <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                  {[
                    { key: 'currentPassword', label: 'Current Password', showKey: 'current' },
                    { key: 'newPassword', label: 'New Password', showKey: 'new' },
                    { key: 'confirmPassword', label: 'Confirm New Password', showKey: 'confirm' },
                  ].map(f => (
                    <div key={f.key} className="space-y-1">
                      <label className="font-label-md text-label-md text-on-surface-variant block">{f.label}</label>
                      <div className="relative">
                        <input
                          type={showPw[f.showKey] ? 'text' : 'password'}
                          required
                          value={pwForm[f.key]}
                          onChange={e => setPwForm(p => ({ ...p, [f.key]: e.target.value }))}
                          placeholder="••••••••"
                          className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-4 py-2.5 pr-10 font-body-sm text-on-surface focus:border-primary outline-none transition-all"
                        />
                        <button type="button"
                          onClick={() => setShowPw(p => ({ ...p, [f.showKey]: !p[f.showKey] }))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-outline-variant hover:text-primary transition-colors">
                          <span className="material-symbols-outlined text-[20px]">{showPw[f.showKey] ? 'visibility_off' : 'visibility'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                  <button type="submit" disabled={pwSaving}
                    className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 disabled:opacity-50 transition-all active:scale-95">
                    {pwSaving ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              </div>

              <div className="glass-card rounded-xl p-8 space-y-4">
                <h3 className="font-headline-sm text-headline-sm flex items-center gap-2 text-red-600">
                  <span className="material-symbols-outlined">delete_forever</span>Danger Zone
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Deleting your account is permanent and cannot be undone.
                </p>
                <button onClick={handleDeleteAccount}
                  className="px-6 py-2.5 border-2 border-red-300 text-red-600 rounded-xl font-label-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-all active:scale-95">
                  Delete My Account
                </button>
              </div>
            </div>
          )}

          {/* SUBSCRIPTION TAB */}
          {activeTab === 'subscription' && (
            <div className="glass-card rounded-xl p-8 space-y-6">
              <h3 className="font-headline-sm text-headline-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">workspace_premium</span>Subscription
              </h3>
              <div className="flex items-center gap-6 p-6 bg-surface-container-low rounded-xl">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-[36px]" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
                </div>
                <div>
                  <p className="font-label-md text-label-md text-on-surface-variant">Current Plan</p>
                  <p className="font-headline-md text-headline-md text-on-surface font-bold capitalize">{user?.subscriptionType || 'Free'}</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Status: <span className="text-green-600 font-semibold capitalize">{user?.subscriptionStatus || 'active'}</span>
                    {user?.subscriptionExpiryDate && ` • Renews ${new Date(user.subscriptionExpiryDate).toLocaleDateString()}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/subscription')}
                className="w-full py-3 bg-primary text-on-primary rounded-xl font-label-md text-base shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all">
                Manage Subscription & View Plans
              </button>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
