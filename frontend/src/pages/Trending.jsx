import { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';

const RANGE_LABELS = { '24h': 'Past 24 hours', '7d': 'Past 7 days', '30d': 'Past 30 days' };

export default function Trending() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');

  useEffect(() => { fetchData(); }, [timeRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await analyticsAPI.get({ range: timeRange });
      setAnalytics(res.data);
    } catch (err) { console.error('Trending fetch error:', err); }
    finally { setLoading(false); }
  };

  const trendingTopics = analytics?.trendingTopics || [];
  const catDist = analytics?.categoryDistribution || [];
  const maxCat = Math.max(...catDist.map(c => c.count), 1);
  const topSources = analytics?.topSources || [];
  const maxSrc = Math.max(...topSources.map(s => s.count), 1);

  const sentimentColor = (avg) => {
    if (avg > 0.1) return { text: 'text-green-600', bg: 'bg-green-100 dark:bg-green-900/30', label: 'Bullish' };
    if (avg < -0.1) return { text: 'text-red-600', bg: 'bg-red-100 dark:bg-red-900/30', label: 'Bearish' };
    return { text: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-900/30', label: 'Neutral' };
  };

  const heatmapKeywords = [
    { label: 'Generative AI', intensity: 100 }, { label: 'Quantum', intensity: 70 },
    { label: 'Web3', intensity: 45 }, { label: 'Automation', intensity: 90 },
    { label: 'Fintech', intensity: 60 }, { label: 'Metaverse', intensity: 30 },
    { label: 'BioTech', intensity: 85 }, { label: 'SaaS', intensity: 55 },
    { label: 'Cybersec', intensity: 75 }, { label: 'Clean Energy', intensity: 65 },
    { label: 'Robotics', intensity: 80 }, { label: 'DeFi', intensity: 40 },
    { label: 'Privacy', intensity: 50 }, { label: '5G', intensity: 35 },
    { label: 'Startups', intensity: 70 }, { label: 'AR/VR', intensity: 25 },
  ];

  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">Trending Topics</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Industry trends, category volumes, and emerging keywords.</p>
        </div>
        <div className="flex gap-2">
          {['24h','7d','30d'].map(r => (
            <button key={r} onClick={() => setTimeRange(r)}
              className={`px-4 py-2 rounded-lg font-label-md text-sm transition-all ${timeRange === r ? 'bg-primary text-on-primary shadow-md' : 'bg-surface-container-low border border-outline-variant/20 text-on-surface-variant hover:bg-surface-container-high'}`}>
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="glass-card rounded-xl p-6 animate-pulse h-48">
              <div className="h-4 bg-surface-container-highest rounded w-1/3 mb-4" />
              <div className="space-y-3">
                <div className="h-3 bg-surface-container-highest rounded w-full" />
                <div className="h-3 bg-surface-container-highest rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Trending Categories */}
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant/20 bg-surface-container-low/50 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">trending_up</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Trending Categories</h3>
              <span className="ml-auto text-xs text-outline">{RANGE_LABELS[timeRange]}</span>
            </div>
            {trendingTopics.length === 0 ? (
              <div className="p-12 text-center text-on-surface-variant">No trending data for this range.</div>
            ) : (
              <div className="divide-y divide-outline-variant/10">
                {trendingTopics.map((topic, i) => {
                  const cfg = sentimentColor(topic.avgSentiment || 0);
                  return (
                    <div key={i} className="flex items-center gap-4 px-6 py-4 hover:bg-surface-container-low/30 transition-colors">
                      <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">{i + 1}</span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-label-md font-semibold text-on-surface">{topic.topic}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden max-w-[200px]">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, (topic.count / (trendingTopics[0]?.count || 1)) * 100)}%` }} />
                          </div>
                          <span className="text-xs text-outline">{topic.count} articles</span>
                        </div>
                      </div>
                      <span className={`material-symbols-outlined ${cfg.text}`}>
                        {topic.avgSentiment > 0.1 ? 'trending_up' : topic.avgSentiment < -0.1 ? 'trending_down' : 'trending_flat'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
            {/* Category Volume */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-6">Category Volume</h3>
              {catDist.length === 0 ? (
                <p className="text-on-surface-variant text-center py-8">No data for this range</p>
              ) : (
                <div className="space-y-3">
                  {catDist.slice(0, 8).map((cat, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-xs text-on-surface-variant w-28 truncate flex-shrink-0">{cat.category}</span>
                      <div className="flex-1 h-2 bg-surface-container-highest rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(cat.count / maxCat) * 100}%` }} />
                      </div>
                      <span className="text-xs font-bold text-on-surface w-10 text-right">{cat.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Sources */}
            <div className="glass-card rounded-xl p-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-6">Top Sources</h3>
              {topSources.length === 0 ? (
                <p className="text-on-surface-variant text-center py-8">No data for this range</p>
              ) : (
                <div className="space-y-3">
                  {topSources.slice(0, 8).map((src, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold flex-shrink-0">{i+1}</span>
                      <span className="text-xs text-on-surface flex-1 truncate">{src.source}</span>
                      <div className="w-24 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                        <div className="h-full bg-secondary rounded-full" style={{ width: `${(src.count / maxSrc) * 100}%` }} />
                      </div>
                      <span className="text-xs font-bold text-on-surface w-8 text-right">{src.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Keyword Heatmap */}
          <div className="glass-card rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Keyword Heatmap</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Frequency and velocity of industry terms</p>
              </div>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">
              {heatmapKeywords.map((kw, i) => {
                const op = kw.intensity >= 80 ? '' : kw.intensity >= 60 ? '/70' : kw.intensity >= 40 ? '/40' : kw.intensity >= 20 ? '/20' : '/10';
                const tc = kw.intensity >= 60 ? 'text-white' : kw.intensity >= 30 ? 'text-on-surface' : 'text-outline';
                return (
                  <div key={i} className={`aspect-square bg-primary${op} rounded-lg flex items-center justify-center p-2 text-center hover:scale-105 transition-transform cursor-default`}>
                    <span className={`text-[9px] font-bold ${tc} uppercase leading-tight`}>{kw.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}
