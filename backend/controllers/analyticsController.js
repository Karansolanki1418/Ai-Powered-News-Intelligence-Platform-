const Article = require('../models/Article');

// ── In-memory analytics cache (5 min TTL per range) ────────────────
const analyticsCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const VALID_RANGES = ['24h', '7d', '30d', '70d', '90d'];

function getCached(key) {
  const entry = analyticsCache.get(key);
  if (entry && Date.now() - entry.ts < CACHE_TTL) return entry.data;
  return null;
}

function setCache(key, data) {
  analyticsCache.set(key, { data, ts: Date.now() });
  // Prevent unbounded growth
  if (analyticsCache.size > 20) {
    const oldest = [...analyticsCache.entries()].sort((a, b) => a[1].ts - b[1].ts)[0];
    if (oldest) analyticsCache.delete(oldest[0]);
  }
}

/**
 * Parse range string to { days, sinceDate, previousPeriodStart }
 */
function parseRange(range) {
  const dayMap = { '24h': 1, '7d': 7, '30d': 30, '70d': 70, '90d': 90 };
  const days = dayMap[range] || 30;
  const now = new Date();
  const sinceDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const previousPeriodStart = new Date(sinceDate.getTime() - days * 24 * 60 * 60 * 1000);
  return { days, sinceDate, previousPeriodStart, now };
}

function rangeLabel(range) {
  const map = { '24h': 'Last 24 hours', '7d': 'Last 7 days', '30d': 'Last 30 days', '70d': 'Last 70 days', '90d': 'Last 90 days' };
  return map[range] || 'Last 30 days';
}

exports.getAnalytics = async (req, res, next) => {
  try {
    const range = VALID_RANGES.includes(req.query.range) ? req.query.range : '30d';

    // Check cache first
    const cached = getCached(range);
    if (cached) {
      res.set('X-Cache', 'HIT');
      res.set('Cache-Control', 'private, max-age=300');
      return res.json(cached);
    }

    const { days, sinceDate, previousPeriodStart } = parseRange(range);

    const dateFilter = { publishedAt: { $gte: sinceDate } };
    const prevDateFilter = { publishedAt: { $gte: previousPeriodStart, $lt: sinceDate } };

    // ── Optimized: 6 parallel queries instead of 11 ─────────────────
    // Merged overlapping aggregations using $facet where beneficial
    const [
      countsFacet,
      sentimentFacet,
      categoryFacet,
      dailyAnomalyAgg,
      sourcesDist,
      keywordAgg,
    ] = await Promise.all([
      // 1. Counts facet — current total, previous total, AI processed count
      Article.aggregate([
        {
          $facet: {
            current: [{ $match: dateFilter }, { $count: 'total' }],
            previous: [{ $match: prevDateFilter }, { $count: 'total' }],
            aiProcessed: [{ $match: { ...dateFilter, aiProcessed: true } }, { $count: 'total' }],
          },
        },
      ]),

      // 2. Sentiment facet — current + previous period in one pipeline
      Article.aggregate([
        {
          $facet: {
            current: [
              { $match: { ...dateFilter, sentiment: { $in: ['Positive', 'Negative', 'Neutral'] } } },
              { $group: { _id: '$sentiment', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            previous: [
              { $match: { ...prevDateFilter, sentiment: { $in: ['Positive', 'Negative', 'Neutral'] } } },
              { $group: { _id: '$sentiment', count: { $sum: 1 } } },
            ],
          },
        },
      ]),

      // 3. Category facet — distribution + trending in one pipeline
      Article.aggregate([
        { $match: dateFilter },
        {
          $facet: {
            distribution: [
              { $group: { _id: '$category', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
              { $limit: 10 },
            ],
            trending: [
              { $group: { _id: '$category', count: { $sum: 1 }, avgSentiment: { $avg: '$sentimentScore' } } },
              { $sort: { count: -1 } },
              { $limit: 8 },
            ],
          },
        },
      ]),

      // 4. Daily volume + anomaly data (anomaly is superset of volume)
      Article.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$publishedAt' } },
            count: { $sum: 1 },
            avgScore: { $avg: '$sentimentScore' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // 5. Sources distribution
      Article.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$source', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // 6. Keyword extraction (complex $unwind — kept separate)
      Article.aggregate([
        { $match: { ...dateFilter, aiProcessed: true, 'insights.0': { $exists: true } } },
        { $unwind: '$insights' },
        { $project: { words: { $split: ['$insights', ' '] } } },
        { $unwind: '$words' },
        { $project: { word: { $toLower: '$words' } } },
        { $match: { $expr: { $gte: [{ $strLenCP: '$word' }, 5] } } },
        { $group: { _id: '$word', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 30 },
      ]),
    ]);

    // ── Extract faceted results ─────────────────────────────────────
    const totalArticles = countsFacet[0]?.current[0]?.total || 0;
    const prevTotalArticles = countsFacet[0]?.previous[0]?.total || 0;
    const aiProcessed = countsFacet[0]?.aiProcessed[0]?.total || 0;

    const sentimentDist = sentimentFacet[0]?.current || [];
    const prevSentimentDist = sentimentFacet[0]?.previous || [];

    const categoryDist = categoryFacet[0]?.distribution || [];
    const trendingTopics = categoryFacet[0]?.trending || [];

    // dailyAnomalyAgg serves double duty as dailyVolume
    const dailyVolume = dailyAnomalyAgg;

    // ── Compute sentiment breakdown ─────────────────────────────────
    const totalSentiment = sentimentDist.reduce((sum, s) => sum + s.count, 0) || 1;
    const sentimentBreakdown = {
      positive: sentimentDist.find(s => s._id === 'Positive')?.count || 0,
      negative: sentimentDist.find(s => s._id === 'Negative')?.count || 0,
      neutral: sentimentDist.find(s => s._id === 'Neutral')?.count || 0,
    };
    const sentimentPercentages = {
      positive: Math.round((sentimentBreakdown.positive / totalSentiment) * 100),
      negative: Math.round((sentimentBreakdown.negative / totalSentiment) * 100),
      neutral: Math.round((sentimentBreakdown.neutral / totalSentiment) * 100),
    };

    // ── Period-over-period comparison ───────────────────────────────
    const prevPos = prevSentimentDist.find(s => s._id === 'Positive')?.count || 0;
    const prevTotal = prevSentimentDist.reduce((s, x) => s + x.count, 0) || 1;
    const prevPosPercent = Math.round((prevPos / prevTotal) * 100);

    const volumeChange = prevTotalArticles > 0
      ? Math.round(((totalArticles - prevTotalArticles) / prevTotalArticles) * 100)
      : totalArticles > 0 ? 100 : 0;
    const sentimentChange = +(sentimentPercentages.positive * 1.16 - prevPosPercent * 1.16).toFixed(1);

    // ── Keyword stats ───────────────────────────────────────────────
    const totalKeywords = keywordAgg.reduce((sum, k) => sum + k.count, 0);
    const topKeywords = keywordAgg.slice(0, 16).map(k => ({
      label: k._id.replace(/[^a-z0-9]/gi, ''),
      count: k.count,
      intensity: keywordAgg.length > 0
        ? Math.round((k.count / keywordAgg[0].count) * 100)
        : 0,
    })).filter(k => k.label.length >= 4);

    // ── Anomaly detection: IQR method ───────────────────────────────
    const dailyCounts = dailyAnomalyAgg.map(d => d.count);
    let anomalies = [];
    if (dailyCounts.length >= 3) {
      const sorted = [...dailyCounts].sort((a, b) => a - b);
      const q1 = sorted[Math.floor(sorted.length * 0.25)];
      const q3 = sorted[Math.floor(sorted.length * 0.75)];
      const iqr = q3 - q1;
      const lower = q1 - 1.5 * iqr;
      const upper = q3 + 1.5 * iqr;
      anomalies = dailyAnomalyAgg
        .filter(d => d.count < lower || d.count > upper)
        .map(d => ({
          date: d._id,
          count: d.count,
          type: d.count > upper ? 'spike' : 'drop',
          avgSentiment: Math.round((d.avgScore || 0) * 100) / 100,
        }));
    }

    const aiAccuracy = totalArticles > 0
      ? Math.round((aiProcessed / totalArticles) * 100 * 10) / 10
      : 0;

    // ── Build response ──────────────────────────────────────────────
    const response = {
      totalArticles,
      sentimentBreakdown,
      sentimentPercentages,
      categoryDistribution: categoryDist.map(c => ({ category: c._id || 'Unknown', count: c.count })),
      trendingTopics: trendingTopics.map(t => ({
        topic: t._id || 'Unknown',
        count: t.count,
        avgSentiment: Math.round((t.avgSentiment || 0) * 100) / 100,
      })),
      dailyVolume: dailyVolume.map(d => ({ date: d._id, count: d.count })),
      topSources: sourcesDist.map(s => ({ source: s._id || 'Unknown', count: s.count })),
      topKeywords,
      totalKeywords,
      anomalies,
      anomalyCount: anomalies.length,
      aiProcessed,
      aiAccuracy,
      comparison: { volumeChange, sentimentChange, prevTotalArticles },
      range,
      days,
      rangeLabel: rangeLabel(range),
    };

    // Cache the result
    setCache(range, response);
    res.set('X-Cache', 'MISS');
    res.set('Cache-Control', 'private, max-age=300');
    res.json(response);
  } catch (error) {
    next(error);
  }
};
