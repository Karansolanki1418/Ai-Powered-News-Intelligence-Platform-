const Article = require('../models/Article');

exports.search = async (req, res, next) => {
  try {
    const {
      q,
      category,
      sentiment,
      source,
      dateFrom,
      dateTo,
      page = 1,
      limit = 12,
      sortBy = 'publishedAt',
      order = 'desc',
    } = req.query;

    const filter = {};

    // Text search
    if (q && q.trim()) {
      filter.$text = { $search: q.trim() };
    }

    // Filters
    if (category) filter.category = category;
    if (sentiment) filter.sentiment = sentiment;
    if (source) filter.source = { $regex: source, $options: 'i' };

    // Date range
    if (dateFrom || dateTo) {
      filter.publishedAt = {};
      if (dateFrom) filter.publishedAt.$gte = new Date(dateFrom);
      if (dateTo) filter.publishedAt.$lte = new Date(dateTo);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOrder = order === 'asc' ? 1 : -1;

    // If text search is used, add text score for relevance sorting
    let query = Article.find(filter);
    if (q && q.trim() && sortBy === 'relevance') {
      query = Article.find(filter, { score: { $meta: 'textScore' } }).sort({
        score: { $meta: 'textScore' },
      });
    } else {
      query = query.sort({ [sortBy]: sortOrder });
    }

    const [articles, total] = await Promise.all([
      query.skip(skip).limit(parseInt(limit)).lean(),
      Article.countDocuments(filter),
    ]);

    res.json({
      articles,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
      query: q || '',
    });
  } catch (error) {
    next(error);
  }
};
