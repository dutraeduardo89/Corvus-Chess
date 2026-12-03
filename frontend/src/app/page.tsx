'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import LoadingScreen from '@/components/LoadingScreen';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  type CorvusPreferences,
} from '@/lib/preferences';

export default function StartScreenPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [prefs, setPrefs] = useState<CorvusPreferences>(DEFAULT_PREFERENCES);
  const [enteringHub, setEnteringHub] = useState<boolean>(false);

  useEffect(() => {
    setPrefs(loadPreferences());
  }, []);

  useEffect(() => {
    setEnteringHub(false);
    const onPageShow = () => setEnteringHub(false);
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [pathname]);

  useEffect(() => {
    if (!enteringHub) return;

    const navTimer = window.setTimeout(() => {
      router.push('/hub');
    }, 280);

    const safetyTimer = window.setTimeout(() => {
      setEnteringHub(false);
    }, 1000);

    return () => {
      window.clearTimeout(navTimer);
      window.clearTimeout(safetyTimer);
      setEnteringHub(false);
    };
  }, [enteringHub, router]);

  const handleEnterHub = () => {
    if (prefs.reducedMotion) {
      router.push('/hub');
      return;
    }
    setEnteringHub(true);
  };

  if (enteringHub) {
    return <LoadingScreen message="Entering Corvus Chess…" initialProgress={35} />;
  }

  return (
    <main className="relative flex min-h-screen w-full flex-col justify-end overflow-hidden bg-[#140f0b] text-[#efe3c6]">
      <img
        src="/assets/corvus/start-screen.jpg"
        alt="Corvus Chess — A Game of Wits and Feathers"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#140f0b]/92 via-[#140f0b]/55 to-transparent"
      />

      <section
        aria-label="Start actions"
        className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center px-6 pb-9 text-center sm:pb-12"
      >
        <h1 className="sr-only">Corvus Chess — A Game of Wits and Feathers</h1>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleEnterHub}
            className="rounded-sm border border-[#1a1410] bg-[#c99642] px-8 py-2.5 font-serif text-sm font-bold tracking-wide text-[#1a1410] shadow-md transition hover:bg-[#e2b45d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d] focus-visible:ring-offset-2 focus-visible:ring-offset-[#140f0b]"
          >
            Enter Hub
          </button>

          <Link
            href="/auth"
            className="rounded-sm border border-[#473626] bg-[#efe3c6]/95 px-5 py-2.5 font-sans text-sm font-semibold text-[#1a1410] transition hover:bg-[#f7eed8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
          >
            {prefs.authMode === 'online' ? prefs.handle : 'Sign In'}
          </Link>

          <Link
            href="/settings"
            className="rounded-sm border border-[#5e462c] bg-[#1a1410]/90 px-5 py-2.5 font-sans text-sm font-semibold text-[#efe3c6] transition hover:border-[#c99642] hover:bg-[#2c2016] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
          >
            Settings
          </Link>
        </div>
      </section>
    </main>
  );
}
