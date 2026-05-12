import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { subscriptionsAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [status, setStatus] = useState('verifying'); // verifying | success | error
  const [details, setDetails] = useState(null);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      verifySession(sessionId);
    } else {
      setStatus('error');
    }
  }, []);

  const verifySession = async (sessionId) => {
    try {
      const res = await subscriptionsAPI.verifySession(sessionId);
      if (res.data.status === 'paid' || res.data.status === 'complete') {
        setDetails(res.data);
        setStatus('success');
        // Update user from the activation response (primary path)
        if (res.data.user) {
          updateUser(res.data.user);
        } else {
          // Fallback: refresh user profile from auth endpoint
          try {
            const profileRes = await authAPI.getProfile();
            if (profileRes.data?.user) updateUser(profileRes.data.user);
          } catch {}
        }
      } else if (res.data.status === 'simulation') {
        setDetails({ plan: 'upgraded', customerEmail: '' });
        setStatus('success');
      } else {
        setStatus('error');
      }
    } catch (err) {
      console.error('Session verification failed:', err);
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        {status === 'verifying' && (
          <div className="glass-card rounded-2xl p-12 space-y-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
              <span className="material-symbols-outlined text-primary text-[40px]">hourglass_top</span>
            </div>
            <h2 className="font-headline-md text-headline-md text-on-surface">Verifying Payment...</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">Please wait while we confirm your transaction with Stripe.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="glass-card rounded-2xl p-12 space-y-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-green-600 text-[40px]">check_circle</span>
            </div>
            <h2 className="font-headline-md text-headline-md text-on-surface">Payment Successful! 🎉</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Your subscription has been activated. Welcome to the
              <span className="font-semibold text-primary capitalize"> {details?.plan || 'Premium'}</span> plan!
            </p>
            {details?.customerEmail && (
              <p className="text-sm text-on-surface-variant">
                A receipt has been sent to <strong>{details.customerEmail}</strong>
              </p>
            )}
            <div className="bg-surface-container-low rounded-xl p-4 text-left space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Plan</span>
                <span className="font-semibold text-on-surface capitalize">{details?.plan || 'Premium'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Status</span>
                <span className="font-semibold text-green-600">Active</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">Billing Cycle</span>
                <span className="font-semibold text-on-surface">Monthly</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => navigate('/')}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 transition-all">
                Go to Dashboard
              </button>
              <button onClick={() => navigate('/subscription')}
                className="flex-1 py-3 border border-outline-variant/20 text-on-surface rounded-xl font-label-md hover:bg-surface-container-low transition-all">
                Manage Plan
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="glass-card rounded-2xl p-12 space-y-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-red-600 text-[40px]">error</span>
            </div>
            <h2 className="font-headline-md text-headline-md text-on-surface">Verification Failed</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              We couldn't verify your payment. If you were charged, your subscription will be activated automatically within a few minutes.
            </p>
            <div className="flex gap-3">
              <button onClick={() => navigate('/subscription')}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 transition-all">
                Try Again
              </button>
              <button onClick={() => navigate('/help')}
                className="flex-1 py-3 border border-outline-variant/20 text-on-surface rounded-xl font-label-md hover:bg-surface-container-low transition-all">
                Contact Support
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
