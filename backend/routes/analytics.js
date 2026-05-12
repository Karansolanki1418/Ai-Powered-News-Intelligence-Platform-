const router = require('express').Router();
const auth = require('../middleware/auth');
const { getAnalytics } = require('../controllers/analyticsController');

// Protected — requires authentication
router.get('/', auth, getAnalytics);

module.exports = router;
