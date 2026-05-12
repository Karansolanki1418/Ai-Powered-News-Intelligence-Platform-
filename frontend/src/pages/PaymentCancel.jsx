import { useNavigate } from 'react-router-dom';

export default function PaymentCancel() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center glass-card rounded-2xl p-12 space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
          <span className="material-symbols-outlined text-amber-600 text-[40px]">cancel</span>
        </div>
        <h2 className="font-headline-md text-headline-md text-on-surface">Payment Cancelled</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Your payment was cancelled. You have not been charged. You can try again whenever you're ready.
        </p>
        <div className="flex gap-3">
          <button onClick={() => navigate('/subscription')}
            className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 transition-all">
            View Plans
          </button>
          <button onClick={() => navigate('/')}
            className="flex-1 py-3 border border-outline-variant/20 text-on-surface rounded-xl font-label-md hover:bg-surface-container-low transition-all">
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
