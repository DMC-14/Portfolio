import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import SwitchButton from '../components/SwitchButton';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function AdminLogin({ profile }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState(profile?.email || '');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [confirmLogin, setConfirmLogin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    sessionStorage.removeItem('admin_session_verified');
  }, []);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local or Vercel.');
      return;
    }
    setConfirmLogin(true);
  };

  const handleConfirmedSignIn = async () => {
    setConfirmLogin(false);
    setLoading(true);
    setError('');
    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authErr) {
      sessionStorage.removeItem('admin_session_verified');
      setError(authErr.message);
    } else {
      sessionStorage.setItem('admin_session_verified', '1');
      navigate('/admin', { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 topbar-frosted">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-surface-card flex items-center justify-center p-1.5 shadow-sm">
              <img src="/images/optimized/My_Logo.png" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-sm sm:text-base font-bold tracking-tight text-on-surface">Portfolio Studio</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-on-surface type-label-sm btn-tactile">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
              <span>Portfolio</span>
            </Link>
            <SwitchButton showLabel={false} />
          </div>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <aside className="lg:col-span-6 bg-surface-card p-6 sm:p-12 lg:p-16 flex flex-col justify-between gap-8 lg:gap-12">
          <div className="max-w-lg flex flex-col gap-4 sm:gap-5 my-auto">
            <span className="type-label-sm uppercase text-accent-text">Cloud Content Manager</span>
            <h1 className="type-display-lg text-on-surface">Keep your portfolio fresh and up to date.</h1>
            <p className="type-body-lg text-on-surface-variant">
              Manage your projects, photography gallery (single &amp; batch uploads), profile, and credentials powered by Supabase &amp; Vercel.
            </p>
          </div>

          <p className="type-label-sm text-on-surface-variant tabular-nums">&copy; 2026 {profile?.name || 'Daniel Cabanas'}</p>
        </aside>

        <main className="lg:col-span-6 bg-surface p-6 sm:p-12 lg:p-16 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto flex flex-col gap-6">
            <div>
              <h2 className="type-headline-lg text-on-surface">Welcome back</h2>
              <p className="type-body-md text-on-surface-variant mt-1">Sign in with your Supabase Admin account.</p>
            </div>

            {error && (
              <div className="rounded-DEFAULT bg-red-500/10 px-4 py-3 text-sm font-medium text-red-500">
                {error}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="type-label-sm text-on-surface-variant">Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3.5 rounded-DEFAULT bg-surface-card text-sm text-on-surface border-0"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="type-label-sm text-on-surface-variant">Password</span>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-4 py-3.5 pr-12 rounded-DEFAULT bg-surface-card text-sm text-on-surface border-0"
                  />
                  <button
                    type="button"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-on-surface-variant hover:text-on-surface"
                  >
                    {showPw ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" y1="2" x2="22" y2="22" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-accent text-[#0A0A0C] type-label-lg mt-1 disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : 'Sign in'}</span>
                {!loading && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                )}
              </button>
            </form>
          </div>
        </main>
      </div>

      {/* Sign-in Confirmation Modal */}
      <AnimatePresence>
        {confirmLogin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmLogin(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-xl bg-surface-card border border-white/10 p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/15 text-accent-text grid place-items-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <polyline points="10 17 15 12 10 7" />
                    <line x1="15" y1="12" x2="3" y2="12" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-on-surface">Confirm Admin Sign In</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5 truncate">Sign in as {email}?</p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmLogin(false)}
                  className="px-4 py-2 rounded-full bg-surface-low hover:bg-surface-mid text-xs font-semibold text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedSignIn}
                  className="px-4 py-2 rounded-full bg-accent text-[#0A0A0C] text-xs font-semibold"
                >
                  Confirm &amp; Sign In
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
