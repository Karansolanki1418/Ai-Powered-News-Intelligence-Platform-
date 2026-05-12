import { useState, useEffect } from 'react';
import { aiAPI } from '../services/api';

const sentimentConfig = {
  Positive: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', bar: 'bg-green-500', icon: 'trending_up' },
  Negative: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', bar: 'bg-red-500', icon: 'trending_down' },
  Neutral:  { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-400', bar: 'bg-blue-400', icon: 'trending_flat' },
};

export default function AIInsights() {
  const [insights, setInsights] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [sentiments, setSentiments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('insights');
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [ir, sr, sentR, statsR] = await Promise.all([
        aiAPI.getInsights(15),
        aiAPI.getSummaries(15),
        aiAPI.getSentiments(20),
        aiAPI.getStats ? aiAPI.getStats() : Promise.resolve({ data: null }),
      ]);
      setInsights(ir.data.articles || []);
      setSummaries(sr.data.articles || []);
      setSentiments(sentR.data.articles || []);
      if (statsR.data) setStats(statsR.data);
    } catch (err) {
      console.error('AI fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 5000);
  };

  const triggerProcessing = async () => {
    setProcessing(true);
    try {
      const res = await aiAPI.triggerProcessing();
      const { processed, totalArticles } = res.data;

      if (totalArticles === 0) {
        showToast('Database is empty — news fetch is still running. Check back in 30 seconds.', 'warn');
      } else if (processed > 0) {
        showToast(`✓ AI processed ${processed} articles successfully`, 'success');
        await fetchAll();
      } else {
        showToast(`All ${totalArticles} articles already processed`, 'info');
        await fetchAll();
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Processing failed';
      if (msg.includes('timeout')) {
        showToast('Processing is taking longer than expected. Results will appear shortly — please refresh in 30s.', 'warn');
      } else {
        showToast(`Error: ${msg}`, 'error');
      }
    } finally {
      setProcessing(false);
    }
  };

  const timeAgo = (d) => {
    if (!d) return '';
    const h = Math.floor((Date.now() - new Date(d)) / 3600000);
    return h < 1 ? 'Just now' : h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`;
  };

  const tabs = [
    { id: 'insights', label: 'Key Insights', icon: 'lightbulb', count: insights.length },
    { id: 'summaries', label: 'AI Summaries', icon: 'summarize', count: summaries.length },
    { id: 'sentiments', label: 'Sentiment Feed', icon: 'sentiment_satisfied', count: sentiments.length },
  ];

  const toastStyle = {
    success: 'bg-inverse-surface text-inverse-on-surface',
    error: 'bg-red-600 text-white',
    warn: 'bg-amber-500 text-white',
    info: 'bg-blue-600 text-white',
  }[toast.type] || 'bg-inverse-surface text-inverse-on-surface';

  return (
    <>
      {toast.msg && (
        <div className={`fixed top-6 right-6 z-50 px-6 py-3 rounded-xl shadow-xl font-label-md max-w-sm ${toastStyle}`}>
          {toast.msg}
        </div>
      )}

      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">AI Insights</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Powered by OpenAI — summaries, sentiments, and key takeaways.
          </p>
        </div>
        <button
          onClick={triggerProcessing}
          disabled={processing}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-xl font-label-md shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-60 transition-all active:scale-95"
        >
          <span className={`material-symbols-outlined text-[18px] ${processing ? 'animate-spin' : ''}`}>
            {processing ? 'autorenew' : 'auto_awesome'}
          </span>
          {processing ? 'Processing...' : 'Run AI Insights'}
        </button>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
          {[
            { label: 'Total Articles', value: stats.totalArticles, icon: 'article', cls: 'text-primary bg-primary/10' },
            { label: 'AI Processed', value: stats.aiProcessed, icon: 'auto_awesome', cls: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
            { label: 'Pending', value: stats.unprocessed, icon: 'hourglass_empty', cls: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
            { label: 'Positive Sentiment', value: stats.sentimentBreakdown?.positive || 0, icon: 'trending_up', cls: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
          ].map((s, i) => (
            <div key={i} className="glass-card rounded-xl p-5 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.cls}`}>
                <span className="material-symbols-outlined text-[18px]">{s.icon}</span>
              </div>
              <div>
                <p className="font-label-md text-label-md text-on-surface-variant text-xs">{s.label}</p>
                <p className="font-headline-sm text-headline-sm text-on-surface font-bold">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty DB Notice */}
      {stats && stats.totalArticles === 0 && (
        <div className="glass-card rounded-xl p-6 border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 flex items-start gap-4">
          <span className="material-symbols-outlined text-amber-600 text-[28px] flex-shrink-0">info</span>
          <div>
            <p className="font-label-md text-label-md font-semibold text-amber-800 dark:text-amber-300">Database is empty</p>
            <p className="font-body-sm text-body-sm text-amber-700 dark:text-amber-400 mt-1">
              The news fetch is running in the background. Articles will appear shortly.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-container-low rounded-xl p-1 w-fit">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg font-label-md text-label-md transition-all ${
              activeTab === tab.id ? 'bg-surface shadow-sm text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}>
            <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
            {tab.label}
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-primary/10 text-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="glass-card rounded-xl p-6 animate-pulse space-y-3">
              <div className="h-4 bg-surface-container-highest rounded w-3/4" />
              <div className="h-3 bg-surface-container-highest rounded w-full" />
              <div className="h-3 bg-surface-container-highest rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* KEY INSIGHTS TAB */}
          {activeTab === 'insights' && (
            insights.length === 0 ? (
              <div className="glass-card rounded-2xl p-16 text-center">
                <span className="material-symbols-outlined text-[72px] text-outline-variant block mb-4">lightbulb</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">No insights yet</h3>
                <p className="font-body-md text-body-md text-on-surface-variant mb-6">
                  {stats?.totalArticles === 0
                    ? 'Waiting for news articles to load.'
                    : 'Click "Run AI Insights" to process your articles.'}
                </p>
                <button onClick={triggerProcessing} disabled={processing}
                  className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 disabled:opacity-60">
                  {processing ? 'Processing...' : 'Run AI Insights'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
                {insights.map((art) => {
                  const cfg = sentimentConfig[art.sentiment] || sentimentConfig.Neutral;
                  return (
                    <div key={art._id} className="glass-card rounded-xl p-6 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0 mr-3">
                          <span className="text-[10px] font-bold text-primary uppercase tracking-wider">{art.category}</span>
                          <h3 className="font-label-md text-label-md font-semibold text-on-surface mt-1 line-clamp-2">{art.title}</h3>
                        </div>
                        <span className={`flex-shrink-0 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold ${cfg.bg} ${cfg.text}`}>
                          <span className="material-symbols-outlined text-[12px]">{cfg.icon}</span>
                          {art.sentiment}
                        </span>
                      </div>
                      {art.insights?.length > 0 && (
                        <ul className="space-y-2 mt-4">
                          {art.insights.slice(0, 3).map((ins, j) => (
                            <li key={j} className="flex items-start gap-2 text-xs text-on-surface-variant">
                              <span className={`material-symbols-outlined text-[14px] mt-0.5 flex-shrink-0 ${cfg.text}`}>
                                {art.sentiment === 'Positive' ? 'check_circle' : art.sentiment === 'Negative' ? 'warning' : 'info'}
                              </span>
                              {ins}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-outline-variant/10">
                        <span className="text-xs text-outline">{art.source} · {timeAgo(art.publishedAt)}</span>
                        <span className="text-xs font-bold text-on-surface-variant">{art.aiConfidence}% confidence</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* AI SUMMARIES TAB */}
          {activeTab === 'summaries' && (
            summaries.length === 0 ? (
              <div className="glass-card rounded-2xl p-16 text-center">
                <span className="material-symbols-outlined text-[72px] text-outline-variant block mb-4">summarize</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">No summaries yet</h3>
                <p className="font-body-md text-body-md text-on-surface-variant mb-6">
                  {stats?.totalArticles === 0 ? 'Waiting for articles to load...' : 'Click "Run AI Insights" to generate summaries.'}
                </p>
                <button onClick={triggerProcessing} disabled={processing}
                  className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 disabled:opacity-60">
                  {processing ? 'Processing...' : 'Run AI Insights'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {summaries.map((art) => {
                  const cfg = sentimentConfig[art.sentiment] || sentimentConfig.Neutral;
                  return (
                    <div key={art._id} className="glass-card rounded-xl p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span className="text-[10px] font-bold text-primary uppercase tracking-wider">{art.category} · {art.source}</span>
                          <h3 className="font-label-md text-label-md font-semibold text-on-surface mt-1">{art.title}</h3>
                        </div>
                        <span className={`flex-shrink-0 ml-4 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold ${cfg.bg} ${cfg.text}`}>
                          <span className="material-symbols-outlined text-[12px]">{cfg.icon}</span>
                          {art.sentiment}
                        </span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface italic border-l-4 border-primary/30 pl-4 py-2 bg-primary/5 rounded-r-lg">
                        "{art.summary}"
                      </p>
                      <div className="flex justify-between mt-3 text-xs text-outline">
                        <span>{timeAgo(art.publishedAt)}</span>
                        <span>{art.aiConfidence}% confidence</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* SENTIMENT FEED TAB */}
          {activeTab === 'sentiments' && (
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-outline-variant/20 bg-surface-container-low/50">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Sentiment Feed ({sentiments.length} articles)</h3>
              </div>
              {sentiments.length === 0 ? (
                <div className="p-16 text-center">
                  <span className="material-symbols-outlined text-[48px] text-outline-variant block mb-3">sentiment_neutral</span>
                  <p className="text-on-surface-variant mb-4">
                    {stats?.totalArticles === 0 ? 'Waiting for articles...' : 'No sentiment data yet. Run AI Insights to process.'}
                  </p>
                  <button onClick={triggerProcessing} disabled={processing}
                    className="px-6 py-2.5 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 disabled:opacity-60">
                    {processing ? 'Processing...' : 'Run AI Insights'}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-outline-variant/10">
                  {sentiments.map((art) => {
                    const cfg = sentimentConfig[art.sentiment] || sentimentConfig.Neutral;
                    const pct = Math.round(Math.abs(art.sentimentScore || 0) * 100);
                    return (
                      <div key={art._id} className="flex items-center gap-4 px-6 py-4 hover:bg-surface-container-low/30 transition-colors">
                        <span className={`material-symbols-outlined text-[20px] ${cfg.text}`}>{cfg.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-body-sm font-semibold text-on-surface truncate">{art.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden max-w-[120px]">
                              <div className={`h-full ${cfg.bar} rounded-full`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text}`}>{art.sentiment}</span>
                            <span className="text-xs text-outline">{pct}%</span>
                          </div>
                        </div>
                        <span className="text-xs text-outline flex-shrink-0">{timeAgo(art.publishedAt)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
