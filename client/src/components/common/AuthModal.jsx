import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Shield, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    authModalTab,
    setAuthModalTab,
    login,
    register,
    demoLogin,
  } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError('');
  }, [authModalOpen, authModalTab]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, setAuthModalOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (authModalTab === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (role) => {
    setError('');
    setSubmitting(true);
    try {
      await demoLogin(role);
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAuthModalOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="glass-card relative z-10 w-full max-w-md border border-cyan-500/30 p-6"
          >
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              aria-label="Close sign in dialog"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 text-white">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Sandbox Access Control
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Demo-only JWT authentication — zero real PII collected
                </p>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/90">
              <button
                type="button"
                onClick={() => setAuthModalTab('login')}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  authModalTab === 'login'
                    ? 'bg-white text-slate-900 shadow dark:bg-slate-800 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthModalTab('register')}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  authModalTab === 'register'
                    ? 'bg-white text-slate-900 shadow dark:bg-slate-800 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Create Demo Account
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {authModalTab === 'register' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Cyber Analyst"
                    className="cyber-input"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Demo Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@smsstorm.demo"
                  className="cyber-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="cyber-input"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="cyber-btn-primary w-full py-2.5"
              >
                {authModalTab === 'login' ? (
                  <>
                    <Lock className="h-4 w-4" />
                    {submitting ? 'Verifying...' : 'Sign In'}
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    {submitting ? 'Creating...' : 'Register Demo Account'}
                  </>
                )}
              </button>
            </form>

            {/* 1-Click Demo Credentials */}
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                1-Click Sandbox Evaluation Accounts
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="quick-demo-admin"
                  disabled={submitting}
                  onClick={() => handleQuickDemo('admin')}
                  className="cyber-btn-secondary flex-col items-start gap-0.5 px-3 py-2 text-left"
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold text-purple-600 dark:text-purple-300">
                    <Shield className="h-3.5 w-3.5" /> Demo Admin
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">admin@smsstorm.demo</span>
                </button>
                <button
                  type="button"
                  data-testid="quick-demo-operator"
                  disabled={submitting}
                  onClick={() => handleQuickDemo('operator')}
                  className="cyber-btn-secondary flex-col items-start gap-0.5 px-3 py-2 text-left"
                >
                  <span className="text-xs font-bold text-cyan-600 dark:text-cyan-300">
                    Demo Operator
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">operator@smsstorm.demo</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
