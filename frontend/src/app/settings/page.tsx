'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { BotLevel } from '@/components/chessModes';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type ClockMinutes,
  type CorvusPreferences,
} from '@/lib/preferences';
import { fetchCurrentUser, syncPreferencesToApi } from '@/lib/apiClient';

type SettingsSection = 'account' | 'general' | 'accessibility' | 'advanced';

const SECTIONS: ReadonlyArray<{ id: SettingsSection; label: string; subtitle: string }> = [
  { id: 'account', label: 'Account & Profile', subtitle: 'Player identity & handle' },
  { id: 'general', label: 'General & Match', subtitle: 'Clock, bot, audio & hand' },
  { id: 'accessibility', label: 'Accessibility', subtitle: 'Contrast, motion & ARIA' },
  { id: 'advanced', label: 'Advanced', subtitle: 'Network mode & reset' },
];

const CLOCK_OPTIONS: ReadonlyArray<ClockMinutes> = [3, 5, 10];
const BOT_LEVEL_OPTIONS: ReadonlyArray<{ id: BotLevel; label: string }> = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'tactical', label: 'Tactical' },
];

interface ParchmentToggleProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ParchmentToggle({ id, label, description, checked, onChange }: ParchmentToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div>
        <label htmlFor={id} className="text-sm font-bold text-[#211A14]">
          {label}
        </label>
        <p className="text-xs text-[#5C4A32]">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14] ${
          checked
            ? 'border-[#211A14] bg-[#211A14]'
            : 'border-[#BBA77F] bg-[#EADDBE]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-4 w-4 transform rounded-full transition ${
            checked ? 'translate-x-6 bg-[#A48753]' : 'translate-x-1 bg-[#5C4A32]'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<CorvusPreferences>(DEFAULT_PREFERENCES);
  const [activeSection, setActiveSection] = useState<SettingsSection>('account');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    const local = loadPreferences();
    setPrefs(local);
    void fetchCurrentUser().then((profile) => {
      if (!profile) return;
      const hydrated: CorvusPreferences = {
        ...local,
        displayName: profile.displayName,
        handle: profile.clubHandle,
        authMode: 'online',
        defaultBotLevel: profile.preferences.defaultBotLevel,
        defaultClockMinutes: profile.preferences.defaultClockMinutes,
        showCoordinates: profile.preferences.showCoordinates,
        highContrast: profile.preferences.highContrast,
        reducedMotion: profile.preferences.reducedMotion,
        ariaAnnouncements: profile.preferences.screenReaderCues,
        showHandAnimation: profile.preferences.handIndicator,
        soundEffects: profile.preferences.soundEffects,
      };
      setPrefs(hydrated);
      savePreferences(hydrated);
    });
  }, []);

  const updateAndPersist = (partial: Partial<CorvusPreferences>, message = 'Preferences saved.') => {
    const next: CorvusPreferences = { ...prefs, ...partial };
    setPrefs(next);
    savePreferences(next);
    setSavedBanner(message);
    void syncPreferencesToApi(next).catch(() => {
      // Keep local persistence when offline
    });
  };

  const handleResetDefaults = () => {
    setPrefs(DEFAULT_PREFERENCES);
    savePreferences(DEFAULT_PREFERENCES);
    setSavedBanner('Restored default preferences.');
  };

  return (
    <main className="min-h-screen bg-[#17130F] px-4 py-8 text-[#211A14] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/hub"
              className="inline-flex items-center rounded-sm border border-[#BBA77F]/60 bg-[#281E15] px-3.5 py-1.5 font-sans text-xs font-semibold text-[#EADDBE] transition hover:border-[#A48753] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A48753]"
            >
              ← Back to Hub
            </Link>
            <Link
              href="/"
              className="font-sans text-xs font-medium text-[#EADDBE]/80 underline-offset-4 transition hover:text-[#EADDBE] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A48753]"
            >
              Start Screen
            </Link>
          </div>

          {savedBanner && (
            <span
              role="status"
              aria-live="polite"
              className="rounded-sm border border-[#A48753] bg-[#281E15] px-3 py-1 font-sans text-xs font-semibold text-[#EADDBE]"
            >
              {savedBanner}
            </span>
          )}
        </div>

        <div className="overflow-hidden rounded-sm border border-[#BBA77F]/60 bg-[#EADDBE] font-sans shadow-xl">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BBA77F] bg-[#E3D3AE] px-6 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#BBA77F] bg-[#F4EBD6] p-1">
                <img
                  src="/assets/corvus/corvus-logo.png"
                  alt="Corvus Chess emblem"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h1 className="font-serif text-xl font-bold tracking-tight text-[#211A14]">
                  Corvus Chess Settings
                </h1>
                <p className="text-xs text-[#5C4A32]">
                  Manage your player identity, match defaults, and accessibility
                </p>
              </div>
            </div>
            <span className="rounded-sm border border-[#BBA77F] bg-[#F4EBD6] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#211A14]">
              {prefs.authMode === 'online' ? 'Online Profile' : 'Guest Profile'}
            </span>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-[220px_1fr]">
            <nav
              aria-label="Settings sections"
              className="flex flex-row gap-1 overflow-x-auto border-b border-[#BBA77F] bg-[#E3D3AE]/70 p-3 md:flex-col md:border-b-0 md:border-r"
            >
              {SECTIONS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActiveSection(sec.id)}
                    className={`shrink-0 rounded-sm border-l-2 px-3 py-2.5 text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14] ${
                      isActive
                        ? 'border-l-[#A48753] bg-[#281E15] text-[#F4EBD6]'
                        : 'border-l-transparent text-[#3B2D1F] hover:bg-[#D8C59E]/60'
                    }`}
                  >
                    <span className="block text-xs font-bold">{sec.label}</span>
                    <span
                      className={`block text-[11px] ${
                        isActive ? 'text-[#EADDBE]/80' : 'text-[#5C4A32]'
                      }`}
                    >
                      {sec.subtitle}
                    </span>
                  </button>
                );
              })}
            </nav>

            <section className="bg-[#F4EBD6] p-6">
              {activeSection === 'account' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5C4A32]">
                    Player Identity
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="settings-display-name" className="block text-xs font-bold text-[#211A14]">
                        Display Name
                      </label>
                      <input
                        id="settings-display-name"
                        type="text"
                        value={prefs.displayName}
                        onChange={(e) => updateAndPersist({ displayName: e.target.value })}
                        className="mt-1.5 w-full rounded-sm border border-[#BBA77F] bg-[#FFFDF7] px-3 py-2 text-sm text-[#211A14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-handle" className="block text-xs font-bold text-[#211A14]">
                        Club Handle
                      </label>
                      <input
                        id="settings-handle"
                        type="text"
                        value={prefs.handle}
                        onChange={(e) => updateAndPersist({ handle: e.target.value })}
                        className="mt-1.5 w-full rounded-sm border border-[#BBA77F] bg-[#FFFDF7] px-3 py-2 text-sm text-[#211A14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                      />
                    </div>
                  </div>
                  <div className="pt-2">
                    <Link
                      href="/auth"
                      className="inline-flex rounded-sm bg-[#281E15] px-4 py-2 text-xs font-bold text-[#F4EBD6] transition hover:bg-[#211A14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A48753]"
                    >
                      Switch Account / Sign In
                    </Link>
                  </div>
                </div>
              )}

              {activeSection === 'general' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5C4A32]">
                    General &amp; Match
                  </h2>
                  <div className="divide-y divide-[#BBA77F]/70">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-3.5">
                      <div>
                        <p className="text-sm font-bold text-[#211A14]">Default Clock Duration</p>
                        <p className="text-xs text-[#5C4A32]">Initial time per side for Bot and 1v1 matches.</p>
                      </div>
                      <div
                        role="group"
                        aria-label="Default clock duration"
                        className="inline-flex gap-1 rounded-sm border border-[#BBA77F] bg-[#EADDBE] p-1"
                      >
                        {CLOCK_OPTIONS.map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            aria-pressed={prefs.defaultClockMinutes === mins}
                            onClick={() => updateAndPersist({ defaultClockMinutes: mins })}
                            className={`rounded-xs px-2.5 py-1 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14] ${
                              prefs.defaultClockMinutes === mins
                                ? 'bg-[#281E15] text-[#F4EBD6]'
                                : 'text-[#5C4A32] hover:text-[#211A14]'
                            }`}
                          >
                            {mins} min
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-sm font-bold text-[#211A14]">Default Bot Difficulty</p>
                        <p className="text-xs text-[#5C4A32]">Preferred bot depth when entering a match.</p>
                      </div>
                      <div
                        role="group"
                        aria-label="Default bot difficulty"
                        className="inline-flex gap-1 rounded-sm border border-[#BBA77F] bg-[#EADDBE] p-1"
                      >
                        {BOT_LEVEL_OPTIONS.map((lvl) => (
                          <button
                            key={lvl.id}
                            type="button"
                            aria-pressed={prefs.defaultBotLevel === lvl.id}
                            onClick={() => updateAndPersist({ defaultBotLevel: lvl.id })}
                            className={`rounded-xs px-2.5 py-1 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14] ${
                              prefs.defaultBotLevel === lvl.id
                                ? 'bg-[#281E15] text-[#F4EBD6]'
                                : 'text-[#5C4A32] hover:text-[#211A14]'
                            }`}
                          >
                            {lvl.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <ParchmentToggle
                      id="toggle-sound-effects"
                      label="Board & UI Sound Cues"
                      description="Enable subtle audio cues for piece moves, checks, and clock ticks."
                      checked={prefs.soundEffects}
                      onChange={(soundEffects) => updateAndPersist({ soundEffects })}
                    />

                    <ParchmentToggle
                      id="toggle-hand-anim"
                      label="Hand Move Indicator"
                      description="Animate the gloved hand gliding from origin to destination square."
                      checked={prefs.showHandAnimation}
                      onChange={(showHandAnimation) => updateAndPersist({ showHandAnimation })}
                    />
                  </div>
                </div>
              )}

              {activeSection === 'accessibility' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5C4A32]">
                    Accessibility
                  </h2>
                  <div className="divide-y divide-[#BBA77F]/70">
                    <ParchmentToggle
                      id="toggle-high-contrast"
                      label="High Contrast HUD"
                      description="Strengthen border and panel contrast during active matches."
                      checked={prefs.highContrast}
                      onChange={(highContrast) => updateAndPersist({ highContrast })}
                    />
                    <ParchmentToggle
                      id="toggle-reduced-motion"
                      label="Reduced Motion"
                      description="Skip loading transitions and disable animated hand trajectories."
                      checked={prefs.reducedMotion}
                      onChange={(reducedMotion) => updateAndPersist({ reducedMotion })}
                    />
                    <ParchmentToggle
                      id="toggle-aria-announcements"
                      label="Screen-Reader Move Announcements"
                      description="Announce active turn, checks, and game outcomes via ARIA live regions."
                      checked={prefs.ariaAnnouncements}
                      onChange={(ariaAnnouncements) => updateAndPersist({ ariaAnnouncements })}
                    />
                    <ParchmentToggle
                      id="toggle-board-coords"
                      label="Show Board Coordinates"
                      description="Display rank (1–8) and file (a–h) labels along board edges."
                      checked={prefs.showCoordinates}
                      onChange={(showCoordinates) => updateAndPersist({ showCoordinates })}
                    />
                  </div>
                </div>
              )}

              {activeSection === 'advanced' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5C4A32]">
                    Advanced
                  </h2>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BBA77F]/70 pb-4">
                    <div>
                      <p className="text-sm font-bold text-[#211A14]">Default Connection Mode</p>
                      <p className="text-xs text-[#5C4A32]">Choose Offline-first play or Online lobby staging.</p>
                    </div>
                    <div
                      role="group"
                      aria-label="Default connection mode"
                      className="inline-flex gap-1 rounded-sm border border-[#BBA77F] bg-[#EADDBE] p-1"
                    >
                      {(['offline', 'online'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={prefs.networkMode === mode}
                          onClick={() => updateAndPersist({ networkMode: mode })}
                          className={`rounded-xs px-3 py-1 text-xs font-bold capitalize transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14] ${
                            prefs.networkMode === mode
                              ? 'bg-[#281E15] text-[#F4EBD6]'
                              : 'text-[#5C4A32] hover:text-[#211A14]'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleResetDefaults}
                      className="rounded-sm border border-[#BBA77F] bg-[#EADDBE] px-4 py-2 text-xs font-bold text-[#211A14] transition hover:border-[#211A14] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#211A14]"
                    >
                      Reset All Preferences to Defaults
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
