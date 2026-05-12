const User = require('../models/User');
const config = require('../config/env');
const {
  stripe, PLAN_CONFIG,
  verifyStripeSession, verifyRazorpaySignature,
  getPayPalAccessToken, capturePayPalOrder, verifyPayPalOrder,
  activateSubscription, recordFailedPayment,
} = require('../services/paymentService');

// ── Razorpay instance ───────────────────────────────────────────────
let razorpay = null;
if (config.razorpayKeyId && config.razorpayKeySecret) {
  const Razorpay = require('razorpay');
  razorpay = new Razorpay({ key_id: config.razorpayKeyId, key_secret: config.razorpayKeySecret });
  console.log('[Subscriptions] Razorpay initialized ✓');
}

// ── Available Gateways ──────────────────────────────────────────────
function getAvailableGateways() {
  const gateways = [];
  if (stripe) gateways.push('stripe');
  if (razorpay) gateways.push('razorpay');
  if (config.paypalClientId && config.paypalClientSecret) gateways.push('paypal');
  // Development simulation mode — allows testing without real payment providers
  if (gateways.length === 0 && config.nodeEnv !== 'production') {
    gateways.push('simulation');
  }
  return gateways;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /api/subscriptions/plans
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getPlans = async (req, res, next) => {
  try {
    const plans = [
      {
        id: 'free', name: 'Free', price: 0, currency: 'USD', interval: 'month',
        features: ['50 articles per day', 'Basic sentiment analysis', '3 saved articles', '1 alert', 'Community support'],
        limits: { articles: 50, savedArticles: 3, alerts: 1 },
      },
      {
        id: 'premium', name: 'Premium', price: 25, currency: 'USD', interval: 'month', popular: true,
        features: ['Unlimited articles', 'Full AI insights with OpenAI', 'Unlimited saved articles', '20 custom alerts', 'Personalized news feed', 'Priority support'],
        limits: { articles: -1, savedArticles: -1, alerts: 20 },
      },
      {
        id: 'enterprise', name: 'Enterprise', price: 50, currency: 'USD', interval: 'month',
        features: ['Everything in Premium', 'Advanced analytics', 'Admin dashboard', 'API access', 'Unlimited alerts', 'Dedicated support', 'Custom integrations'],
        limits: { articles: -1, savedArticles: -1, alerts: -1 },
      },
    ];
    const currentPlan = req.user ? req.user.subscriptionType : 'free';
    const gateways = getAvailableGateways();
    res.json({ plans, currentPlan, gateways });
  } catch (error) {
    next(error);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /api/subscriptions/upgrade
// Creates a payment session — does NOT activate subscription
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.upgradePlan = async (req, res, next) => {
  try {
    const { plan, gateway = 'stripe' } = req.body;
    const validPlans = ['free', 'premium', 'enterprise'];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({ message: 'Invalid plan' });
    }

    // Downgrade to free — no payment needed
    if (plan === 'free') {
      const user = await User.findByIdAndUpdate(req.user._id, {
        subscriptionType: 'free',
        subscriptionStatus: 'active',
        subscriptionExpiryDate: null,
        pendingPaymentSessionId: null,
      }, { new: true, select: '-password' });
      return res.json({ message: 'Downgraded to free plan', user });
    }

    const planInfo = PLAN_CONFIG[plan];
    if (!planInfo || planInfo.price === 0) {
      return res.status(400).json({ message: 'Invalid paid plan' });
    }

    // ── STRIPE ─────────────────────────────────────────────────────
    if (gateway === 'stripe') {
      if (!stripe) {
        return res.status(503).json({ message: 'Stripe is not configured. Add STRIPE_SECRET_KEY to enable payments.' });
      }

      // Idempotency: reuse existing pending session
      if (req.user.pendingPaymentSessionId) {
        try {
          const existing = await stripe.checkout.sessions.retrieve(req.user.pendingPaymentSessionId);
          if (existing.status === 'open') {
            return res.json({
              message: 'Existing checkout session found',
              checkoutUrl: existing.url,
              sessionId: existing.id,
            });
          }
        } catch { /* session expired, create new */ }
      }

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        customer_email: req.user.email,
        client_reference_id: req.user._id.toString(),
        metadata: { plan, userId: req.user._id.toString() },
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Datastraw ${planInfo.name} Plan`,
              description: `Monthly subscription to ${planInfo.name} plan`,
            },
            unit_amount: planInfo.price * 100,
          },
          quantity: 1,
        }],
        success_url: `${config.clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${config.clientUrl}/payment/cancel`,
      });

      // Store pending session to prevent duplicates
      await User.findByIdAndUpdate(req.user._id, { pendingPaymentSessionId: session.id });

      return res.json({
        message: 'Checkout session created',
        checkoutUrl: session.url,
        sessionId: session.id,
        gateway: 'stripe',
      });
    }

    // ── RAZORPAY ───────────────────────────────────────────────────
    if (gateway === 'razorpay') {
      if (!razorpay) {
        return res.status(503).json({ message: 'Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.' });
      }

      const order = await razorpay.orders.create({
        amount: planInfo.price * 100, // paise
        currency: 'USD',
        receipt: `order_${req.user._id}_${Date.now()}`,
        notes: { plan, userId: req.user._id.toString() },
      });

      await User.findByIdAndUpdate(req.user._id, { pendingPaymentSessionId: order.id });

      return res.json({
        message: 'Razorpay order created',
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: config.razorpayKeyId, // public key only
        gateway: 'razorpay',
        plan,
        userName: req.user.name,
        userEmail: req.user.email,
      });
    }

    // ── PAYPAL ─────────────────────────────────────────────────────
    if (gateway === 'paypal') {
      if (!config.paypalClientId || !config.paypalClientSecret) {
        return res.status(503).json({ message: 'PayPal is not configured. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET.' });
      }

      // Create PayPal order server-side
      const token = await getPayPalAccessToken();
      const base = config.paypalMode === 'sandbox'
        ? 'https://api-m.sandbox.paypal.com'
        : 'https://api-m.paypal.com';

      const orderRes = await fetch(`${base}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{
            amount: { currency_code: 'USD', value: planInfo.price.toFixed(2) },
            description: `Datastraw ${planInfo.name} Plan — Monthly`,
            custom_id: `${req.user._id}|${plan}`,
          }],
          application_context: {
            return_url: `${config.clientUrl}/payment/success?gateway=paypal`,
            cancel_url: `${config.clientUrl}/payment/cancel`,
            brand_name: 'Datastraw Technologies',
          },
        }),
      });
      const orderData = await orderRes.json();

      if (orderData.id) {
        await User.findByIdAndUpdate(req.user._id, { pendingPaymentSessionId: orderData.id });
        const approveLink = orderData.links?.find(l => l.rel === 'approve')?.href;
        return res.json({
          message: 'PayPal order created',
          orderId: orderData.id,
          approveUrl: approveLink,
          gateway: 'paypal',
        });
      }

      return res.status(500).json({ message: 'Failed to create PayPal order' });
    }

    // ── SIMULATION MODE (development only) ─────────────────────────
    if (gateway === 'simulation' && config.nodeEnv !== 'production') {
      const simTxId = `SIM-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
      console.log(`[Subscriptions] 🧪 Simulation payment for ${plan} plan (user: ${req.user._id}, tx: ${simTxId})`);

      const user = await activateSubscription(
        req.user._id, plan, 'simulation', simTxId, PLAN_CONFIG[plan]?.price
      );

      return res.json({
        message: `Simulation: ${planInfo.name} plan activated instantly`,
        user,
        gateway: 'simulation',
        transactionId: simTxId,
      });
    }

    // ── NO GATEWAY CONFIGURED ──────────────────────────────────────
    return res.status(503).json({
      message: 'No payment gateway configured. Add STRIPE_SECRET_KEY, RAZORPAY_KEY_ID, or PAYPAL_CLIENT_ID to enable payments.',
      availableGateways: getAvailableGateways(),
    });
  } catch (error) {
    next(error);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /api/subscriptions/verify-razorpay
// Verifies Razorpay payment signature and activates subscription
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.verifyRazorpay = async (req, res, next) => {
  try {
    const { orderId, paymentId, signature, plan } = req.body;
    if (!orderId || !paymentId || !signature || !plan) {
      return res.status(400).json({ message: 'Missing verification parameters' });
    }

    const { verified } = verifyRazorpaySignature(orderId, paymentId, signature);
    if (!verified) {
      await recordFailedPayment(req.user._id, plan, 'razorpay', paymentId, 'Signature verification failed');
      return res.status(400).json({ message: 'Payment verification failed — signature mismatch' });
    }

    const user = await activateSubscription(req.user._id, plan, 'razorpay', paymentId, PLAN_CONFIG[plan]?.price);
    res.json({ message: 'Payment verified and subscription activated', user });
  } catch (error) {
    next(error);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /api/subscriptions/verify-paypal
// Captures PayPal order and activates subscription
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.verifyPaypal = async (req, res, next) => {
  try {
    const { orderId, plan } = req.body;
    if (!orderId || !plan) {
      return res.status(400).json({ message: 'Missing PayPal order ID or plan' });
    }

    // Verify order ownership before capture — prevents user A capturing user B's order
    try {
      const orderCheck = await verifyPayPalOrder(orderId);
      if (orderCheck.customId) {
        const [ownerUserId] = orderCheck.customId.split('|');
        if (ownerUserId !== req.user._id.toString()) {
          console.error(`[Subscriptions] PayPal ownership mismatch: order ${orderId} belongs to ${ownerUserId}, requested by ${req.user._id}`);
          return res.status(403).json({ message: 'This order does not belong to your account' });
        }
      }
    } catch (ownerErr) {
      console.warn(`[Subscriptions] PayPal ownership check skipped: ${ownerErr.message}`);
    }

    const capture = await capturePayPalOrder(orderId);
    if (!capture.verified) {
      await recordFailedPayment(req.user._id, plan, 'paypal', orderId, 'PayPal capture failed');
      return res.status(400).json({ message: 'PayPal payment capture failed' });
    }

    const user = await activateSubscription(req.user._id, plan, 'paypal', capture.transactionId, capture.amount || PLAN_CONFIG[plan]?.price);
    res.json({ message: 'PayPal payment verified and subscription activated', user });
  } catch (error) {
    next(error);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /api/subscriptions/cancel
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.cancelSubscription = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.user._id, {
      subscriptionStatus: 'cancelled',
      pendingPaymentSessionId: null,
    }, { new: true, select: '-password' });

    await require('../services/notificationService').createNotification(req.user._id, {
      type: 'subscription',
      title: 'Subscription Cancelled',
      message: 'Your subscription has been cancelled. You can resubscribe anytime.',
      icon: 'cancel',
      link: '/subscription',
    });

    res.json({ message: 'Subscription cancelled', user });
  } catch (error) {
    next(error);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// POST /api/subscriptions/webhook — Stripe webhook
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.handleWebhook = async (req, res) => {
  if (!stripe) return res.status(400).json({ message: 'Stripe not configured' });

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, config.stripeWebhookSecret);
  } catch (err) {
    console.error('[Stripe Webhook] Signature verification failed:', err.message);
    return res.status(400).json({ message: `Webhook Error: ${err.message}` });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const { plan, userId } = session.metadata || {};

        // CRITICAL: Only activate if payment was actually received
        if (session.payment_status === 'paid' && plan && userId) {
          await activateSubscription(userId, plan, 'stripe', session.payment_intent || session.id);
        } else if (session.payment_status !== 'paid') {
          console.log(`[Stripe Webhook] Session ${session.id} completed but payment_status=${session.payment_status} — waiting`);
        }
        break;
      }

      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object;
        const { plan, userId } = session.metadata || {};
        if (plan && userId) {
          await activateSubscription(userId, plan, 'stripe', session.payment_intent || session.id);
        }
        break;
      }

      case 'checkout.session.async_payment_failed': {
        const session = event.data.object;
        const { plan, userId } = session.metadata || {};
        if (plan && userId) {
          await recordFailedPayment(userId, plan, 'stripe', session.id, 'Async payment failed');
        }
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object;
        // Find user by payment intent and downgrade
        const user = await User.findOne({ 'paymentHistory.transactionId': charge.payment_intent });
        if (user) {
          await User.findByIdAndUpdate(user._id, {
            subscriptionType: 'free',
            subscriptionStatus: 'active',
            subscriptionExpiryDate: null,
          });
          console.log(`[Stripe Webhook] Refund processed — user ${user._id} downgraded to free`);
        }
        break;
      }

      default:
        console.log(`[Stripe Webhook] Unhandled event: ${event.type}`);
    }
  } catch (err) {
    console.error(`[Stripe Webhook] Handler error for ${event.type}:`, err.message);
  }

  res.json({ received: true });
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /api/subscriptions/session/:sessionId — Verify Stripe session
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getSession = async (req, res, next) => {
  try {
    if (!stripe) {
      return res.status(503).json({ status: 'unavailable', message: 'Stripe not configured' });
    }
    const result = await verifyStripeSession(req.params.sessionId);

    // Validate session ownership — prevent user A from checking user B's session
    if (result.userId && req.user && result.userId !== req.user._id.toString()) {
      console.warn(`[Subscriptions] Stripe session ownership mismatch: session belongs to ${result.userId}, requested by ${req.user._id}`);
      return res.status(403).json({ status: 'forbidden', message: 'This session does not belong to your account' });
    }

    // ── Activate subscription if payment is confirmed ────────────
    // This is the fallback activation path when webhook secret isn't configured.
    // The webhook is the primary path, but this ensures activation on redirect.
    if (result.verified && result.plan && req.user) {
      try {
        const user = await activateSubscription(
          req.user._id.toString(),
          result.plan,
          'stripe',
          result.transactionId || req.params.sessionId,
          result.amount || PLAN_CONFIG[result.plan]?.price
        );
        return res.json({
          status: 'paid',
          plan: result.plan,
          customerEmail: result.customerEmail,
          verified: true,
          user,
        });
      } catch (activationErr) {
        // Idempotency: if already activated, still return success
        if (activationErr.message?.includes('Duplicate')) {
          console.log(`[Subscriptions] Session ${req.params.sessionId} already activated`);
        } else {
          console.error(`[Subscriptions] Activation from session verify failed:`, activationErr.message);
        }
      }
    }

    res.json({
      status: result.verified ? 'paid' : 'unpaid',
      plan: result.plan,
      customerEmail: result.customerEmail,
      verified: result.verified,
    });
  } catch (error) {
    next(error);
  }
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET /api/subscriptions/history
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
exports.getHistory = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('paymentHistory subscriptionType subscriptionStatus subscriptionExpiryDate');
    res.json({
      paymentHistory: user.paymentHistory || [],
      subscriptionType: user.subscriptionType,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionExpiryDate: user.subscriptionExpiryDate,
    });
  } catch (error) {
    next(error);
  }
};
