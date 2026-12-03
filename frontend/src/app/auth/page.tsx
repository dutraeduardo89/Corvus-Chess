'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type CorvusPreferences,
} from '@/lib/preferences';

type AuthTab = 'signin' | 'register';

export default function AuthPage() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<CorvusPreferences>(DEFAULT_PREFERENCES);
  const [tab, setTab] = useState<AuthTab>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadPreferences();
    setPrefs(loaded);
    setDisplayName(loaded.displayName);
  }, []);

  const handleGuestContinue = () => {
    const cleanName = displayName.trim() || 'Guest Player';
    const next: CorvusPreferences = {
      ...prefs,
      displayName: cleanName,
      handle: `@${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      authMode: 'guest',
    };
    savePreferences(next);
    router.push('/hub');
  };

  const handleForgotPassword = () => {
    setStatusMessage('Password recovery will connect to the Task 3 auth endpoint.');
  };

  const handleOnlineSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setStatusMessage('Enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setStatusMessage('Enter a password of at least 4 characters.');
      return;
    }

    const cleanName = displayName.trim() || email.split('@')[0];
    const next: CorvusPreferences = {
      ...prefs,
      displayName: cleanName,
      handle: `@${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      authMode: 'online',
      networkMode: 'online',
    };
    savePreferences(next);
    setPrefs(next);
    setStatusMessage(
      tab === 'register'
        ? 'Account saved locally. Server sync arrives in Task 3.'
        : 'Signed in locally. Server session sync arrives in Task 3.'
    );
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#140f0b] px-4 py-8 text-[#1a1410] sm:px-6">
      <div className="w-full max-w-4xl">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Link
            href="/hub"
            className="inline-flex items-center rounded-sm border border-[#5e462c] bg-[#2c2016] px-3.5 py-1.5 font-sans text-xs font-semibold text-[#efe3c6] transition hover:border-[#c99642] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
          >
            ← Back to Hub
          </Link>
          <Link
            href="/"
            className="font-sans text-xs font-medium text-[#d8c59e] underline-offset-4 transition hover:text-[#efe3c6] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
          >
            Start Screen
          </Link>
        </div>

        <div className="grid grid-cols-1 overflow-hidden rounded-sm border border-[#473626] bg-[#efe3c6] shadow-2xl md:grid-cols-[1.05fr_1fr]">
          <aside className="relative flex min-h-[240px] flex-col justify-end overflow-hidden bg-[#1a1410] p-6 text-[#efe3c6]">
            <img
              src="/assets/corvus/start-screen.jpg"
              alt="Corvus Chess illustration"
              className="absolute inset-0 h-full w-full object-cover opacity-60"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#140f0b] via-[#140f0b]/45 to-transparent"
            />

            <div className="relative z-10">
              <p className="font-serif text-lg font-bold tracking-wide text-[#efe3c6]">
                Corvus Chess
              </p>
              <p className="mt-1 font-sans text-xs leading-relaxed text-[#d8c59e]">
                Sign in to save your handle for online rooms, or continue offline as Guest.
              </p>
            </div>
          </aside>

          <section aria-label="Authentication form" className="p-6 font-sans sm:p-8">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-[#1a1410]">
              {tab === 'signin' ? 'Sign In' : 'Create Account'}
            </h1>

            <div
              role="tablist"
              aria-label="Account mode"
              className="mt-4 grid grid-cols-2 gap-1 rounded-sm border border-[#b99f72] bg-[#e2d1ac] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signin'}
                onClick={() => setTab('signin')}
                className={`rounded-xs py-1.5 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                  tab === 'signin'
                    ? 'bg-[#1a1410] text-[#efe3c6]'
                    : 'text-[#473626] hover:text-[#1a1410]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => setTab('register')}
                className={`rounded-xs py-1.5 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                  tab === 'register'
                    ? 'bg-[#1a1410] text-[#efe3c6]'
                    : 'text-[#473626] hover:text-[#1a1410]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleOnlineSubmit} className="mt-5 space-y-3.5">
              <div>
                <label htmlFor="auth-display-name" className="block text-xs font-semibold text-[#1a1410]">
                  Display Name
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Guest Player"
                  className="mt-1 w-full rounded-sm border border-[#b99f72] bg-[#f7eed8] px-3 py-2 text-sm text-[#1a1410] placeholder:text-[#786141] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                />
              </div>

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#1a1410]">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="player@corvuschess.com"
                  className="mt-1 w-full rounded-sm border border-[#b99f72] bg-[#f7eed8] px-3 py-2 text-sm text-[#1a1410] placeholder:text-[#786141] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-[#1a1410]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] font-semibold text-[#5e462c] underline-offset-2 hover:text-[#1a1410] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-sm border border-[#b99f72] bg-[#f7eed8] px-3 py-2 text-sm text-[#1a1410] placeholder:text-[#786141] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                />
              </div>

              {statusMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-sm border border-[#b99f72] bg-[#e2d1ac] px-3 py-2 text-xs font-medium text-[#1a1410]"
                >
                  {statusMessage}
                </p>
              )}

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="submit"
                  className="w-full rounded-sm bg-[#1a1410] px-4 py-2.5 text-xs font-bold text-[#efe3c6] transition hover:bg-[#2c2016] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
                >
                  {tab === 'register' ? 'Create Account' : 'Sign In'}
                </button>

                <button
                  type="button"
                  onClick={handleGuestContinue}
                  className="w-full rounded-sm border border-[#473626] bg-transparent px-4 py-2 text-xs font-bold text-[#1a1410] transition hover:bg-[#e2d1ac] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                >
                  Continue Offline as Guest
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
