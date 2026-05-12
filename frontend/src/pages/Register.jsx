import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DatastrawLogo from '../components/DatastrawLogo';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const { register, loading, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters');
      return;
    }
    try {
      await register(name, email, password);
      navigate('/');
    } catch (err) {
      // error handled in context
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-margin-mobile">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/3 left-1/3 w-96 h-96 bg-tertiary/5 rounded-full blur-3xl"></div>
      </div>

      <div className="glass-card rounded-2xl p-xl w-full max-w-md relative z-10">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <DatastrawLogo size={44} />
          <div>
            <h1 className="font-headline-md text-headline-md font-black text-on-surface">Datastraw</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Technologies</p>
          </div>
        </div>

        <h2 className="font-headline-sm text-headline-sm text-on-surface text-center mb-2">Create your account</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant text-center mb-8">Start your intelligence journey</p>

        {displayError && (
          <div className="bg-error-container/20 border border-error/20 text-error rounded-lg p-3 mb-6 text-body-sm text-center">
            {displayError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-md">
          <div className="space-y-xs">
            <label className="font-label-md text-label-md text-on-surface-variant block">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
              placeholder="Alex Rivers"
              className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg p-sm font-body-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all" />
          </div>
          <div className="space-y-xs">
            <label className="font-label-md text-label-md text-on-surface-variant block">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              placeholder="alex@example.com"
              className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg p-sm font-body-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all" />
          </div>
          <div className="space-y-xs">
            <label className="font-label-md text-label-md text-on-surface-variant block">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
              placeholder="Minimum 6 characters"
              className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg p-sm font-body-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all" />
          </div>
          <div className="space-y-xs">
            <label className="font-label-md text-label-md text-on-surface-variant block">Confirm Password</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required
              placeholder="Repeat your password"
              className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg p-sm font-body-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all" />
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-primary text-on-primary font-label-md text-label-md rounded-xl hover:bg-primary-container transition-all active:scale-95 shadow-lg shadow-primary/20 disabled:opacity-50 mt-2">
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="font-body-sm text-body-sm text-on-surface-variant text-center mt-8">
          Already have an account? <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
