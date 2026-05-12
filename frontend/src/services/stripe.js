import { loadStripe } from '@stripe/stripe-js';

let stripePromise = null;

export const getStripe = () => {
  if (!stripePromise) {
    const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
    if (!key) {
      console.warn('[Stripe] No VITE_STRIPE_PUBLISHABLE_KEY — Stripe disabled');
      return null;
    }
    stripePromise = loadStripe(key);
  }
  return stripePromise;
};

export const redirectToCheckout = async (sessionId) => {
  const stripe = await getStripe();
  if (!stripe) {
    console.error('[Stripe] SDK not loaded');
    return { error: { message: 'Stripe not configured' } };
  }
  return stripe.redirectToCheckout({ sessionId });
};
