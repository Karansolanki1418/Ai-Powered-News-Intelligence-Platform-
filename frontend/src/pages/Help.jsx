import { useState } from 'react';

const FAQ = [
  { q: 'How does the AI sentiment analysis work?', a: 'Datastraw uses OpenAI to analyze each article and classify it as Positive, Negative, or Neutral based on the content, context, and key phrases. It also generates a confidence score and 3–5 key insights per article.' },
  { q: 'How often is the news feed updated?', a: 'The news feed is refreshed every 2 hours automatically via a scheduled job. You can also manually trigger a refresh from the News Feed page.' },
  { q: 'What categories are available?', a: 'Technology, Finance & Markets, AI & Robotics, Healthcare Tech, Government, Science, Entertainment, Sports, and General. You can select your preferred categories in Settings → Preferences.' },
  { q: 'How do I upgrade my subscription?', a: 'Go to Settings → Subscription or click "Explore Plans" anywhere in the app. You can upgrade to Premium or Enterprise from there.' },
  { q: 'Can I export my saved articles?', a: 'Article export is coming in a future release. For now, you can access saved articles and read them via the original source link.' },
  { q: 'How do alerts work?', a: 'Create keyword, category, source, or sentiment alerts. When new articles match your criteria, you will be notified. Email notifications can be enabled per alert.' },
  { q: 'Is my data private?', a: 'Yes. Your preferences, saved articles, and alerts are stored securely in your account and are never shared with third parties.' },
  { q: 'How do I become an admin?', a: 'Contact support to request admin access. Admins have access to user management, content moderation, and platform analytics.' },
];

export default function Help() {
  const [openFaq, setOpenFaq] = useState(null);
  const [supportForm, setSupportForm] = useState({ subject: '', message: '', type: 'general' });
  const [submitted, setSubmitted] = useState(false);

  const handleSupport = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 5000);
    setSupportForm({ subject: '', message: '', type: 'general' });
  };

  return (
    <>
      <div>
        <h2 className="font-headline-lg text-headline-lg text-on-surface">Help & Support</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">Answers, documentation, and support for Datastraw Technologies.</p>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
        {[
          { icon: 'article', label: 'Getting Started', desc: 'Setup guide' },
          { icon: 'lightbulb', label: 'AI Features', desc: 'AI explained' },
          { icon: 'notifications', label: 'Alerts Guide', desc: 'Custom triggers' },
          { icon: 'workspace_premium', label: 'Subscription', desc: 'Plans & billing' },
        ].map((item, i) => (
          <div key={i} className="glass-card rounded-xl p-6 flex flex-col items-center text-center gap-3 hover:shadow-md transition-shadow cursor-pointer group">
            <div className="w-12 h-12 rounded-xl bg-primary-container/20 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
              <span className="material-symbols-outlined">{item.icon}</span>
            </div>
            <div>
              <p className="font-label-md text-label-md font-semibold text-on-surface">{item.label}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant text-xs">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        {/* FAQ */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">quiz</span>
            Frequently Asked Questions
          </h3>
          {FAQ.map((item, i) => (
            <div key={i} className="glass-card rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-surface-container-low/30 transition-colors"
              >
                <span className="font-label-md text-label-md font-semibold text-on-surface pr-4">{item.q}</span>
                <span className="material-symbols-outlined text-primary flex-shrink-0 transition-transform" style={{ transform: openFaq === i ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                  expand_more
                </span>
              </button>
              {openFaq === i && (
                <div className="px-6 pb-5 border-t border-outline-variant/10">
                  <p className="font-body-md text-body-md text-on-surface-variant mt-4 leading-relaxed">{item.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contact Support */}
        <div className="space-y-4">
          <h3 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">support_agent</span>
            Contact Support
          </h3>
          <div className="glass-card rounded-xl p-6">
            {submitted ? (
              <div className="text-center py-8">
                <span className="material-symbols-outlined text-[48px] text-secondary block mb-3">check_circle</span>
                <h4 className="font-headline-sm text-headline-sm text-on-surface mb-1">Message Sent!</h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">We'll respond within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSupport} className="space-y-4">
                <div>
                  <label className="font-label-md text-label-md text-on-surface-variant block mb-1">Issue Type</label>
                  <select
                    value={supportForm.type}
                    onChange={e => setSupportForm(f => ({ ...f, type: e.target.value }))}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-3 py-2.5 text-body-sm focus:border-primary outline-none"
                  >
                    <option value="general">General Question</option>
                    <option value="bug">Bug Report</option>
                    <option value="billing">Billing Issue</option>
                    <option value="feature">Feature Request</option>
                    <option value="account">Account Problem</option>
                  </select>
                </div>
                <div>
                  <label className="font-label-md text-label-md text-on-surface-variant block mb-1">Subject</label>
                  <input
                    required
                    value={supportForm.subject}
                    onChange={e => setSupportForm(f => ({ ...f, subject: e.target.value }))}
                    placeholder="Brief description"
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-3 py-2.5 text-body-sm focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="font-label-md text-label-md text-on-surface-variant block mb-1">Message</label>
                  <textarea
                    required
                    rows={4}
                    value={supportForm.message}
                    onChange={e => setSupportForm(f => ({ ...f, message: e.target.value }))}
                    placeholder="Describe your issue in detail..."
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg px-3 py-2.5 text-body-sm focus:border-primary outline-none resize-none"
                  />
                </div>
                <button type="submit"
                  className="w-full py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 transition-all active:scale-95">
                  Send Message
                </button>
              </form>
            )}
          </div>

          <div className="glass-card rounded-xl p-6 space-y-3">
            <h4 className="font-label-md text-label-md font-semibold text-on-surface">Other Resources</h4>
            {[
              { icon: 'book', label: 'Documentation', href: '#' },
              { icon: 'video_library', label: 'Video Tutorials', href: '#' },
              { icon: 'forum', label: 'Community Forum', href: '#' },
            ].map((r, i) => (
              <a key={i} href={r.href} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-container-low transition-colors">
                <span className="material-symbols-outlined text-primary">{r.icon}</span>
                <span className="font-body-sm text-body-sm text-on-surface">{r.label}</span>
                <span className="material-symbols-outlined text-[16px] text-outline ml-auto">open_in_new</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
