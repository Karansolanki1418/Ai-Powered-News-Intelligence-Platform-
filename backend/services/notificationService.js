const Notification = require('../models/Notification');

/**
 * Create a notification for a user.
 * Reusable from any service/controller.
 */
exports.createNotification = async (userId, { type = 'system', title, message, icon = 'notifications', link = null }) => {
  try {
    const notification = await Notification.create({ userId, type, title, message, icon, link });
    return notification;
  } catch (err) {
    console.error('[NotificationService] Failed to create notification:', err.message);
    return null;
  }
};

/**
 * Create notifications for multiple users.
 */
exports.createBulkNotifications = async (userIds, { type, title, message, icon, link }) => {
  try {
    const docs = userIds.map(userId => ({ userId, type, title, message, icon, link }));
    return await Notification.insertMany(docs);
  } catch (err) {
    console.error('[NotificationService] Bulk create error:', err.message);
    return [];
  }
};
