require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const config = require('./config/env');
const cron = require('node-cron');
const { fetchAllCategories } = require('./services/newsService');
const { processUnprocessedArticles, testAI } = require('./services/aiService');

const startServer = async () => {
  // Connect to MongoDB
  await connectDB();

  // Start Express server
  const server = app.listen(config.port, () => {
    console.log(`[Server] Running on port ${config.port} in ${config.nodeEnv} mode`);
    console.log(`[Server] API: http://localhost:${config.port}/api/health`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[Server] Port ${config.port} is already in use.`);
      console.error(`[Server] Run this to free it:  npx kill-port ${config.port}`);
      process.exit(1);
    }
    throw err;
  });

  // Schedule news fetching every 4 hours
  cron.schedule('0 */4 * * *', async () => {
    console.log('[Cron] Starting scheduled news fetch...');
    try {
      await fetchAllCategories();
      await processUnprocessedArticles(50);
    } catch (error) {
      console.error('[Cron] Error:', error.message);
    }
  });

  // Startup sequence (non-blocking)
  setTimeout(async () => {
    try {
      // 1. Test AI connectivity
      console.log('[Startup] Testing AI API connectivity...');
      const aiOk = await testAI();
      if (!aiOk) {
        console.warn('[Startup] AI API unavailable — mock AI mode active');
      }

      // 2. Fetch news articles
      if (config.newsdataApiKey) {
        console.log('[Startup] Fetching latest news...');
        const saved = await fetchAllCategories();
        console.log(`[Startup] News fetch complete — ${saved} new articles`);
      } else {
        console.warn('[Startup] No NEWSDATA_API_KEY — skipping news fetch');
      }

      // 3. Process unprocessed articles with AI
      console.log('[Startup] Running AI processing...');
      const processed = await processUnprocessedArticles(50);
      console.log(`[Startup] AI processing complete — ${processed} articles processed`);
    } catch (error) {
      console.error('[Startup] Startup sequence error:', error.message);
    }
  }, 3000);
};

startServer().catch((err) => {
  console.error('[Server] Failed to start:', err.message);
  process.exit(1);
});
