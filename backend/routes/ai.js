const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getSummaries, getSentiments, getInsights, triggerProcessing, getStats
} = require('../controllers/aiController');

router.get('/summary', auth, getSummaries);
router.get('/sentiment', auth, getSentiments);
router.get('/insights', auth, getInsights);
router.get('/stats', auth, getStats);
router.post('/process', auth, triggerProcessing);

module.exports = router;
