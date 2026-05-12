import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsAPI, aiAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { exportJSON, exportCSV, exportXLSX, exportPDF } from '../utils/exportAnalytics';

const RANGE_OPTIONS = [
  { value: '30d', label: 'Last 30 Days' },
  { value: '70d', label: 'Last 70 Days' },
  { value: '90d', label: 'Last 90 Days' },
];

export default function Analytics() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30d');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportToast, setExportToast] = useState('');
  const dropRef = useRef(null);
  const exportRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropdownOpen(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setExportOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch analytics data when dateRange changes (stale-while-revalidate)
  useEffect(() => {
    let cancelled = false;
    const fetchAnalytics = async () => {
      // Only show full loading on first load (stale-while-revalidate)
      if (!analytics) setLoading(true);
      try {
        const analyticsRes = await analyticsAPI.get({ range: dateRange });
        if (!cancelled) {
          setAnalytics(analyticsRes.data);
        }
      } catch (err) {
        console.error('Analytics fetch error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchAnalytics();
    return () => { cancelled = true; };
  }, [dateRange]);

  // Fetch AI insights independently (once on mount, not tied to date range)
  useEffect(() => {
    let cancelled = false;
    const fetchInsights = async () => {
      try {
        const insightsRes = await aiAPI.getInsights(5);
        if (!cancelled) {
          setInsights(insightsRes.data.articles || []);
        }
      } catch (err) {
        console.error('Insights fetch error:', err);
      }
    };
    fetchInsights();
    return () => { cancelled = true; };
  }, []);

  const currentLabel = RANGE_OPTIONS.find(o => o.value === dateRange)?.label || 'Last 30 Days';

  // ── Export handlers ──────────────────────────────────────────────
  const handleExport = (format) => {
    if (!analytics) return;
    const userName = user?.name || 'Unknown';
    try {
      switch (format) {
        case 'pdf': exportPDF(analytics, dateRange, userName); break;
        case 'xlsx': exportXLSX(analytics, dateRange, userName); break;
        case 'csv': exportCSV(analytics, dateRange, userName); break;
        case 'json': exportJSON(analytics, dateRange, userName); break;
      }
      setExportToast(`${format.toUpperCase()} exported successfully!`);
      setTimeout(() => setExportToast(''), 3000);
    } catch (err) {
      setExportToast('Export failed');
      setTimeout(() => setExportToast(''), 3000);
    }
    setExportOpen(false);
  };

  // ── Dynamic KPI cards (all from API) ─────────────────────────────
  const volChange = analytics?.comparison?.volumeChange ?? 0;
  const sentChange = analytics?.comparison?.sentimentChange ?? 0;
  const totalKw = analytics?.totalKeywords || 0;
  const kwDisplay = totalKw >= 1000 ? `${(totalKw / 1000).toFixed(1)}k` : totalKw;

  const metricCards = [
    {
      icon: 'database', iconBg: 'bg-primary-container/20', iconColor: 'text-primary',
      badge: `${volChange >= 0 ? '+' : ''}${volChange}%`,
      badgeClass: volChange >= 0 ? 'text-secondary bg-secondary-container/10' : 'text-error bg-error-container/10',
      label: 'Total Volume',
      value: analytics?.totalArticles ?? 0,
    },
    {
      icon: 'sentiment_satisfied', iconBg: 'bg-secondary/10', iconColor: 'text-secondary',
      badge: `${sentChange >= 0 ? '+' : ''}${sentChange}`,
      badgeClass: sentChange >= 0 ? 'text-secondary bg-secondary-container/10' : 'text-error bg-error-container/10',
      label: 'Sentiment Score',
      value: analytics?.sentimentPercentages?.positive
        ? (analytics.sentimentPercentages.positive * 1.16).toFixed(1)
        : '0',
    },
    {
      icon: 'key_visualizer', iconBg: 'bg-primary-container/20', iconColor: 'text-primary',
      badge: totalKw > 0 ? 'Active' : 'None',
      badgeClass: 'text-on-surface-variant bg-surface-container-highest',
      label: 'Active Keywords',
      value: kwDisplay,
    },
    {
      icon: 'warning', iconBg: 'bg-error-container/20', iconColor: 'text-error',
      badge: (analytics?.anomalyCount || 0) > 0 ? 'Alert' : 'Clear',
      badgeClass: (analytics?.anomalyCount || 0) > 0 ? 'text-error bg-error-container/30' : 'text-secondary bg-secondary-container/10',
      label: 'Anomalies',
      value: String(analytics?.anomalyCount ?? 0).padStart(2, '0'),
    },
  ];

  const catDist = analytics?.categoryDistribution || [];
  const maxCat = Math.max(...catDist.map(c => c.count), 1);
  const topKeywords = analytics?.topKeywords || [];

  // ── Skeleton loader ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-lg">
        <div className="flex justify-between items-end">
          <div>
            <div className="h-8 bg-surface-container-highest rounded w-56 animate-pulse" />
            <div className="h-4 bg-surface-container-highest rounded w-80 mt-2 animate-pulse" />
          </div>
          <div className="flex gap-2">
            <div className="h-10 w-36 bg-surface-container-highest rounded-lg animate-pulse" />
            <div className="h-10 w-32 bg-primary/30 rounded-lg animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="glass-card p-lg rounded-xl animate-pulse h-[140px]">
              <div className="flex justify-between">
                <div className="w-10 h-10 rounded-lg bg-surface-container-highest" />
                <div className="w-14 h-5 rounded-full bg-surface-container-highest" />
              </div>
              <div className="mt-6 space-y-2">
                <div className="h-3 w-24 bg-surface-container-highest rounded" />
                <div className="h-8 w-16 bg-surface-container-highest rounded" />
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
          <div className="lg:col-span-2 glass-card rounded-xl animate-pulse h-72" />
          <div className="glass-card rounded-xl animate-pulse h-72" />
        </div>
        <div className="glass-card rounded-xl animate-pulse h-48" />
      </div>
    );
  }

  return (
    <>
      {/* Export toast */}
      {exportToast && (
        <div className="fixed top-6 right-6 z-50 px-6 py-3 rounded-xl shadow-xl bg-inverse-surface text-inverse-on-surface font-label-md flex items-center gap-2 animate-[slideIn_0.3s_ease-out]">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {exportToast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Analytics & Trends</h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Deep dive into real-time intelligence and behavioral metrics.
            <span className="text-primary font-semibold ml-2">
              {analytics?.totalArticles || 0} articles in {analytics?.days || 30} days
            </span>
          </p>
        </div>
        <div className="flex items-center gap-sm">
          {/* Date Range Dropdown */}
          <div ref={dropRef} className="relative">
            <button
              onClick={() => setDropdownOpen(p => !p)}
              className="bg-surface-container-highest px-md py-sm rounded-lg flex items-center gap-sm text-on-surface-variant hover:bg-outline-variant/30 transition-all font-label-md text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              {currentLabel}
              <span className={`material-symbols-outlined text-[16px] transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}>expand_more</span>
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-surface rounded-xl shadow-2xl border border-outline-variant/20 overflow-hidden z-50">
                {RANGE_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => { setDateRange(opt.value); setDropdownOpen(false); }}
                    className={`w-full text-left px-4 py-3 text-sm transition-colors ${dateRange === opt.value ? 'bg-primary/10 text-primary font-semibold' : 'text-on-surface hover:bg-surface-container-low'}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Export Dropdown */}
          <div ref={exportRef} className="relative">
            <button
              onClick={() => setExportOpen(p => !p)}
              className="bg-primary px-lg py-sm rounded-lg flex items-center gap-sm text-on-primary hover:opacity-90 transition-all font-label-md text-label-md shadow-lg shadow-primary/20 active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              Export Data
              <span className={`material-symbols-outlined text-[14px] transition-transform ${exportOpen ? 'rotate-180' : ''}`}>expand_more</span>
            </button>
            {exportOpen && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-surface rounded-xl shadow-2xl border border-outline-variant/20 overflow-hidden z-50">
                {[
                  { format: 'pdf', icon: 'picture_as_pdf', label: 'PDF Report', desc: 'Branded tables' },
                  { format: 'xlsx', icon: 'table_chart', label: 'Excel (XLSX)', desc: 'Multi-sheet' },
                  { format: 'csv', icon: 'csv', label: 'CSV', desc: 'Comma-separated' },
                  { format: 'json', icon: 'data_object', label: 'JSON', desc: 'Structured data' },
                ].map(opt => (
                  <button
                    key={opt.format}
                    onClick={() => handleExport(opt.format)}
                    className="w-full text-left px-4 py-3 hover:bg-surface-container-low transition-colors flex items-center gap-3"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px]">{opt.icon}</span>
                    <div>
                      <p className="text-sm font-semibold text-on-surface">{opt.label}</p>
                      <p className="text-[10px] text-on-surface-variant">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
        {metricCards.map((card, i) => (
          <div key={i} className="glass-card p-lg rounded-xl flex flex-col justify-between min-h-[140px] transition-all hover:shadow-lg">
            <div className="flex justify-between items-start">
              <div className={`w-10 h-10 rounded-lg ${card.iconBg} flex items-center justify-center ${card.iconColor}`}>
                <span className="material-symbols-outlined">{card.icon}</span>
              </div>
              <span className={`font-label-md text-label-md ${card.badgeClass} px-sm py-xs rounded-full`}>{card.badge}</span>
            </div>
            <div className="mt-4">
              <p className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">{card.label}</p>
              <h3 className="font-headline-lg text-headline-lg text-on-surface">{card.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
        {/* Category Distribution */}
        <div className="lg:col-span-2 glass-card rounded-xl p-xl flex flex-col">
          <div className="flex justify-between items-center mb-xl">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Category Distribution</h3>
            <span className="flex items-center gap-1 text-label-md font-label-md text-on-surface-variant">
              <span className="w-2 h-2 rounded-full bg-primary"></span> Volume
            </span>
          </div>
          {catDist.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-on-surface-variant">
              <div className="text-center">
                <span className="material-symbols-outlined text-[48px] text-outline-variant">bar_chart_off</span>
                <p className="mt-2 text-sm">No category data for this period</p>
              </div>
            </div>
          ) : (
            <div className="relative" style={{ height: '220px' }}>
              <div className="absolute inset-0 flex items-end justify-between gap-3 pb-6">
                {catDist.slice(0, 6).map((cat, i) => {
                  const barH = Math.max(8, Math.round((cat.count / maxCat) * 180));
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1 group" style={{ height: '180px' }}>
                      <span className="text-[9px] text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity">{cat.count}</span>
                      <div
                        className="w-full bg-primary/20 hover:bg-primary/50 transition-all rounded-t-lg"
                        style={{ height: `${barH}px`, transition: 'height 0.5s ease' }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="absolute bottom-0 left-0 right-0 flex justify-between gap-3">
                {catDist.slice(0, 6).map((cat, i) => (
                  <div key={i} className="flex-1 text-center">
                    <span className="font-label-md text-label-md text-on-surface-variant text-[10px]">{cat.category?.substring(0, 7)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sentiment Analysis */}
        <div className="glass-card rounded-xl p-xl flex flex-col">
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-xl">Sentiment Analysis</h3>
          <div className="space-y-lg flex-1 flex flex-col justify-center">
            {[
              { label: 'Positive', value: analytics?.sentimentPercentages?.positive || 0, count: analytics?.sentimentBreakdown?.positive || 0, color: 'bg-secondary', text: 'text-secondary' },
              { label: 'Neutral', value: analytics?.sentimentPercentages?.neutral || 0, count: analytics?.sentimentBreakdown?.neutral || 0, color: 'bg-outline-variant', text: 'text-outline' },
              { label: 'Negative', value: analytics?.sentimentPercentages?.negative || 0, count: analytics?.sentimentBreakdown?.negative || 0, color: 'bg-error', text: 'text-error' },
            ].map((s, i) => (
              <div key={i} className="space-y-sm">
                <div className="flex justify-between items-center text-label-md font-label-md">
                  <span className="text-on-surface">{s.label} <span className="text-on-surface-variant text-[10px]">({s.count})</span></span>
                  <span className={`${s.text} font-bold`}>{s.value}%</span>
                </div>
                <div className="h-3 w-full bg-surface-container-highest rounded-full overflow-hidden">
                  <div className={`h-full ${s.color} rounded-full`} style={{ width: `${s.value}%`, transition: 'width 0.6s ease' }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Keyword Heatmap — dynamic from API */}
      <div className="glass-card rounded-xl p-xl overflow-hidden">
        <div className="flex justify-between items-center mb-xl">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Trending Keywords Heatmap</h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Frequency and velocity of emergent industry terms
              {topKeywords.length > 0 && <span className="text-primary ml-1">• {topKeywords.length} keywords</span>}
            </p>
          </div>
        </div>
        {topKeywords.length === 0 ? (
          <div className="text-center py-8 text-on-surface-variant">
            <span className="material-symbols-outlined text-[48px] text-outline-variant">search_off</span>
            <p className="mt-2 text-sm">No keyword data for this period. Run AI processing to generate insights.</p>
          </div>
        ) : (
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-sm">
            {topKeywords.map((kw, i) => {
              // Background intensity — higher = darker primary fill
              const bgClass = kw.intensity >= 80
                ? 'bg-primary'
                : kw.intensity >= 60 ? 'bg-primary/70'
                : kw.intensity >= 40 ? 'bg-primary/50'
                : kw.intensity >= 20 ? 'bg-primary/30'
                : 'bg-primary/20';
              // Text color — ensure contrast in both light and dark mode
              const textColor = kw.intensity >= 60
                ? 'text-on-primary'
                : kw.intensity >= 30 ? 'text-primary dark:text-on-surface'
                : 'text-primary dark:text-on-surface-variant';
              return (
                <div key={i} className={`aspect-square ${bgClass} rounded-lg flex items-center justify-center p-xs text-center hover:scale-105 transition-transform cursor-default group relative border border-outline-variant/20`}>
                  <span className={`text-[10px] font-bold ${textColor} uppercase leading-tight`}>{kw.label}</span>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-inverse-surface text-inverse-on-surface px-2 py-1 rounded text-[9px] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                    {kw.count} mentions
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Anomalies Section — only if anomalies detected */}
      {(analytics?.anomalies?.length || 0) > 0 && (
        <div className="glass-card rounded-xl p-xl overflow-hidden border-l-4 border-error">
          <div className="flex items-center gap-3 mb-lg">
            <span className="material-symbols-outlined text-error text-[24px]">warning</span>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Detected Anomalies</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{analytics.anomalies.length} unusual pattern{analytics.anomalies.length > 1 ? 's' : ''} detected in the {currentLabel.toLowerCase()} period</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
            {analytics.anomalies.map((a, i) => (
              <div key={i} className={`p-4 rounded-xl border ${a.type === 'spike' ? 'bg-error/5 border-error/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`material-symbols-outlined text-[18px] ${a.type === 'spike' ? 'text-error' : 'text-amber-600'}`}>
                    {a.type === 'spike' ? 'trending_up' : 'trending_down'}
                  </span>
                  <span className="font-label-md text-label-md font-semibold text-on-surface capitalize">{a.type}</span>
                </div>
                <p className="text-sm text-on-surface-variant">{a.date}</p>
                <p className="text-sm font-semibold text-on-surface mt-1">{a.count} articles</p>
                <p className="text-[10px] text-on-surface-variant">Avg sentiment: {a.avgSentiment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Insights Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="px-xl py-lg border-b border-outline-variant/20 flex justify-between items-center bg-surface-container-low/50">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Emerging Insights</h3>
          <span className="text-label-md font-label-md text-on-surface-variant">{insights.length} insights</span>
        </div>
        {insights.length === 0 ? (
          <div className="text-center py-12 text-on-surface-variant">
            <span className="material-symbols-outlined text-[48px] text-outline-variant">auto_awesome</span>
            <p className="mt-2 text-sm">No AI insights available. Trigger AI processing to generate.</p>
            <button onClick={() => navigate('/insights')} className="mt-3 text-primary text-sm font-semibold hover:underline">
              Go to AI Insights →
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-label-md font-label-md text-outline uppercase tracking-wider bg-surface-container-low/30">
                  <th className="px-xl py-md">Topic Cluster</th>
                  <th className="px-xl py-md">Sentiment Velocity</th>
                  <th className="px-xl py-md">Dominant Entity</th>
                  <th className="px-xl py-md">Confidence</th>
                  <th className="px-xl py-md">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {insights.map((row, i) => {
                  const isPositive = (row.sentiment === 'Positive' || row.sentimentScore > 0.1);
                  const isNegative = (row.sentiment === 'Negative' || row.sentimentScore < -0.1);
                  const dotColor = isPositive ? 'bg-secondary' : isNegative ? 'bg-error' : 'bg-primary';
                  const trendColor = isPositive ? 'text-secondary' : isNegative ? 'text-error' : 'text-primary';
                  const trendIcon = isPositive ? 'trending_up' : isNegative ? 'trending_down' : 'trending_flat';
                  const score = row.sentimentScore !== undefined ? (row.sentimentScore * 100).toFixed(1) : '0';
                  return (
                    <tr key={i} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="px-xl py-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${dotColor}`}></div>
                          <span className="font-body-sm text-body-sm font-semibold text-on-surface">{row.title}</span>
                        </div>
                      </td>
                      <td className="px-xl py-lg">
                        <div className={`flex items-center gap-1 ${trendColor}`}>
                          <span className="material-symbols-outlined text-[16px]">{trendIcon}</span>
                          <span className="font-label-md text-label-md">{Number(score) > 0 ? '+' : ''}{score}%</span>
                        </div>
                      </td>
                      <td className="px-xl py-lg">
                        <span className="bg-surface-container-highest px-3 py-1 rounded-full text-body-sm font-medium">{row.source || 'Unknown'}</span>
                      </td>
                      <td className="px-xl py-lg">
                        <div className="flex items-center gap-2">
                          <span className="font-label-md text-label-md text-on-surface-variant">{row.aiConfidence || 85}%</span>
                          <div className="w-16 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${row.aiConfidence || 85}%` }}></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-xl py-lg">
                        <button onClick={() => navigate('/insights')} className="text-primary font-label-md text-label-md hover:underline flex items-center gap-1">
                          Explore <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
