const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getPlans, upgradePlan, getHistory, getSession,
  verifyRazorpay, verifyPaypal, cancelSubscription,
} = require('../controllers/subscriptionController');

// Public
router.get('/plans', auth, getPlans);

// Payment initiation
router.post('/upgrade', auth, upgradePlan);

// Gateway-specific verification
router.post('/verify-razorpay', auth, verifyRazorpay);
router.post('/verify-paypal', auth, verifyPaypal);

// Session verification (Stripe)
router.get('/session/:sessionId', auth, getSession);

// History & cancellation
router.get('/history', auth, getHistory);
router.post('/cancel', auth, cancelSubscription);

// Note: Stripe webhook is mounted separately in app.js with raw body parser

module.exports = router;
