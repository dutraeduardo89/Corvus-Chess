'use client';

import { KeyboardEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import ChessGuideDrawer from '@/components/ChessGuideDrawer';
import LoadingScreen from '@/components/LoadingScreen';
import type { BotLevel } from '@/components/chessModes';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type CorvusPreferences,
  type NetworkMode,
} from '@/lib/preferences';
import { createOnlineRoom, getAuthToken, joinOnlineRoom } from '@/lib/apiClient';

type HubModeId = 'bot' | 'pvp' | 'free' | 'online' | 'guide';
type SideChoice = 'w' | 'b' | 'random';
type ClockChoice = 'default' | '3' | '5' | '10' | '15' | 'custom';

interface HubModeItem {
  id: HubModeId;
  title: string;
  subtitle: string;
  description: string;
  artwork: string;
  ctaLabel: string;
}

const HUB_MODES: ReadonlyArray<HubModeItem> = [
  {
    id: 'bot',
    title: 'Play vs Bot',
    subtitle: 'Offline Engine',
    description:
      'Challenge Corvus across three calibrated depths: casual Easy, balanced Medium, or sharp Tactical.',
    artwork: '/assets/corvus/vs-bot-icon.jpg',
    ctaLabel: 'Launch Bot Match',
  },
  {
    id: 'pvp',
    title: '1v1 Local',
    subtitle: 'Pass & Play',
    description:
      'Share a single vintage board in classic club fashion, alternating White and Black with full chess clock.',
    artwork: '/assets/corvus/1v1-icon.jpg',
    ctaLabel: 'Launch 1v1 Match',
  },
  {
    id: 'free',
    title: 'Free Practice',
    subtitle: 'Strategia Corvi',
    description:
      'Arrange and move any piece freely without turn locks to rehearse openings, tactics, and endgames.',
    artwork: '/assets/corvus/training-icon.jpg',
    ctaLabel: 'Open Free Board',
  },
  {
    id: 'online',
    title: 'Online Multiplayer',
    subtitle: 'Room Lobby',
    description:
      'Stage or join a private room code. Real-time WebSocket sync and RLS isolation unlock in Task 4.',
    artwork: '/assets/corvus/club-room.jpg',
    ctaLabel: 'Enter Room',
  },
  {
    id: 'guide',
    title: 'Pieces & Tactical Guide',
    subtitle: 'Illustrated Ledger',
    description:
      'Inspect piece movements, point values, castling, en passant, and core tactical principles.',
    artwork: '/assets/corvus/illustrated-ledger.jpg',
    ctaLabel: 'Open Guide',
  },
];

const BOT_LEVELS: ReadonlyArray<{ id: BotLevel; label: string }> = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'tactical', label: 'Tactical' },
];

const SIDE_CHOICES: ReadonlyArray<{ id: SideChoice; label: string }> = [
  { id: 'w', label: 'White' },
  { id: 'b', label: 'Black' },
  { id: 'random', label: 'Random' },
];

const CLOCK_CHOICES: ReadonlyArray<{ id: ClockChoice; label: string }> = [
  { id: 'default', label: 'Default' },
  { id: '3', label: '3m' },
  { id: '5', label: '5m' },
  { id: '10', label: '10m' },
  { id: '15', label: '15m' },
  { id: 'custom', label: 'Custom' },
];

export default function HubPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [selectedId, setSelectedId] = useState<HubModeId>('bot');
  const [botLevel, setBotLevel] = useState<BotLevel>('medium');
  const [sideChoice, setSideChoice] = useState<SideChoice>('w');
  const [clockChoice, setClockChoice] = useState<ClockChoice>('default');
  const [customMinutes, setCustomMinutes] = useState<string>('7');
  const [roomCode, setRoomCode] = useState<string>('');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [loadingTarget, setLoadingTarget] = useState<{ url: string; message: string } | null>(null);
  const [prefs, setPrefs] = useState<CorvusPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    setPrefs(loadPreferences());
  }, []);

  useEffect(() => {
    setLoadingTarget(null);
    const onPageShow = () => setLoadingTarget(null);
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [pathname]);

  useEffect(() => {
    if (!loadingTarget) return;

    const navTimer = window.setTimeout(() => {
      router.push(loadingTarget.url);
    }, 280);

    const safetyTimer = window.setTimeout(() => {
      setLoadingTarget(null);
    }, 1000);

    return () => {
      window.clearTimeout(navTimer);
      window.clearTimeout(safetyTimer);
      setLoadingTarget(null);
    };
  }, [loadingTarget, router]);

  const activeMode = HUB_MODES.find((m) => m.id === selectedId) ?? HUB_MODES[0];
  const isOnline = prefs.networkMode === 'online';

  const handleNetworkToggle = (nextMode: NetworkMode) => {
    const updated: CorvusPreferences = { ...prefs, networkMode: nextMode };
    setPrefs(updated);
    savePreferences(updated);
  };

  const resolveClockParam = (): string | null => {
    if (clockChoice === 'default') return null;
    if (clockChoice === 'custom') {
      const parsed = Math.round(Number(customMinutes));
      const clamped = Number.isFinite(parsed) ? Math.min(60, Math.max(1, parsed)) : prefs.defaultClockMinutes;
      return String(clamped);
    }
    return clockChoice;
  };

  const navigateWithLoader = (url: string, message: string) => {
    if (prefs.reducedMotion) {
      router.push(url);
      return;
    }
    setLoadingTarget({ url, message });
  };

  const handleLaunchActive = async () => {
    setRoomError(null);
    const clockParam = resolveClockParam();
    const clockQuery = clockParam ? `&clock=${clockParam}` : '';

    if (activeMode.id === 'bot') {
      const resolvedSide: 'w' | 'b' =
        sideChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : sideChoice;
      navigateWithLoader(
        `/play?mode=bot&level=${botLevel}&side=${resolvedSide}${clockQuery}`,
        `Preparing ${botLevel} bot match (${resolvedSide === 'w' ? 'White' : 'Black'})…`
      );
      return;
    }
    if (activeMode.id === 'pvp') {
      navigateWithLoader(`/play?mode=pvp${clockQuery}`, 'Preparing 1v1 local board…');
      return;
    }
    if (activeMode.id === 'free') {
      navigateWithLoader('/play?mode=free', 'Preparing free practice board…');
      return;
    }
    if (activeMode.id === 'online') {
      if (!getAuthToken()) {
        setRoomError('Sign in first to create or join an authenticated online room.');
        return;
      }

      const trimmedCode = roomCode.trim().toUpperCase();
      const chosenMinutes = clockParam ? Number(clockParam) : prefs.defaultClockMinutes;
      if (!isOnline) handleNetworkToggle('online');

      try {
        const game = trimmedCode
          ? await joinOnlineRoom(trimmedCode)
          : await createOnlineRoom(undefined, sideChoice, chosenMinutes);

        const assignedSide = game.playerSide.toLowerCase() === 'black' ? 'b' : 'w';
        const code = game.roomCode ?? trimmedCode;
        navigateWithLoader(
          `/play?mode=pvp&online=1&gameId=${game.id}&room=${encodeURIComponent(code)}&side=${assignedSide}&clock=${game.clockMinutes}`,
          trimmedCode ? `Joining room ${code}…` : `Opening room ${code}…`
        );
      } catch (err) {
        setRoomError(err instanceof Error ? err.message : 'Could not connect to online room.');
      }
      return;
    }
    setIsGuideOpen(true);
  };

  const handleRailKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = HUB_MODES[(idx + 1) % HUB_MODES.length];
      setSelectedId(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = HUB_MODES[(idx - 1 + HUB_MODES.length) % HUB_MODES.length];
      setSelectedId(prev.id);
    }
  };

  if (loadingTarget) {
    return <LoadingScreen message={loadingTarget.message} initialProgress={30} />;
  }

  return (
    <main className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#140f0b] text-[#1a1410]">
      <img
        key={activeMode.artwork}
        src={activeMode.artwork}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#140f0b]/90 via-transparent to-transparent"
      />

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#473626]/70 bg-[#efe3c6]/96 px-6 py-2.5 sm:px-10">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            aria-label="Back to Start Screen"
            className="rounded-sm border border-[#473626]/60 bg-[#f7eed8] px-3 py-1.5 font-sans text-xs font-semibold text-[#1a1410] transition hover:border-[#1a1410] hover:bg-[#e2d1ac] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
          >
            ← Start
          </Link>

          <Link
            href="/settings"
            className="rounded-sm border border-[#473626]/60 bg-[#1a1410] px-3 py-1.5 font-sans text-xs font-semibold text-[#efe3c6] transition hover:bg-[#2c2016] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
          >
            Settings
          </Link>

          <span className="pl-1 font-sans text-xs font-medium text-[#473626]">
            {prefs.displayName}
          </span>
        </div>

        <nav aria-label="Hub controls" className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Connection mode"
            className="inline-flex items-center rounded-sm border border-[#473626]/60 bg-[#e2d1ac] p-0.5 font-sans text-xs"
          >
            <button
              type="button"
              aria-pressed={!isOnline}
              onClick={() => handleNetworkToggle('offline')}
              className={`rounded-xs px-3 py-1 font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                !isOnline
                  ? 'bg-[#1a1410] text-[#efe3c6]'
                  : 'text-[#473626] hover:text-[#1a1410]'
              }`}
            >
              Offline
            </button>
            <button
              type="button"
              aria-pressed={isOnline}
              onClick={() => handleNetworkToggle('online')}
              className={`rounded-xs px-3 py-1 font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                isOnline
                  ? 'bg-[#c99642] text-[#1a1410]'
                  : 'text-[#473626] hover:text-[#1a1410]'
              }`}
            >
              Online
            </button>
          </div>

          <Link
            href="/auth"
            className="rounded-sm border border-[#473626]/60 bg-[#f7eed8] px-3.5 py-1.5 font-sans text-xs font-semibold text-[#1a1410] transition hover:border-[#1a1410] hover:bg-[#e2d1ac] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
          >
            {prefs.authMode === 'online' ? prefs.handle : 'Sign In'}
          </Link>
        </nav>
      </header>

      <section
        aria-live="polite"
        aria-label="Selected mode details"
        className="relative z-10 mx-auto my-auto w-full max-w-6xl px-6 py-4 sm:px-10"
      >
        <div className="max-w-xl rounded-sm border border-[#473626]/80 bg-[#efe3c6]/96 p-6 shadow-xl">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#5e462c]">
            {activeMode.subtitle}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-[#1a1410] sm:text-4xl">
            {activeMode.title}
          </h1>
          <p className="mt-2.5 font-sans text-sm leading-relaxed text-[#3b2d1f]">
            {activeMode.description}
          </p>

          {activeMode.id === 'bot' && (
            <div className="mt-4 space-y-3 font-sans text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-16 text-[11px] font-bold uppercase tracking-wider text-[#5e462c]">
                  Level
                </span>
                <div
                  role="group"
                  aria-label="Bot difficulty"
                  className="inline-flex items-center gap-1 rounded-sm border border-[#473626]/70 bg-[#e2d1ac] p-0.5"
                >
                  {BOT_LEVELS.map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      aria-pressed={botLevel === lvl.id}
                      onClick={() => setBotLevel(lvl.id)}
                      className={`rounded-xs px-2.5 py-1 font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                        botLevel === lvl.id
                          ? 'bg-[#1a1410] text-[#efe3c6]'
                          : 'text-[#473626] hover:text-[#1a1410]'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="w-16 text-[11px] font-bold uppercase tracking-wider text-[#5e462c]">
                  Side
                </span>
                <div
                  role="group"
                  aria-label="Choose your side"
                  className="inline-flex items-center gap-1 rounded-sm border border-[#473626]/70 bg-[#e2d1ac] p-0.5"
                >
                  {SIDE_CHOICES.map((side) => (
                    <button
                      key={side.id}
                      type="button"
                      aria-pressed={sideChoice === side.id}
                      onClick={() => setSideChoice(side.id)}
                      className={`rounded-xs px-2.5 py-1 font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                        sideChoice === side.id
                          ? 'bg-[#1a1410] text-[#efe3c6]'
                          : 'text-[#473626] hover:text-[#1a1410]'
                      }`}
                    >
                      {side.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeMode.id === 'online' && (
            <div className="mt-4 space-y-2">
              <div className="flex w-full max-w-sm items-center gap-2">
                <label htmlFor="hub-room-code" className="sr-only">
                  Room code
                </label>
                <input
                  id="hub-room-code"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder="Room code (e.g. CRV-4092)"
                  className="min-w-0 flex-1 rounded-sm border border-[#473626]/80 bg-[#f7eed8] px-3 py-2 font-sans text-xs font-medium text-[#1a1410] placeholder:text-[#786141] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
                />
              </div>
              {roomError && (
                <p role="alert" className="font-sans text-xs font-semibold text-[#7c2d12]">
                  {roomError}
                </p>
              )}
            </div>
          )}

          {(activeMode.id === 'bot' || activeMode.id === 'pvp' || activeMode.id === 'online') && (
            <div className="mt-3 flex flex-wrap items-center gap-2 font-sans text-xs">
              <span className="w-16 text-[11px] font-bold uppercase tracking-wider text-[#5e462c]">
                Clock
              </span>
              <div
                role="group"
                aria-label="Clock duration"
                className="inline-flex flex-wrap items-center gap-1 rounded-sm border border-[#473626]/70 bg-[#e2d1ac] p-0.5"
              >
                {CLOCK_CHOICES.map((clk) => (
                  <button
                    key={clk.id}
                    type="button"
                    aria-pressed={clockChoice === clk.id}
                    onClick={() => setClockChoice(clk.id)}
                    className={`rounded-xs px-2 py-1 font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                      clockChoice === clk.id
                        ? 'bg-[#1a1410] text-[#efe3c6]'
                        : 'text-[#473626] hover:text-[#1a1410]'
                    }`}
                  >
                    {clk.label}
                  </button>
                ))}
              </div>
              {clockChoice === 'custom' && (
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#473626]">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    aria-label="Custom clock minutes"
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    className="w-14 rounded-sm border border-[#473626]/80 bg-[#f7eed8] px-2 py-1 font-mono text-xs font-bold text-[#1a1410] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                  />
                  min
                </label>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleLaunchActive}
              className="rounded-sm border border-[#1a1410] bg-[#c99642] px-6 py-2.5 font-serif text-sm font-bold text-[#1a1410] shadow-sm transition hover:bg-[#e2b45d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
            >
              {activeMode.id === 'online' && !roomCode.trim() ? 'Create Room' : activeMode.ctaLabel}
            </button>
          </div>
        </div>
      </section>

      <section
        aria-label="Mode selector rail"
        className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-7 sm:px-10"
      >
        <div
          role="tablist"
          aria-label="Game modes"
          className="grid grid-cols-2 gap-3 sm:grid-cols-5"
        >
          {HUB_MODES.map((item, idx) => {
            const isSelected = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(item.id)}
                onFocus={() => setSelectedId(item.id)}
                onKeyDown={(e) => handleRailKeyDown(e, idx)}
                className={`group relative flex aspect-video flex-col justify-end overflow-hidden rounded-sm border text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d] ${
                  isSelected
                    ? 'border-[#e2b45d] ring-1 ring-[#e2b45d] scale-[1.02]'
                    : 'border-[#473626]/80 opacity-85 hover:opacity-100'
                }`}
              >
                <img
                  src={item.artwork}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="relative z-10 border-t border-[#473626]/80 bg-[#efe3c6]/96 px-2.5 py-1.5">
                  <span className="block font-sans text-[10px] font-bold uppercase tracking-wider text-[#5e462c]">
                    {item.subtitle}
                  </span>
                  <span className="block font-serif text-xs font-bold text-[#1a1410]">
                    {item.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <ChessGuideDrawer open={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </main>
  );
}
