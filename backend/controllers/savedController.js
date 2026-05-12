const SavedArticle = require('../models/SavedArticle');
const Article = require('../models/Article');

// GET /api/saved — list saved articles for current user
exports.getSaved = async (req, res, next) => {
  try {
    const { page = 1, limit = 12, collection } = req.query;
    const filter = { user: req.user._id };
    if (collection) filter.collection = collection;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [saved, total] = await Promise.all([
      SavedArticle.find(filter)
        .populate('article')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      SavedArticle.countDocuments(filter),
    ]);

    const articles = saved
      .filter((s) => s.article)
      .map((s) => ({ ...s.article, savedId: s._id, savedAt: s.createdAt, collection: s.collection, notes: s.notes }));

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

// POST /api/saved — save an article
exports.saveArticle = async (req, res, next) => {
  try {
    const { articleId, collection = 'General', notes = '' } = req.body;

    const article = await Article.findById(articleId);
    if (!article) return res.status(404).json({ message: 'Article not found' });

    const existing = await SavedArticle.findOne({ user: req.user._id, article: articleId });
    if (existing) return res.status(409).json({ message: 'Article already saved', saved: true });

    const saved = await SavedArticle.create({
      user: req.user._id,
      article: articleId,
      collection,
      notes,
    });

    res.status(201).json({ message: 'Article saved', savedId: saved._id });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/saved/:articleId — unsave an article
exports.unsaveArticle = async (req, res, next) => {
  try {
    const result = await SavedArticle.findOneAndDelete({
      user: req.user._id,
      article: req.params.articleId,
    });

    if (!result) return res.status(404).json({ message: 'Saved article not found' });

    res.json({ message: 'Article removed from saved' });
  } catch (error) {
    next(error);
  }
};

// GET /api/saved/check/:articleId — check if saved
exports.checkSaved = async (req, res, next) => {
  try {
    const saved = await SavedArticle.findOne({
      user: req.user._id,
      article: req.params.articleId,
    });
    res.json({ saved: !!saved, savedId: saved?._id || null });
  } catch (error) {
    next(error);
  }
};

// GET /api/saved/collections — list all collections for a user
exports.getCollections = async (req, res, next) => {
  try {
    const collections = await SavedArticle.distinct('collection', { user: req.user._id });
    res.json({ collections: collections.filter(Boolean) });
  } catch (error) {
    next(error);
  }
};
