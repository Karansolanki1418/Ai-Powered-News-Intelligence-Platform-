/**
 * Centralized Payment Verification Service
 * Single source of truth for subscription activation — prevents spoofed payments.
 */
const User = require('../models/User');
const config = require('../config/env');
const crypto = require('crypto');
const { createNotification } = require('./notificationService');

const PLAN_CONFIG = {
  free: { name: 'Free', price: 0 },
  premium: { name: 'Premium', price: 25 },
  enterprise: { name: 'Enterprise', price: 50 },
};

// ── Stripe Verification ─────────────────────────────────────────────
let stripe = null;
if (config.stripeSecretKey) {
  stripe = require('stripe')(config.stripeSecretKey);
  console.log('[PaymentService] Stripe initialized ✓');
}

async function verifyStripeSession(sessionId) {
  if (!stripe) throw new Error('Stripe not configured');
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  return {
    verified: session.payment_status === 'paid',
    plan: session.metadata?.plan,
    userId: session.metadata?.userId,
    transactionId: session.payment_intent || session.id,
    customerEmail: session.customer_email,
    amount: session.amount_total ? session.amount_total / 100 : 0,
  };
}

// ── Razorpay Verification ───────────────────────────────────────────
function verifyRazorpaySignature(orderId, paymentId, signature) {
  if (!config.razorpayKeySecret) throw new Error('Razorpay not configured');
  const body = orderId + '|' + paymentId;
  const expected = crypto
    .createHmac('sha256', config.razorpayKeySecret)
    .update(body)
    .digest('hex');
  return { verified: expected === signature };
}

// ── PayPal Verification ─────────────────────────────────────────────
async function getPayPalAccessToken() {
  if (!config.paypalClientId || !config.paypalClientSecret) {
    throw new Error('PayPal not configured');
  }
  const base = config.paypalMode === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

  const auth = Buffer.from(`${config.paypalClientId}:${config.paypalClientSecret}`).toString('base64');
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const data = await res.json();
  return data.access_token;
}

async function verifyPayPalOrder(orderId) {
  const token = await getPayPalAccessToken();
  const base = config.paypalMode === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

  const res = await fetch(`${base}/v2/checkout/orders/${orderId}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  const order = await res.json();
  return {
    verified: order.status === 'COMPLETED',
    status: order.status,
    amount: order.purchase_units?.[0]?.amount?.value,
    customId: order.purchase_units?.[0]?.custom_id || null,
  };
}

async function capturePayPalOrder(orderId) {
  const token = await getPayPalAccessToken();
  const base = config.paypalMode === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

  const res = await fetch(`${base}/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  const data = await res.json();
  const capturedAmount = data.purchase_units?.[0]?.payments?.captures?.[0]?.amount;
  return {
    verified: data.status === 'COMPLETED',
    transactionId: data.purchase_units?.[0]?.payments?.captures?.[0]?.id || orderId,
    amount: capturedAmount?.value ? parseFloat(capturedAmount.value) : undefined,
    customId: data.purchase_units?.[0]?.custom_id || null,
  };
}

// ── Subscription Activation (single entry point) ────────────────────
// This is the ONLY function that should ever set subscriptionStatus to 'active'
async function activateSubscription(userId, plan, gateway, transactionId, amount) {
  // Idempotency: check if this transaction was already processed
  const existing = await User.findOne({
    _id: userId,
    'paymentHistory.transactionId': transactionId,
  });
  if (existing) {
    console.log(`[PaymentService] Duplicate transaction ${transactionId} — skipping`);
    return existing;
  }

  const planInfo = PLAN_CONFIG[plan];
  if (!planInfo) throw new Error(`Invalid plan: ${plan}`);

  // ── Amount validation (prevents underpayment attacks) ─────────────
  if (planInfo.price > 0 && amount !== undefined && amount !== null) {
    const paidAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(paidAmount) || paidAmount < planInfo.price) {
      const msg = `Amount mismatch: paid $${paidAmount}, expected $${planInfo.price}`;
      console.error(`[PaymentService] ✗ ${msg} (user: ${userId}, gateway: ${gateway})`);
      throw new Error(msg);
    }
  }

  const expiryDate = new Date();
  expiryDate.setMonth(expiryDate.getMonth() + 1);

  const paymentRecord = {
    amount: amount || planInfo.price,
    currency: 'USD',
    gateway,
    plan,
    status: 'success',
    date: new Date(),
    transactionId,
  };

  const user = await User.findByIdAndUpdate(userId, {
    subscriptionType: plan,
    subscriptionStatus: 'active',
    subscriptionExpiryDate: expiryDate,
    pendingPaymentSessionId: null, // Clear pending session
    $push: { paymentHistory: paymentRecord },
  }, { new: true, select: '-password' });

  console.log(`[PaymentService] ✓ ${gateway} — User ${userId} activated ${plan} (tx: ${transactionId}, amount: $${amount || planInfo.price})`);

  await createNotification(userId, {
    type: 'subscription',
    title: 'Payment Confirmed!',
    message: `Your ${planInfo.name} plan is now active. Thank you for subscribing!`,
    icon: 'verified',
    link: '/subscription',
  });

  return user;
}

// ── Record Failed Payment ───────────────────────────────────────────
async function recordFailedPayment(userId, plan, gateway, transactionId, reason) {
  await User.findByIdAndUpdate(userId, {
    pendingPaymentSessionId: null,
    $push: {
      paymentHistory: {
        amount: PLAN_CONFIG[plan]?.price || 0,
        currency: 'USD',
        gateway,
        plan,
        status: 'failed',
        date: new Date(),
        transactionId: transactionId || `FAILED-${Date.now()}`,
      },
    },
  });

  await createNotification(userId, {
    type: 'alert',
    title: 'Payment Failed',
    message: reason || 'Your payment could not be processed. Please try again.',
    icon: 'error',
    link: '/subscription',
  });

  console.log(`[PaymentService] ✗ ${gateway} payment failed for user ${userId}: ${reason}`);
}

module.exports = {
  stripe,
  PLAN_CONFIG,
  verifyStripeSession,
  verifyRazorpaySignature,
  getPayPalAccessToken,
  verifyPayPalOrder,
  capturePayPalOrder,
  activateSubscription,
  recordFailedPayment,
};
