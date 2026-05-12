const Article = require('../models/Article');

exports.getArticles = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      sentiment,
      source,
      sortBy = 'publishedAt',
      order = 'desc',
    } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (sentiment) filter.sentiment = sentiment;
    if (source) filter.source = { $regex: source, $options: 'i' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOrder = order === 'asc' ? 1 : -1;

    const [articles, total] = await Promise.all([
      Article.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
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
    });
  } catch (error) {
    next(error);
  }
};

exports.getArticleById = async (req, res, next) => {
  try {
    const article = await Article.findById(req.params.id).lean();
    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }
    res.json({ article });
  } catch (error) {
    next(error);
  }
};

exports.getLatestArticles = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const articles = await Article.find()
      .sort({ publishedAt: -1 })
      .limit(limit)
      .lean();
    res.json({ articles });
  } catch (error) {
    next(error);
  }
};

exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Article.distinct('category');
    res.json({ categories: categories.filter(Boolean) });
  } catch (error) {
    next(error);
  }
};

exports.getSources = async (req, res, next) => {
  try {
    const sources = await Article.distinct('source');
    res.json({ sources: sources.filter(Boolean).slice(0, 50) });
  } catch (error) {
    next(error);
  }
};
