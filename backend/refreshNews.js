require('dotenv').config();
const connectDB = require('./config/db');
const { fetchAllCategories } = require('./services/newsService');
const { processUnprocessedArticles } = require('./services/aiService');
const Article = require('./models/Article');

const run = async () => {
  await connectDB();

  const before = await Article.countDocuments();
  console.log(`[Refresh] DB articles before: ${before}`);

  // Fetch new articles across all topics with pagination
  console.log('[Refresh] Fetching news across all topics...');
  const newSaved = await fetchAllCategories();
  console.log(`[Refresh] ${newSaved} new articles saved`);

  const after = await Article.countDocuments();
  const unprocessed = await Article.countDocuments({ aiProcessed: false });
  console.log(`[Refresh] DB after: ${after} total, ${unprocessed} unprocessed`);

  if (unprocessed > 0) {
    console.log(`[Refresh] Running AI processing on ${unprocessed} articles...`);
    const processed = await processUnprocessedArticles(200);
    console.log(`[Refresh] AI processed: ${processed}`);
  }

  const final = await Article.countDocuments({ aiProcessed: true });
  console.log(`[Refresh] ✓ Complete! ${final} AI-ready articles in DB`);
  process.exit(0);
};

run().catch(e => { console.error('[Refresh] Fatal:', e.message); process.exit(1); });
