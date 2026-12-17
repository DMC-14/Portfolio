import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SwitchButton from '../components/SwitchButton';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function AdminLogin({ profile }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState(profile?.email || '');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local or Vercel.');
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authErr) {
      setError(authErr.message);
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      <aside className="lg:col-span-6 bg-surface-card p-8 sm:p-12 lg:p-16 flex flex-col justify-between gap-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-surface-low flex items-center justify-center p-1.5">
            <img src="/images/optimized/My_Logo.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <span className="text-base font-bold tracking-tight text-on-surface">Portfolio Studio</span>
        </div>

        <div className="max-w-lg flex flex-col gap-5">
          <span className="type-label-sm uppercase text-accent-text">Cloud Content Manager</span>
          <h1 className="type-display-lg text-on-surface">Keep your portfolio fresh and up to date.</h1>
          <p className="type-body-lg text-on-surface-variant">
            Manage your projects, photography gallery (single &amp; batch uploads), profile, and credentials powered by Supabase &amp; Vercel.
          </p>
        </div>

        <p className="type-label-sm text-on-surface-variant tabular-nums">&copy; 2026 {profile?.name || 'Daniel Cabanas'}</p>
      </aside>

      <main className="lg:col-span-6 bg-surface p-8 sm:p-12 lg:p-16 flex flex-col justify-center relative">
        <div className="absolute top-6 right-6">
          <SwitchButton showLabel={false} />
        </div>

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

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="btn-tactile w-full py-3.5 px-6 rounded-full bg-accent text-[#0A0A0C] type-label-lg mt-1 disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>
          </form>

          <Link to="/" className="type-label-lg text-on-surface-variant hover:text-on-surface transition-colors">
            &larr; Back to portfolio
          </Link>
        </div>
      </main>
    </div>
  );
}
