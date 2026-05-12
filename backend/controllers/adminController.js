const User = require('../models/User');
const Article = require('../models/Article');
const SavedArticle = require('../models/SavedArticle');
const Alert = require('../models/Alert');

// GET /api/admin/users — all users with pagination
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role, subscriptionType } = req.query;
    const filter = {};
    if (search) filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
    if (role) filter.role = role;
    if (subscriptionType) filter.subscriptionType = subscriptionType;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      users,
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

// PUT /api/admin/users/:id — update user role or subscription
exports.updateUser = async (req, res, next) => {
  try {
    const { role, subscriptionType, subscriptionStatus } = req.body;
    const update = {};
    if (role) update.role = role;
    if (subscriptionType) update.subscriptionType = subscriptionType;
    if (subscriptionStatus) update.subscriptionStatus = subscriptionStatus;

    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true, select: '-password' });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/users/:id — delete user
exports.deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/overview — dashboard stats
exports.getOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      freeUsers,
      premiumUsers,
      enterpriseUsers,
      totalArticles,
      savedArticles,
      activeAlerts,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ subscriptionType: 'free' }),
      User.countDocuments({ subscriptionType: 'premium' }),
      User.countDocuments({ subscriptionType: 'enterprise' }),
      Article.countDocuments(),
      SavedArticle.countDocuments(),
      Alert.countDocuments({ isActive: true }),
      User.find().select('-password').sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    res.json({
      totalUsers,
      freeUsers,
      premiumUsers,
      enterpriseUsers,
      totalArticles,
      savedArticles,
      activeAlerts,
      recentUsers,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/content — articles with admin controls
exports.getContent = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, category, sentiment } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (sentiment) filter.sentiment = sentiment;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [articles, total] = await Promise.all([
      Article.find(filter).sort({ publishedAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Article.countDocuments(filter),
    ]);

    res.json({
      articles,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/content/:id — remove article
exports.deleteContent = async (req, res, next) => {
  try {
    await Article.findByIdAndDelete(req.params.id);
    res.json({ message: 'Article removed' });
  } catch (error) {
    next(error);
  }
};
