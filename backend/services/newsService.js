const axios = require('axios');
const Article = require('../models/Article');
const config = require('../config/env');

const NEWSDATA_LATEST = 'https://newsdata.io/api/1/latest';

// 6 topics max per cycle — stays within NewsData.io free tier (30 req/15 min)
// Topics rotate each run via TOPIC_SETS below
const TOPIC_SETS = [
  [
    { q: 'artificial intelligence machine learning', category: 'AI & Robotics' },
    { q: 'technology software startup innovation', category: 'Technology' },
    { q: 'stock market finance economy', category: 'Finance & Markets' },
    { q: 'healthcare medical FDA biotech', category: 'Healthcare Tech' },
    { q: 'government policy regulation', category: 'Government' },
    { q: 'crypto blockchain bitcoin', category: 'Finance & Markets' },
  ],
  [
    { q: 'cybersecurity data breach hacking', category: 'Technology' },
    { q: 'climate energy sustainability renewable', category: 'Technology' },
    { q: 'federal reserve interest rate inflation', category: 'Finance & Markets' },
    { q: 'electric vehicle battery EV Tesla', category: 'Technology' },
    { q: 'semiconductor chip supply chain NVIDIA', category: 'Technology' },
    { q: 'election congress legislation senate', category: 'Government' },
  ],
  [
    { q: 'robotics automation manufacturing AI', category: 'AI & Robotics' },
    { q: 'pharmaceutical drug FDA approval biotech', category: 'Healthcare Tech' },
    { q: 'cloud computing AWS Microsoft Azure Google', category: 'Technology' },
    { q: 'IPO merger acquisition startup funding', category: 'Finance & Markets' },
    { q: 'space NASA SpaceX satellite launch', category: 'Technology' },
    { q: 'social media Meta TikTok regulation', category: 'Government' },
  ],
];

// Rotate topic sets across runs for maximum article variety
let _topicSetIndex = 0;
const getTopics = () => {
  const set = TOPIC_SETS[_topicSetIndex % TOPIC_SETS.length];
  _topicSetIndex++;
  return set;
};

/**
 * Fetch one page of articles from NewsData.io
 * @param {string} q - search query
 * @param {string} category - our mapped category
 * @param {string|null} page - nextPage cursor token
 */
const fetchPage = async (q, category, page = null) => {
  try {
    const params = { apikey: config.newsdataApiKey, q, language: 'en' };
    if (page) params.page = page;

    const res = await axios.get(NEWSDATA_LATEST, { params, timeout: 15000 });
    const results = res.data.results || [];
    const nextPage = res.data.nextPage || null;

    const articles = results
      .filter(item => item.title && item.link)
      .map(item => ({
        title: item.title?.trim() || '',
        description: item.description?.trim() || '',
        content: item.content?.trim() || item.description?.trim() || '',
        source: item.source_name || item.source_id || 'Unknown',
        author: item.creator?.[0] || 'Unknown',
        url: item.link,
        imageUrl: item.image_url || '',
        category,
        language: item.language || 'en',
        country: item.country?.[0] || '',
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));

    return { articles, nextPage };
  } catch (err) {
    const status = err.response?.status;
    const msg = err.response?.data?.results?.message || err.message;
    console.error(`[NewsService] Fetch error "${q}" (HTTP ${status || 'N/A'}): ${msg}`);
    return { articles: [], nextPage: null };
  }
};

/**
 * Save articles, skip duplicates by URL
 */
const saveArticles = async (articles) => {
  let saved = 0, skipped = 0;
  for (const article of articles) {
    try {
      const exists = await Article.findOne({ url: article.url });
      if (exists) { skipped++; continue; }
      await Article.create(article);
      saved++;
    } catch (err) {
      if (err.code === 11000) skipped++;
      else console.error(`[NewsService] Save error: ${err.message}`);
    }
  }
  return { saved, skipped };
};

/**
 * Fetch topic with pagination — keeps fetching next pages until
 * we get at least `targetNew` new articles OR run out of pages (max 3 pages)
 */
const fetchTopicWithPagination = async (topic, targetNew = 5, maxPages = 3) => {
  let totalSaved = 0;
  let totalSkipped = 0;
  let page = null;
  let pageNum = 0;

  while (pageNum < maxPages) {
    const { articles, nextPage } = await fetchPage(topic.q, topic.category, page);
    if (articles.length === 0) break;

    const { saved, skipped } = await saveArticles(articles);
    totalSaved += saved;
    totalSkipped += skipped;
    pageNum++;

    // If we got new articles or no next page, stop
    if (!nextPage || totalSaved >= targetNew) break;

    // Continue to next page with small delay
    page = nextPage;
    await new Promise(r => setTimeout(r, 1000));
  }

  return { saved: totalSaved, skipped: totalSkipped };
};

/**
 * Full fetch cycle — uses rotating topic sets to stay under rate limit
 * NewsData.io free tier: 30 req/15 min (2 RPM) → 6 topics × 2 pages = 12 req max per cycle
 */
const fetchAllCategories = async () => {
  if (!config.newsdataApiKey) {
    console.warn('[NewsService] No NEWSDATA_API_KEY — skipping fetch');
    return 0;
  }

  const topics = getTopics();
  console.log(`[NewsService] Starting fetch cycle (set ${_topicSetIndex}/${TOPIC_SETS.length}, ${topics.length} topics)...`);
  let totalSaved = 0;

  for (const topic of topics) {
    const { saved, skipped } = await fetchTopicWithPagination(topic, 3, 2); // max 2 pages
    totalSaved += saved;
    const label = topic.q.substring(0, 35);
    console.log(`[NewsService] "${label}..." → +${saved} new (${skipped} dup)`);
    // 3s between requests — keeps us well under 2 RPM free limit
    await new Promise(r => setTimeout(r, 3000));
  }

  console.log(`[NewsService] Fetch cycle done → ${totalSaved} new articles total`);
  return totalSaved;
};

module.exports = { fetchAllCategories, saveArticles, fetchPage };
