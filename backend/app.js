const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { apiLimiter, paymentLimiter, sessionVerifyLimiter, webhookLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const config = require('./config/env');

const app = express();

// Security
app.use(helmet());
app.use(cors({
  origin: config.clientUrl,
  credentials: true,
}));

// Stripe webhook needs raw body — mount BEFORE json parser
const { handleWebhook } = require('./controllers/subscriptionController');
app.post('/api/subscriptions/webhook',
  webhookLimiter,
  express.raw({ type: 'application/json' }),
  handleWebhook
);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// Rate limiting
app.use('/api/', apiLimiter);

// Payment-specific rate limiting (tighter)
app.use('/api/subscriptions/upgrade', paymentLimiter);
app.use('/api/subscriptions/verify-razorpay', paymentLimiter);
app.use('/api/subscriptions/verify-paypal', paymentLimiter);
app.use('/api/subscriptions/session', sessionVerifyLimiter);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/articles', require('./routes/articles'));
app.use('/api/search', require('./routes/search'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/saved', require('./routes/saved'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/notifications', require('./routes/notifications'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

module.exports = app;
