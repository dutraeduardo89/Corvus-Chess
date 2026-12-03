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
import { loginUser, registerUser, setAuthToken } from '@/lib/apiClient';

type AuthTab = 'signin' | 'register';

export default function AuthPage() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<CorvusPreferences>(DEFAULT_PREFERENCES);
  const [tab, setTab] = useState<AuthTab>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadPreferences();
    setPrefs(loaded);
    setDisplayName(loaded.displayName);
  }, []);

  const handleGuestContinue = () => {
    setAuthToken(null);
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
    setStatusMessage('Password recovery link sent if an account matches that email.');
  };

  const handleOnlineSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setStatusMessage('Enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setStatusMessage('Enter a password of at least 4 characters.');
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    const cleanName = displayName.trim() || email.split('@')[0];

    try {
      const res =
        tab === 'register'
          ? await registerUser(email.trim(), password, cleanName, prefs)
          : await loginUser(email.trim(), password);

      const next: CorvusPreferences = {
        ...prefs,
        displayName: res.user.displayName,
        handle: res.user.clubHandle,
        authMode: 'online',
        networkMode: 'online',
        defaultBotLevel: res.user.preferences.defaultBotLevel,
        defaultClockMinutes: res.user.preferences.defaultClockMinutes,
        showCoordinates: res.user.preferences.showCoordinates,
        highContrast: res.user.preferences.highContrast,
        reducedMotion: res.user.preferences.reducedMotion,
        ariaAnnouncements: res.user.preferences.screenReaderCues,
        showHandAnimation: res.user.preferences.handIndicator,
        soundEffects: res.user.preferences.soundEffects,
      };
      savePreferences(next);
      setPrefs(next);
      setStatusMessage(
        tab === 'register'
          ? 'Account registered. Redirecting to Hub…'
          : 'Signed in. Redirecting to Hub…'
      );
      router.push('/hub');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Corvus server.';
      setStatusMessage(`${msg} You can still Play as Guest offline.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#17130F] px-4 py-8 text-[#211A14] sm:px-6">
      <div className="w-full max-w-4xl">
        <header className="mb-4 flex items-center justify-between gap-2">
          <span className="font-sans text-[11px] font-bold uppercase tracking-[0.22em] text-[#A48753]">
            PLAYER ACCESS
          </span>
          <Link
            href="/hub"
            className="font-sans text-xs font-medium text-[#EADDBE]/85 underline-offset-4 transition hover:text-[#EADDBE] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A48753]"
          >
            ← Back to Hub
          </Link>
        </header>

        <div className="grid grid-cols-1 overflow-hidden rounded-sm border border-[#BBA77F]/50 bg-[#EADDBE] shadow-xl md:grid-cols-[1.05fr_1fr]">
          <aside className="relative flex min-h-[240px] flex-col justify-end overflow-hidden bg-[#211A14] p-6 text-[#EADDBE]">
            <img
              src="/assets/corvus/start-screen.jpg"
              alt="Corvus Chess illustration"
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#17130F]/85 via-[#17130F]/20 to-transparent"
            />

            <div className="relative z-10">
              <p className="font-serif text-lg font-bold tracking-wide text-[#F4EBD6]">
                Corvus Chess
              </p>
              <p className="mt-1 font-sans text-xs leading-relaxed text-[#EADDBE]/90">
                Sign in to save your player handle for online rooms, or play offline as Guest.
              </p>
            </div>
          </aside>

          <section aria-label="Authentication form" className="p-6 font-sans sm:p-8">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-[#211A14]">
              {tab === 'signin' ? 'Welcome Back, Player' : 'Join Corvus Chess'}
            </h1>

            <div
              role="tablist"
              aria-label="Account mode"
              className="mt-4 grid grid-cols-2 border-b border-[#BBA77F]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signin'}
                onClick={() => setTab('signin')}
                className={`border-b-2 py-2 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14] ${
                  tab === 'signin'
                    ? 'border-[#211A14] text-[#211A14]'
                    : 'border-transparent text-[#6E5B40] hover:text-[#211A14]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => setTab('register')}
                className={`border-b-2 py-2 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14] ${
                  tab === 'register'
                    ? 'border-[#211A14] text-[#211A14]'
                    : 'border-transparent text-[#6E5B40] hover:text-[#211A14]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleOnlineSubmit} className="mt-5 space-y-3.5">
              {tab === 'register' && (
                <div>
                  <label htmlFor="auth-display-name" className="block text-xs font-semibold text-[#211A14]">
                    Display Name
                  </label>
                  <input
                    id="auth-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Guest Player"
                    className="mt-1 w-full rounded-sm border border-[#BBA77F] bg-[#F4EBD6] px-3 py-2 text-sm text-[#211A14] placeholder:text-[#7D6A4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#211A14]">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="player@corvuschess.com"
                  className="mt-1 w-full rounded-sm border border-[#BBA77F] bg-[#F4EBD6] px-3 py-2 text-sm text-[#211A14] placeholder:text-[#7D6A4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-[#211A14]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] font-semibold text-[#6E5B40] underline-offset-2 hover:text-[#211A14] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                  >
                    Forgot your password?
                  </button>
                </div>
                <div className="relative mt-1">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-sm border border-[#BBA77F] bg-[#F4EBD6] px-3 py-2 pr-14 text-sm text-[#211A14] placeholder:text-[#7D6A4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xs px-2 py-0.5 text-[11px] font-semibold text-[#5C4A32] transition hover:text-[#211A14] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {statusMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-sm border border-[#A48753] bg-[#F4EBD6] px-3 py-2 text-xs font-medium text-[#211A14]"
                >
                  {statusMessage}
                </p>
              )}

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-sm bg-[#281E15] px-4 py-2.5 text-xs font-bold text-[#F4EBD6] transition hover:bg-[#211A14] disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A48753]"
                >
                  {isSubmitting
                    ? 'Entering…'
                    : tab === 'register'
                      ? 'Join the Club'
                      : 'Enter the Club'}
                </button>

                <button
                  type="button"
                  onClick={handleGuestContinue}
                  className="w-full rounded-sm border border-[#BBA77F] bg-transparent px-4 py-2 text-xs font-bold text-[#211A14] transition hover:bg-[#F4EBD6] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                >
                  Play as Guest
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
