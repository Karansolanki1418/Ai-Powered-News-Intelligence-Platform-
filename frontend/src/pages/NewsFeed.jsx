import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { articlesAPI, searchAPI, savedAPI, aiAPI } from '../services/api';

const defaultImg = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&q=80';

const categoryColors = {
  'Technology': 'bg-blue-600', 'Finance & Markets': 'bg-purple-600', 'AI & Robotics': 'bg-indigo-600',
  'Healthcare Tech': 'bg-green-600', 'Government': 'bg-gray-600', 'General': 'bg-slate-500',
  'Science': 'bg-teal-600', 'Crypto': 'bg-orange-500', 'Entertainment': 'bg-pink-600',
};

const sentimentStyles = {
  'Positive': { border: 'border-l-green-500', label: 'Optimistic', text: 'text-green-700', bg: 'bg-green-100' },
  'Negative': { border: 'border-l-red-500', label: 'Critical', text: 'text-red-700', bg: 'bg-red-100' },
  'Neutral': { border: 'border-l-blue-500', label: 'Stable', text: 'text-blue-700', bg: 'bg-blue-100' },
};

export default function NewsFeed() {
  const [searchParams] = useSearchParams();
  const [articles, setArticles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [savingId, setSavingId] = useState(null);
  const [filters, setFilters] = useState({ category: '', sentiment: '' });
  const [toast, setToast] = useState('');
  const [aiStats, setAiStats] = useState(null);

  useEffect(() => {
    aiAPI.getStats().then(r => setAiStats(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    articlesAPI.getCategories().then(res => setCategories(res.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => { fetchArticles(1); }, [filters, searchParams]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchArticles = async (page) => {
    setLoading(true);
    try {
      const q = searchParams.get('q') || '';
      const params = { page, limit: 12, ...(filters.category && { category: filters.category }), ...(filters.sentiment && { sentiment: filters.sentiment }) };
      let res;
      if (q) { res = await searchAPI.search({ ...params, q }); }
      else { res = await articlesAPI.getAll(params); }
      setArticles(res.data.articles || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) { console.error('Fetch error:', err); }
    finally { setLoading(false); }
  };

  const handleBookmark = async (article) => {
    const id = article._id;
    setSavingId(id);
    try {
      if (savedIds.has(id)) {
        await savedAPI.unsave(id);
        setSavedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
        showToast('Article removed from saved');
      } else {
        await savedAPI.save({ articleId: id });
        setSavedIds(prev => new Set([...prev, id]));
        showToast('Article saved! View in Saved Articles →');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed');
    } finally { setSavingId(null); }
  };

  const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const displayCategories = categories.length > 0 ? categories : ['Technology', 'Finance & Markets', 'AI & Robotics', 'Healthcare Tech', 'Government', 'Science'];

  return (
    <>
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-6 py-3 rounded-xl shadow-xl font-label-md">
          {toast}
        </div>
      )}

      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">Live Intelligence Feed</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Real-time global news — {pagination.total.toLocaleString()} articles indexed
          </p>
        </div>
        <button onClick={() => fetchArticles(1)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary shadow-lg shadow-primary/20 font-label-md hover:opacity-90 transition-all">
          <span className="material-symbols-outlined text-[18px]">refresh</span>Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
        {[
          { label: 'Total Articles', value: pagination.total?.toLocaleString() || '0', icon: 'article', cls: 'text-primary bg-primary/10' },
          { label: 'AI Processed', value: aiStats ? aiStats.aiProcessed.toLocaleString() : articles.filter(a => a.aiProcessed).length || '—', icon: 'auto_awesome', cls: 'text-purple-600 bg-purple-100' },
          { label: 'Positive Sentiment', value: aiStats ? `${Math.round(((aiStats.sentimentBreakdown?.positive || 0) / Math.max(aiStats.totalArticles, 1)) * 100)}%` : articles.length ? `${Math.round(articles.filter(a => a.sentiment === 'Positive').length / articles.length * 100)}%` : '—', icon: 'trending_up', cls: 'text-green-600 bg-green-100' },
          { label: 'Categories', value: categories.length || displayCategories.length, icon: 'category', cls: 'text-orange-600 bg-orange-100' },
        ].map((s, i) => (
          <div key={i} className="bg-surface rounded-xl p-5 shadow-sm border border-outline-variant/10 flex items-center gap-3">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Filters */}
        <div className="lg:col-span-3 space-y-4">
          <div className="glass-panel rounded-xl p-5">
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">Filters</h3>
            <div className="space-y-5">
              <div>
                <label className="font-label-md text-label-md text-outline uppercase tracking-widest block mb-3 text-xs">Category</label>
                <div className="space-y-1">
                  <button
                    onClick={() => setFilters(f => ({ ...f, category: '' }))}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm font-label-md transition-all ${!filters.category ? 'bg-primary/10 text-primary font-semibold' : 'text-on-surface-variant hover:bg-surface-container-low'}`}
                  >
                    All Categories
                  </button>
                  {displayCategories.map(cat => (
                    <button key={cat}
                      onClick={() => setFilters(f => ({ ...f, category: f.category === cat ? '' : cat }))}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-label-md transition-all ${filters.category === cat ? 'bg-primary/10 text-primary font-semibold' : 'text-on-surface-variant hover:bg-surface-container-low'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-label-md text-label-md text-outline uppercase tracking-widest block mb-3 text-xs">Sentiment</label>
                <div className="flex flex-col gap-1.5">
                  {['Positive', 'Neutral', 'Negative'].map(s => (
                    <button key={s}
                      onClick={() => setFilters(f => ({ ...f, sentiment: f.sentiment === s ? '' : s }))}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all border ${
                        filters.sentiment === s
                          ? 'bg-primary/10 text-primary border-primary/20 font-semibold'
                          : 'hover:bg-surface-container-low text-on-surface-variant border-outline-variant/10'
                      }`}>
                      <span className={`w-2 h-2 rounded-full ${s === 'Positive' ? 'bg-green-500' : s === 'Negative' ? 'bg-red-500' : 'bg-blue-500'}`} />
                      {s === 'Positive' ? 'Optimistic' : s === 'Negative' ? 'Critical' : 'Neutral'}
                      {filters.sentiment === s && <span className="ml-auto material-symbols-outlined text-[16px]">check</span>}
                    </button>
                  ))}
                </div>
              </div>

              {(filters.category || filters.sentiment) && (
                <button onClick={() => setFilters({ category: '', sentiment: '' })}
                  className="w-full py-2 border border-outline-variant/20 rounded-lg text-sm text-on-surface-variant hover:bg-surface-container-low transition-all font-label-md">
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Upgrade CTA */}
          <div className="bg-inverse-surface rounded-xl p-5 text-white overflow-hidden relative group">
            <div className="relative z-10">
              <h4 className="font-headline-sm text-headline-sm mb-2">Upgrade to Pro</h4>
              <p className="font-body-sm text-body-sm text-outline-variant mb-4 text-sm">Unlock unlimited AI insights and custom alerts.</p>
              <button
                onClick={() => window.location.href = '/subscription'}
                className="w-full py-2 bg-primary text-on-primary font-label-md rounded-lg hover:opacity-90 transition-all">
                Explore Plans
              </button>
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-10 scale-150 group-hover:rotate-12 transition-transform duration-500">
              <span className="material-symbols-outlined text-[120px]">rocket_launch</span>
            </div>
          </div>
        </div>

        {/* Articles */}
        <div className="lg:col-span-9 space-y-4">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="bg-surface rounded-xl shadow-sm border border-outline-variant/10 overflow-hidden animate-pulse flex h-48">
                <div className="w-1/3 bg-surface-container-highest" />
                <div className="flex-1 p-6 space-y-3">
                  <div className="h-3 bg-surface-container-highest rounded w-1/4" />
                  <div className="h-4 bg-surface-container-highest rounded w-3/4" />
                  <div className="h-3 bg-surface-container-highest rounded w-full" />
                  <div className="h-3 bg-surface-container-highest rounded w-2/3" />
                </div>
              </div>
            ))
          ) : articles.length === 0 ? (
            <div className="bg-surface rounded-xl p-16 shadow-sm border border-outline-variant/10 text-center">
              <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4 block">article</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">No articles found</h3>
              <p className="font-body-md text-body-md text-on-surface-variant mb-4">Try adjusting your filters or check back later.</p>
              <button onClick={() => setFilters({ category: '', sentiment: '' })} className="px-5 py-2 bg-primary text-on-primary rounded-xl font-label-md">Clear Filters</button>
            </div>
          ) : (
            articles.map((article) => {
              const style = sentimentStyles[article.sentiment] || sentimentStyles.Neutral;
              const isSaved = savedIds.has(article._id);
              const isSaving = savingId === article._id;
              return (
                <article key={article._id} className={`bg-surface rounded-xl shadow-sm border border-outline-variant/10 overflow-hidden group hover:shadow-md transition-all ${article.aiProcessed ? `border-l-4 ${style.border}` : ''}`}>
                  <div className="flex flex-col md:flex-row">
                    <div className="md:w-72 relative h-52 md:h-auto overflow-hidden flex-shrink-0">
                      <img className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        src={article.imageUrl || defaultImg} alt={article.title}
                        onError={e => { e.target.src = defaultImg; }} />
                      <div className={`absolute top-3 left-3 ${categoryColors[article.category] || 'bg-primary'} px-3 py-1 rounded-full text-white text-[10px] font-bold tracking-widest uppercase`}>
                        {article.category}
                      </div>
                    </div>
                    <div className="flex-1 p-6 flex flex-col">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1 min-w-0 mr-3">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-label-md text-label-md text-primary font-bold text-xs">{article.source}</span>
                            <span className="w-1 h-1 rounded-full bg-outline-variant flex-shrink-0" />
                            <span className="font-body-sm text-body-sm text-outline text-xs">{timeAgo(article.publishedAt)}</span>
                          </div>
                          <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors line-clamp-2">{article.title}</h3>
                        </div>
                        <button
                          onClick={() => handleBookmark(article)}
                          disabled={isSaving}
                          className={`flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl transition-all ${isSaved ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-outline-variant hover:text-primary hover:bg-primary/10'} disabled:opacity-50`}
                          title={isSaved ? 'Remove from saved' : 'Save article'}
                        >
                          <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}>
                            {isSaving ? 'hourglass_empty' : 'bookmark'}
                          </span>
                        </button>
                      </div>

                      {article.aiProcessed && article.summary && (
                        <div className={`bg-surface-container-low rounded-lg p-3 mb-3 border-l-4 ${style.border}`}>
                          <p className="font-body-sm text-body-sm text-on-surface mb-2 text-sm">
                            <span className={`font-bold ${style.text}`}>AI Summary: </span>{article.summary}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-full ${style.bg} ${style.text} font-bold text-[10px] uppercase`}>
                              {style.label}
                            </span>
                            {article.aiConfidence > 0 && (
                              <span className="text-[10px] text-outline">{article.aiConfidence}% confidence</span>
                            )}
                          </div>
                        </div>
                      )}

                      {article.insights?.length > 0 && (
                        <ul className="space-y-1 mb-3">
                          {article.insights.slice(0, 2).map((ins, j) => (
                            <li key={j} className={`flex items-start gap-2 text-xs text-on-surface-variant`}>
                              <span className={`material-symbols-outlined text-[14px] mt-0.5 flex-shrink-0 ${style.text}`}>
                                {article.sentiment === 'Positive' ? 'check_circle' : article.sentiment === 'Negative' ? 'warning' : 'info'}
                              </span>
                              {ins}
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-auto flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {!article.aiProcessed && (
                            <span className="text-[10px] text-outline bg-surface-container-high px-2 py-0.5 rounded-full">Pending AI</span>
                          )}
                        </div>
                        <a href={article.url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-primary font-semibold hover:underline">
                          Read Article <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2">
          <button onClick={() => fetchArticles(pagination.page - 1)} disabled={pagination.page <= 1}
            className="px-4 py-2 bg-surface border border-outline-variant/20 rounded-lg font-label-md disabled:opacity-50 hover:bg-surface-container-low transition-colors">
            Previous
          </button>
          <span className="px-4 py-2 font-label-md text-on-surface-variant">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button onClick={() => fetchArticles(pagination.page + 1)} disabled={pagination.page >= pagination.pages}
            className="px-4 py-2 bg-surface border border-outline-variant/20 rounded-lg font-label-md disabled:opacity-50 hover:bg-surface-container-low transition-colors">
            Next
          </button>
        </div>
      )}
    </>
  );
}
