require('dotenv').config();

const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-news-dashboard',
  jwtSecret: process.env.JWT_SECRET || 'fallback-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  newsdataApiKey: process.env.NEWSDATA_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  // Stripe
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  // Razorpay
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  // PayPal
  paypalClientId: process.env.PAYPAL_CLIENT_ID || '',
  paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
  paypalMode: process.env.PAYPAL_MODE || 'sandbox',
  // Frontend
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

// ── Startup Security Validation ─────────────────────────────────────
const PLACEHOLDER = 'ROTATE_ME';

// Block startup in production with unrotated secrets
if (config.nodeEnv === 'production') {
  const critical = [
    ['MONGODB_URI', config.mongoUri],
    ['JWT_SECRET', config.jwtSecret],
  ];
  const unrotated = critical.filter(([, v]) => v === PLACEHOLDER || v === 'fallback-secret');
  if (unrotated.length > 0) {
    console.error(`[SECURITY] 🔴 FATAL: Unrotated secrets detected: ${unrotated.map(([k]) => k).join(', ')}`);
    console.error('[SECURITY] 🔴 Rotate these in your .env before deploying to production.');
    process.exit(1);
  }
  if (!config.stripeSecretKey && !config.razorpayKeyId && !config.paypalClientId) {
    console.error('[SECURITY] 🔴 No payment gateway configured in production — payments will fail');
  }
}

// Development warnings
if (config.jwtSecret === 'fallback-secret' || config.jwtSecret === PLACEHOLDER) {
  console.warn('[SECURITY] ⚠️  Using placeholder JWT secret — set JWT_SECRET in .env');
}
if (config.mongoUri === PLACEHOLDER) {
  console.warn('[SECURITY] ⚠️  MONGODB_URI is a placeholder — set it in .env');
}

// Log configured payment gateways (without leaking keys)
const gateways = [];
if (config.stripeSecretKey) gateways.push('Stripe');
if (config.razorpayKeyId && config.razorpayKeySecret) gateways.push('Razorpay');
if (config.paypalClientId && config.paypalClientSecret) gateways.push('PayPal');
if (gateways.length > 0) {
  console.log(`[Config] Payment gateways: ${gateways.join(', ')}`);
} else {
  console.log('[Config] No payment gateways configured — subscription upgrades will be unavailable');
}

module.exports = config;
