import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { subscriptionsAPI, authAPI } from '../services/api';
import { redirectToCheckout } from '../services/stripe';
import { useAuth } from '../context/AuthContext';

const GATEWAY_INFO = {
  stripe: { label: 'Stripe', icon: 'credit_card', desc: 'Credit/Debit Card' },
  razorpay: { label: 'Razorpay', icon: 'account_balance', desc: 'UPI, Cards, Netbanking' },
  paypal: { label: 'PayPal', icon: 'account_balance_wallet', desc: 'PayPal Account' },
  simulation: { label: 'Demo Mode', icon: 'science', desc: 'Instant activation (dev)' },
};

export default function Subscription() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [plans, setPlans] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [availableGateways, setAvailableGateways] = useState([]);
  const [selectedGateway, setSelectedGateway] = useState('stripe');
  const [upgradingPlan, setUpgradingPlan] = useState(null);
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  useEffect(() => { fetchData(); }, []);

  // Handle legacy redirect
  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    const status = searchParams.get('status');
    if (status === 'success' && sessionId) {
      navigate(`/payment/success?session_id=${sessionId}`, { replace: true });
    } else if (status === 'cancelled') {
      showToast('Payment was cancelled. You can try again.', 'warn');
      setSearchParams({});
    }
  }, [searchParams]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pr, hr] = await Promise.all([subscriptionsAPI.getPlans(), subscriptionsAPI.getHistory()]);
      setPlans(pr.data.plans || []);
      setHistory(hr.data.paymentHistory || []);
      const gw = pr.data.gateways || [];
      setAvailableGateways(gw);
      if (gw.length > 0 && !gw.includes(selectedGateway)) {
        setSelectedGateway(gw[0]);
      }
    } catch {}
    finally { setLoading(false); }
  };

  const showToast = (m, type = 'success') => {
    setToast({ msg: m, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 5000);
  };

  // ── Load Razorpay SDK dynamically ─────────────────────────────────
  const loadRazorpayScript = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

  const handleUpgrade = async (planId) => {
    if (!planId || upgradingPlan) return;
    setUpgradingPlan(planId);
    try {
      const res = await subscriptionsAPI.upgrade({ plan: planId, gateway: selectedGateway });

      // ── STRIPE ───────────────────────────────────────────────────
      if (res.data.gateway === 'stripe') {
        // Prefer direct URL redirect (works without Stripe.js SDK)
        if (res.data.checkoutUrl) {
          window.location.href = res.data.checkoutUrl;
          return;
        }
        // Fallback: Stripe.js SDK redirect
        if (res.data.sessionId) {
          const result = await redirectToCheckout(res.data.sessionId);
          if (result?.error) showToast(result.error.message || 'Stripe redirect failed', 'error');
          return;
        }
      }

      // ── RAZORPAY ─────────────────────────────────────────────────
      if (res.data.gateway === 'razorpay') {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          showToast('Failed to load Razorpay SDK', 'error');
          return;
        }
        const options = {
          key: res.data.keyId,
          amount: res.data.amount,
          currency: res.data.currency,
          name: 'Datastraw Technologies',
          description: `${res.data.plan} Plan — Monthly`,
          order_id: res.data.orderId,
          prefill: { name: res.data.userName, email: res.data.userEmail },
          theme: { color: '#6C5CE7' },
          handler: async (response) => {
            // Verify payment server-side
            try {
              const verifyRes = await subscriptionsAPI.verifyRazorpay({
                orderId: res.data.orderId,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                plan: planId,
              });
              if (verifyRes.data.user) updateUser(verifyRes.data.user);
              showToast('Payment verified! Subscription activated.', 'success');
              fetchData();
            } catch (err) {
              showToast(err.response?.data?.message || 'Razorpay verification failed', 'error');
            }
          },
          modal: {
            ondismiss: () => {
              showToast('Payment cancelled', 'warn');
              setUpgradingPlan(null);
            },
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      }

      // ── PAYPAL ───────────────────────────────────────────────────
      if (res.data.gateway === 'paypal') {
        if (res.data.approveUrl) {
          // Store plan info for verification on return
          sessionStorage.setItem('paypal_order', JSON.stringify({ orderId: res.data.orderId, plan: planId }));
          window.location.href = res.data.approveUrl;
          return;
        }
      }

      // ── SIMULATION (dev mode instant activation) ─────────────────
      if (res.data.gateway === 'simulation') {
        if (res.data.user) updateUser(res.data.user);
        showToast(res.data.message || 'Demo: Subscription activated!', 'success');
        fetchData();
        return;
      }

      // ── Free downgrade ───────────────────────────────────────────
      if (res.data.user) {
        updateUser(res.data.user);
        showToast(res.data.message || `Downgraded to free plan`, 'success');
        fetchData();
        return;
      }

      // ── No gateway configured ────────────────────────────────────
      if (res.data.message) showToast(res.data.message, 'warn');
    } catch (err) {
      showToast(err.response?.data?.message || 'Upgrade failed', 'error');
    } finally {
      setUpgradingPlan(null);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription?')) return;
    try {
      const res = await subscriptionsAPI.cancel();
      if (res.data.user) updateUser(res.data.user);
      showToast('Subscription cancelled', 'warn');
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cancellation failed', 'error');
    }
  };

  const currentPlan = user?.subscriptionType || 'free';

  const toastStyle = {
    success: 'bg-inverse-surface text-inverse-on-surface',
    error: 'bg-red-600 text-white',
    warn: 'bg-amber-500 text-white',
  }[toast.type] || 'bg-inverse-surface text-inverse-on-surface';

  const gatewayButtonLabel = {
    stripe: 'Pay with Card',
    razorpay: 'Pay with Razorpay',
    paypal: 'Pay with PayPal',
    simulation: 'Activate (Demo)',
  };

  return (
    <>
      {toast.msg && (
        <div className={`fixed top-6 right-6 z-50 px-6 py-3 rounded-xl shadow-xl font-label-md max-w-sm ${toastStyle}`}>
          {toast.msg}
        </div>
      )}

      <div>
        <h2 className="font-headline-lg text-headline-lg text-on-surface">Subscription & Billing</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">Manage your plan and payment history.</p>
      </div>

      {/* Current Plan Banner */}
      <div className="glass-card rounded-xl p-6 flex items-center gap-6">
        <div className="w-16 h-16 rounded-2xl bg-primary-container/20 flex items-center justify-center">
          <span className="material-symbols-outlined text-primary text-[36px]">workspace_premium</span>
        </div>
        <div className="flex-1">
          <p className="font-label-md text-label-md text-on-surface-variant">Current Plan</p>
          <p className="font-headline-md text-headline-md text-on-surface font-bold capitalize">{currentPlan}</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Status: <span className={`font-semibold ${user?.subscriptionStatus === 'active' ? 'text-green-600' : user?.subscriptionStatus === 'cancelled' ? 'text-amber-600' : 'text-red-600'}`}>
              {user?.subscriptionStatus || 'active'}
            </span>
            {user?.subscriptionExpiryDate && ` • Renews ${new Date(user.subscriptionExpiryDate).toLocaleDateString()}`}
          </p>
        </div>
      </div>

      {/* ── Manage Subscription (only for paid plans) ─────────────── */}
      {currentPlan !== 'free' && (
        <div className="glass-card rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <span className="material-symbols-outlined text-primary text-[24px]">settings</span>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Manage Subscription</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Plan Info */}
            <div className="bg-surface-container-low rounded-xl p-4 space-y-2">
              <p className="text-xs text-on-surface-variant uppercase tracking-wider font-semibold">Plan</p>
              <p className="text-lg font-bold text-on-surface capitalize">{currentPlan}</p>
              <p className="text-sm text-on-surface-variant">
                ${plans.find(p => p.id === currentPlan)?.price || 0}/month
              </p>
            </div>

            {/* Status */}
            <div className="bg-surface-container-low rounded-xl p-4 space-y-2">
              <p className="text-xs text-on-surface-variant uppercase tracking-wider font-semibold">Status</p>
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${user?.subscriptionStatus === 'active' ? 'bg-green-500' : 'bg-amber-500'}`} />
                <p className="text-lg font-bold text-on-surface capitalize">{user?.subscriptionStatus || 'active'}</p>
              </div>
            </div>

            {/* Renewal / Expiry */}
            <div className="bg-surface-container-low rounded-xl p-4 space-y-2">
              <p className="text-xs text-on-surface-variant uppercase tracking-wider font-semibold">
                {user?.subscriptionStatus === 'cancelled' ? 'Expires' : 'Next Renewal'}
              </p>
              <p className="text-lg font-bold text-on-surface">
                {user?.subscriptionExpiryDate
                  ? new Date(user.subscriptionExpiryDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                  : 'N/A'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2 border-t border-outline-variant/20">
            {user?.subscriptionStatus === 'active' && (
              <>
                <button
                  onClick={() => handleUpgrade('free')}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-surface-container-highest text-on-surface-variant hover:bg-outline-variant/30 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
                  Downgrade to Free
                </button>
                <button
                  onClick={handleCancel}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-red-500/30 text-red-500 hover:bg-red-500/10 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">cancel</span>
                  Cancel Subscription
                </button>
              </>
            )}
            {user?.subscriptionStatus === 'cancelled' && (
              <p className="text-sm text-amber-600 dark:text-amber-400 flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">info</span>
                Your subscription is cancelled. You can resubscribe below.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Payment Gateway Selector */}
      {availableGateways.length > 1 && (
        <div className="glass-card rounded-xl p-4">
          <p className="font-label-md text-label-md text-on-surface-variant mb-3">Payment Method</p>
          <div className="flex gap-2 flex-wrap">
            {availableGateways.map(gw => {
              const info = GATEWAY_INFO[gw] || { label: gw, icon: 'payment', desc: '' };
              const isActive = selectedGateway === gw;
              return (
                <button
                  key={gw}
                  onClick={() => setSelectedGateway(gw)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-lg shadow-primary/20'
                      : 'bg-surface-container-highest text-on-surface-variant hover:bg-outline-variant/20'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{info.icon}</span>
                  <div className="text-left">
                    <p>{info.label}</p>
                    <p className={`text-[10px] ${isActive ? 'text-on-primary/70' : 'text-on-surface-variant'}`}>{info.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {availableGateways.length === 0 && !loading && (
        <div className="flex items-start gap-3 p-4 bg-amber-500/10 rounded-xl border border-amber-500/20">
          <span className="material-symbols-outlined text-amber-600 flex-shrink-0">warning</span>
          <div>
            <p className="font-label-md text-label-md font-semibold text-on-surface">No Payment Gateway Configured</p>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Add STRIPE_SECRET_KEY, RAZORPAY_KEY_ID, or PAYPAL_CLIENT_ID to your backend .env to enable payments.
            </p>
          </div>
        </div>
      )}

      {/* Plans */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">{Array(3).fill(0).map((_, i) => <div key={i} className="glass-card rounded-xl p-6 animate-pulse h-80" />)}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentPlan;
            const isUpgrading = upgradingPlan === plan.id;
            const noGateway = availableGateways.length === 0 && plan.price > 0;
            return (
              <div key={plan.id} className={`relative glass-card rounded-2xl p-6 flex flex-col transition-all ${
                plan.popular ? 'ring-2 ring-primary shadow-xl' : ''
              }`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-primary text-on-primary text-[10px] font-bold px-4 py-1 rounded-full uppercase tracking-wider">Most Popular</span>
                  </div>
                )}
                <div className="mb-4">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{plan.name}</h3>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="font-headline-lg text-headline-lg text-on-surface font-black">${plan.price}</span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">/{plan.interval}</span>
                  </div>
                </div>
                <ul className="space-y-2 flex-1 mb-6">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 font-body-sm text-body-sm text-on-surface-variant">
                      <span className="material-symbols-outlined text-secondary text-[16px] mt-0.5 flex-shrink-0">check_circle</span>
                      {f}
                    </li>
                  ))}
                </ul>
                {isCurrent ? (
                  <div className="w-full py-2.5 bg-surface-container-high rounded-xl font-label-md text-on-surface-variant text-center">
                    Current Plan
                  </div>
                ) : (
                  <button
                    onClick={() => handleUpgrade(plan.id)}
                    disabled={isUpgrading || upgradingPlan !== null || noGateway}
                    className={`w-full py-3 rounded-xl font-label-md transition-all disabled:opacity-50 ${
                      plan.popular
                        ? 'bg-primary text-on-primary shadow-lg shadow-primary/20 hover:opacity-90'
                        : 'border border-primary text-primary hover:bg-primary hover:text-on-primary'
                    }`}
                  >
                    {isUpgrading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="material-symbols-outlined text-[18px] animate-spin">autorenew</span>
                        Processing...
                      </span>
                    ) : noGateway ? (
                      'Payment Not Available'
                    ) : plan.price === 0 ? (
                      'Downgrade to Free'
                    ) : (
                      gatewayButtonLabel[selectedGateway] || `Upgrade to ${plan.name}`
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Security Notice */}
      <div className="flex items-start gap-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant/10">
        <span className="material-symbols-outlined text-primary flex-shrink-0">verified_user</span>
        <div>
          <p className="font-label-md text-label-md font-semibold text-on-surface">Secure Payment</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            All payments are verified server-side before subscription activation. We never store your card details.
            {availableGateways.length > 0 && ` Supported: ${availableGateways.map(g => GATEWAY_INFO[g]?.label || g).join(', ')}.`}
          </p>
        </div>
      </div>

      {/* Billing History */}
      {history.length > 0 && (
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-outline-variant/20 bg-surface-container-low/50">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Payment History</h3>
          </div>
          <div className="divide-y divide-outline-variant/10">
            {history.map((p, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${p.status === 'success' ? 'bg-green-100 dark:bg-green-900/30' : p.status === 'pending' ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                  <span className={`material-symbols-outlined text-[20px] ${p.status === 'success' ? 'text-green-600' : p.status === 'pending' ? 'text-amber-600' : 'text-red-600'}`}>
                    {p.status === 'success' ? 'check_circle' : p.status === 'pending' ? 'schedule' : 'error'}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="font-label-md font-semibold text-on-surface capitalize">{p.plan} Plan</p>
                  <p className="text-xs text-outline">{p.gateway} • {p.transactionId?.substring(0, 20)}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  p.status === 'success' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                  p.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                }`}>
                  {p.status}
                </span>
                <div className="text-right">
                  <p className="font-label-md font-semibold text-on-surface">${p.amount}</p>
                  <p className="text-xs text-outline">{new Date(p.date).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
