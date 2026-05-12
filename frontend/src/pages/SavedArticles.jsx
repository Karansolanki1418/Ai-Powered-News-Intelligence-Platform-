import { useState, useEffect } from 'react';
import { savedAPI } from '../services/api';

const defaultImg = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=400&q=80';

const sentimentStyles = {
  'Positive': { border: 'border-l-green-500', badge: 'bg-green-100 text-green-700', label: 'Optimistic' },
  'Negative': { border: 'border-l-red-500', badge: 'bg-red-100 text-red-700', label: 'Critical' },
  'Neutral': { border: 'border-l-blue-500', badge: 'bg-blue-100 text-blue-700', label: 'Neutral' },
};

export default function SavedArticles() {
  const [articles, setArticles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [collections, setCollections] = useState([]);
  const [activeCollection, setActiveCollection] = useState('');
  const [removingId, setRemovingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadCollections();
    fetchSaved(1);
  }, [activeCollection]);

  const loadCollections = async () => {
    try {
      const res = await savedAPI.getCollections();
      setCollections(res.data.collections || []);
    } catch {}
  };

  const fetchSaved = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      if (activeCollection) params.collection = activeCollection;
      const res = await savedAPI.getAll(params);
      setArticles(res.data.articles || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      console.error('Fetch saved error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnsave = async (articleId) => {
    setRemovingId(articleId);
    try {
      await savedAPI.unsave(articleId);
      setArticles(prev => prev.filter(a => a._id !== articleId));
      setPagination(prev => ({ ...prev, total: prev.total - 1 }));
    } catch (err) {
      console.error('Unsave error:', err);
    } finally {
      setRemovingId(null);
    }
  };

  const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const filtered = articles.filter(a =>
    !searchQuery || a.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">Saved Articles</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Your bookmarked articles — {pagination.total} saved
          </p>
        </div>
      </div>

      {/* Search + Collections */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline-variant">search</span>
          <input
            className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant/20 rounded-xl text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-sm"
            placeholder="Search saved articles..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setActiveCollection('')}
            className={`px-4 py-2 rounded-xl text-label-md font-label-md transition-all border ${
              activeCollection === '' ? 'bg-primary text-on-primary border-primary shadow-lg shadow-primary/20' : 'bg-surface border-outline-variant/20 text-on-surface-variant hover:bg-surface-container-low'
            }`}
          >
            All
          </button>
          {collections.map(col => (
            <button
              key={col}
              onClick={() => setActiveCollection(col)}
              className={`px-4 py-2 rounded-xl text-label-md font-label-md transition-all border ${
                activeCollection === col ? 'bg-primary text-on-primary border-primary shadow-lg shadow-primary/20' : 'bg-surface border-outline-variant/20 text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {col}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-surface rounded-xl shadow-sm border border-outline-variant/10 overflow-hidden animate-pulse">
              <div className="h-48 bg-surface-container-highest" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-surface-container-highest rounded w-3/4" />
                <div className="h-3 bg-surface-container-highest rounded w-full" />
                <div className="h-3 bg-surface-container-highest rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 text-center">
          <span className="material-symbols-outlined text-[72px] text-outline-variant block mb-4">bookmark</span>
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">No saved articles yet</h3>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Bookmark articles from the News Feed to access them here.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {filtered.map((article) => {
              const style = sentimentStyles[article.sentiment] || sentimentStyles.Neutral;
              return (
                <div key={article._id} className={`bg-surface rounded-xl shadow-sm border-l-4 ${style.border} border border-outline-variant/10 overflow-hidden group hover:shadow-lg transition-all`}>
                  <div className="relative h-44 overflow-hidden">
                    <img
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      src={article.imageUrl || defaultImg}
                      alt={article.title}
                      onError={e => { e.target.src = defaultImg; }}
                    />
                    <div className="absolute top-3 left-3">
                      <span className="bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider">
                        {article.category}
                      </span>
                    </div>
                    <button
                      onClick={() => handleUnsave(article._id)}
                      disabled={removingId === article._id}
                      className="absolute top-3 right-3 w-8 h-8 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm disabled:opacity-50"
                      title="Remove from saved"
                    >
                      <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        {removingId === article._id ? 'hourglass_empty' : 'bookmark_remove'}
                      </span>
                    </button>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-label-md text-label-md text-primary font-bold text-xs">{article.source}</span>
                      <span className="w-1 h-1 rounded-full bg-outline-variant" />
                      <span className="text-xs text-outline">{timeAgo(article.publishedAt)}</span>
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface text-sm font-semibold line-clamp-2 mb-3 group-hover:text-primary transition-colors">
                      {article.title}
                    </h3>
                    {article.sentiment && (
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${style.badge}`}>
                        {style.label}
                      </span>
                    )}
                    <div className="mt-3 flex items-center justify-between text-xs text-outline">
                      <span>Saved {timeAgo(article.savedAt)}</span>
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-primary hover:underline font-medium"
                      >
                        Read <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex justify-center gap-2">
              <button onClick={() => fetchSaved(pagination.page - 1)} disabled={pagination.page <= 1}
                className="px-4 py-2 bg-surface border border-outline-variant/20 rounded-lg font-label-md disabled:opacity-50 hover:bg-surface-container-low transition-colors">
                Previous
              </button>
              <span className="px-4 py-2 text-on-surface-variant font-label-md">
                {pagination.page} / {pagination.pages}
              </span>
              <button onClick={() => fetchSaved(pagination.page + 1)} disabled={pagination.page >= pagination.pages}
                className="px-4 py-2 bg-surface border border-outline-variant/20 rounded-lg font-label-md disabled:opacity-50 hover:bg-surface-container-low transition-colors">
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
