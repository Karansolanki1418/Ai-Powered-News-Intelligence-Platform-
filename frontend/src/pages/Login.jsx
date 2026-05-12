import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DatastrawLogo from '../components/DatastrawLogo';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, loading, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      // error handled in context
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-margin-mobile">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl"></div>
      </div>

      <div className="glass-card rounded-2xl p-xl w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-8 justify-center">
          <DatastrawLogo size={44} />
          <div>
            <h1 className="font-headline-md text-headline-md font-black text-on-surface">Datastraw</h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Technologies</p>
          </div>
        </div>

        <h2 className="font-headline-sm text-headline-sm text-on-surface text-center mb-2">Welcome back</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant text-center mb-8">Sign in to your intelligence dashboard</p>

        {error && (
          <div className="bg-error-container/20 border border-error/20 text-error rounded-lg p-3 mb-6 text-body-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-md">
          <div className="space-y-xs">
            <label className="font-label-md text-label-md text-on-surface-variant block">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              placeholder="alex@luminousai.io"
              className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg p-sm font-body-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all" />
          </div>
          <div className="space-y-xs">
            <label className="font-label-md text-label-md text-on-surface-variant block">Password</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required
                placeholder="Enter your password"
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-lg p-sm pr-10 font-body-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all" />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline-variant hover:text-primary transition-colors">
                <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="rounded text-primary focus:ring-primary/20 border-outline-variant" />
              <span className="font-body-sm text-body-sm text-on-surface-variant">Remember me</span>
            </label>
            <a href="#" className="font-body-sm text-body-sm text-primary hover:underline">Forgot password?</a>
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-primary text-on-primary font-label-md text-label-md rounded-xl hover:bg-primary-container transition-all active:scale-95 shadow-lg shadow-primary/20 disabled:opacity-50 mt-4">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="font-body-sm text-body-sm text-on-surface-variant text-center mt-8">
          Don't have an account? <Link to="/register" className="text-primary font-semibold hover:underline">Create one</Link>
        </p>



      </div>
    </div>
  );
}
