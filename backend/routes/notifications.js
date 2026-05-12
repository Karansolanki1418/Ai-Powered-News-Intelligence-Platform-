const router = require('express').Router();
const {
  getAll, getUnreadCount, markRead, markAllRead, deleteNotification
} = require('../controllers/notificationController');
const auth = require('../middleware/auth');

router.get('/', auth, getAll);
router.get('/unread-count', auth, getUnreadCount);
router.put('/read-all', auth, markAllRead);
router.put('/:id/read', auth, markRead);
router.delete('/:id', auth, deleteNotification);

module.exports = router;
