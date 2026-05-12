const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config/env');
const { createNotification } = require('../services/notificationService');

const generateToken = (id) => {
  return jwt.sign({ id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, title, organization } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const user = await User.create({ name, email, password, title, organization });
    const token = generateToken(user._id);

    // Welcome notification
    await createNotification(user._id, {
      type: 'system', title: 'Welcome to Datastraw!',
      message: 'Your account has been created. Explore AI-powered news intelligence.',
      icon: 'waving_hand', link: '/settings',
    });

    res.status(201).json({
      token,
      user: {
        id: user._id, name: user.name, email: user.email,
        title: user.title, organization: user.organization, bio: user.bio,
        avatar: user.avatar, phone: user.phone,
        role: user.role, subscriptionType: user.subscriptionType,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Update last login
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        id: user._id, name: user.name, email: user.email,
        title: user.title, organization: user.organization, bio: user.bio,
        avatar: user.avatar, phone: user.phone,
        role: user.role,
        subscriptionType: user.subscriptionType,
        subscriptionStatus: user.subscriptionStatus,
        subscriptionExpiryDate: user.subscriptionExpiryDate,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, title, organization, bio, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, title, organization, bio, phone },
      { new: true, runValidators: true }
    );
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    // Convert buffer to base64 data URI
    const base64 = req.file.buffer.toString('base64');
    const dataUri = `data:${req.file.mimetype};base64,${base64}`;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: dataUri },
      { new: true }
    );

    res.json({ user, message: 'Avatar updated' });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Both current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

exports.updatePreferences = async (req, res, next) => {
  try {
    const { categories, emailAlerts, pushNotifications, breakingNewsAlerts, aiInsightsDigest, collaboratorActivity, industryAlerts } = req.body;

    const update = {};
    if (categories !== undefined) update['preferences.categories'] = categories;
    if (emailAlerts !== undefined) update['preferences.emailAlerts'] = emailAlerts;
    if (pushNotifications !== undefined) update['preferences.pushNotifications'] = pushNotifications;
    if (breakingNewsAlerts !== undefined) update['preferences.breakingNewsAlerts'] = breakingNewsAlerts;
    if (aiInsightsDigest !== undefined) update['preferences.aiInsightsDigest'] = aiInsightsDigest;
    if (collaboratorActivity !== undefined) update['preferences.collaboratorActivity'] = collaboratorActivity;
    if (industryAlerts !== undefined) update['preferences.industryAlerts'] = industryAlerts;

    const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true });
    res.json({ user, message: 'Preferences updated' });
  } catch (error) {
    next(error);
  }
};
