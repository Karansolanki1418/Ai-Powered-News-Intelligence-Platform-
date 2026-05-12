const Article = require('../models/Article');
const { processUnprocessedArticles } = require('../services/aiService');
const { createNotification } = require('../services/notificationService');

exports.getSummaries = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const articles = await Article.find({ aiProcessed: true, summary: { $ne: '' } })
      .sort({ publishedAt: -1 })
      .limit(limit)
      .select('title summary sentiment sentimentScore aiConfidence publishedAt category source')
      .lean();
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

exports.getSentiments = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const articles = await Article.find({ aiProcessed: true })
      .sort({ publishedAt: -1 })
      .limit(limit)
      .select('title sentiment sentimentScore aiConfidence publishedAt category')
      .lean();
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

exports.getInsights = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const articles = await Article.find({
      aiProcessed: true,
      'insights.0': { $exists: true },
    })
      .sort({ publishedAt: -1 })
      .limit(limit)
      .select('title insights sentiment sentimentScore aiConfidence publishedAt category source')
      .lean();
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

exports.triggerProcessing = async (req, res, next) => {
  try {
    const unprocessedCount = await Article.countDocuments({ aiProcessed: false });
    const totalArticles = await Article.countDocuments();

    if (totalArticles === 0) {
      return res.status(200).json({
        message: 'No articles in database yet. News fetch may still be running.',
        processed: 0,
        totalArticles: 0,
        unprocessed: 0,
      });
    }

    const processed = await processUnprocessedArticles(30);

    // Create notification for the user
    if (processed > 0 && req.user?._id) {
      await createNotification(req.user._id, {
        type: 'ai',
        title: 'AI Processing Complete',
        message: `AI analyzed ${processed} new article${processed > 1 ? 's' : ''} with sentiment & insights.`,
        icon: 'auto_awesome',
        link: '/insights',
      });
    }

    res.json({
      message: processed > 0
        ? `AI processed ${processed} articles successfully`
        : 'All articles already processed',
      processed,
      totalArticles,
      unprocessed: unprocessedCount,
    });
  } catch (error) {
    console.error('[AIController] triggerProcessing error:', error.message);
    next(error);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    const [total, processed, positive, negative, neutral] = await Promise.all([
      Article.countDocuments(),
      Article.countDocuments({ aiProcessed: true }),
      Article.countDocuments({ sentiment: 'Positive' }),
      Article.countDocuments({ sentiment: 'Negative' }),
      Article.countDocuments({ sentiment: 'Neutral' }),
    ]);

    res.json({
      totalArticles: total,
      aiProcessed: processed,
      unprocessed: total - processed,
      sentimentBreakdown: { positive, negative, neutral },
    });
  } catch (error) {
    next(error);
  }
};
