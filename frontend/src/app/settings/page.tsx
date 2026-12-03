'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type ClockMinutes,
  type CorvusPreferences,
} from '@/lib/preferences';

type SettingsSection = 'account' | 'general' | 'accessibility' | 'advanced';

const SECTIONS: ReadonlyArray<{ id: SettingsSection; label: string; subtitle: string }> = [
  { id: 'account', label: 'Account & Profile', subtitle: 'Identity & club handle' },
  { id: 'general', label: 'General & Match', subtitle: 'Clock, audio & hand cue' },
  { id: 'accessibility', label: 'Accessibility', subtitle: 'Contrast, motion & ARIA' },
  { id: 'advanced', label: 'Advanced', subtitle: 'Network mode & reset' },
];

const CLOCK_OPTIONS: ReadonlyArray<ClockMinutes> = [3, 5, 10];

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
        <label htmlFor={id} className="text-sm font-bold text-[#1a1410]">
          {label}
        </label>
        <p className="text-xs text-[#473626]">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
          checked
            ? 'border-[#1a1410] bg-[#1a1410]'
            : 'border-[#8a704a] bg-[#e2d1ac]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-4 w-4 transform rounded-full transition ${
            checked ? 'translate-x-5 bg-[#e2b45d]' : 'translate-x-0.5 bg-[#473626]'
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
    setPrefs(loadPreferences());
  }, []);

  const updateAndPersist = (partial: Partial<CorvusPreferences>, message = 'Preferences saved.') => {
    const next: CorvusPreferences = { ...prefs, ...partial };
    setPrefs(next);
    savePreferences(next);
    setSavedBanner(message);
  };

  const handleResetDefaults = () => {
    setPrefs(DEFAULT_PREFERENCES);
    savePreferences(DEFAULT_PREFERENCES);
    setSavedBanner('Restored default preferences.');
  };

  return (
    <main className="min-h-screen bg-[#140f0b] px-4 py-8 text-[#1a1410] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/hub"
              className="inline-flex items-center rounded-sm border-2 border-[#1a1410] bg-[#efe3c6] px-3.5 py-1.5 font-sans text-xs font-bold text-[#1a1410] transition hover:bg-[#e2d1ac] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
            >
              ← Back to Hub
            </Link>
            <Link
              href="/"
              className="font-sans text-xs font-semibold text-[#efe3c6] underline-offset-4 transition hover:text-[#e2b45d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
            >
              Start Screen
            </Link>
          </div>

          {savedBanner && (
            <span
              role="status"
              aria-live="polite"
              className="rounded-sm border-2 border-[#1a1410] bg-[#c99642] px-3 py-1 font-sans text-xs font-bold text-[#1a1410]"
            >
              {savedBanner}
            </span>
          )}
        </div>

        <div className="overflow-hidden rounded-sm border-2 border-[#1a1410] bg-[#efe3c6] font-sans shadow-[6px_6px_0_#473626]">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8a704a] bg-[#e5d5b3] px-6 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#473626] bg-[#f7eed8] p-1">
                <img
                  src="/assets/corvus/corvus-logo.png"
                  alt="Corvus Chess emblem"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h1 className="font-serif text-xl font-bold tracking-tight text-[#1a1410]">
                  Corvus Chess Settings
                </h1>
                <p className="text-xs text-[#473626]">
                  Stored locally in your browser · Synced with server profile in Task 3
                </p>
              </div>
            </div>
            <span className="rounded-md border border-[#8a704a] bg-[#f7eed8] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1a1410]">
              {prefs.authMode === 'online' ? 'Online Staged' : 'Offline Guest'}
            </span>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-[220px_1fr]">
            <nav
              aria-label="Settings sections"
              className="flex flex-row gap-1 overflow-x-auto border-b border-[#c9b388] bg-[#e5d5b3]/70 p-3 md:flex-col md:border-b-0 md:border-r"
            >
              {SECTIONS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActiveSection(sec.id)}
                    className={`shrink-0 rounded-lg px-3 py-2.5 text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                      isActive
                        ? 'bg-[#1a1410] text-[#efe3c6] shadow-sm'
                        : 'text-[#3b2d1f] hover:bg-[#d8c59e]/60'
                    }`}
                  >
                    <span className="block text-xs font-bold">{sec.label}</span>
                    <span
                      className={`block text-[11px] ${
                        isActive ? 'text-[#d8c59e]' : 'text-[#5e462c]'
                      }`}
                    >
                      {sec.subtitle}
                    </span>
                  </button>
                );
              })}
            </nav>

            <section className="bg-[#f6eedb] p-6">
              {activeSection === 'account' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5e462c]">
                    Account &amp; Profile
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="settings-display-name" className="block text-xs font-bold text-[#1a1410]">
                        Display Name
                      </label>
                      <input
                        id="settings-display-name"
                        type="text"
                        value={prefs.displayName}
                        onChange={(e) => updateAndPersist({ displayName: e.target.value })}
                        className="mt-1.5 w-full rounded-lg border border-[#8a704a] bg-[#fffaf0] px-3 py-2 text-sm text-[#1a1410] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-handle" className="block text-xs font-bold text-[#1a1410]">
                        Club Handle
                      </label>
                      <input
                        id="settings-handle"
                        type="text"
                        value={prefs.handle}
                        onChange={(e) => updateAndPersist({ handle: e.target.value })}
                        className="mt-1.5 w-full rounded-lg border border-[#8a704a] bg-[#fffaf0] px-3 py-2 text-sm text-[#1a1410] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                      />
                    </div>
                  </div>
                  <div className="pt-2">
                    <Link
                      href="/auth"
                      className="inline-flex rounded-lg bg-[#1a1410] px-4 py-2 text-xs font-bold text-[#efe3c6] transition hover:bg-[#2c2016] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
                    >
                      Switch Account / Sign In
                    </Link>
                  </div>
                </div>
              )}

              {activeSection === 'general' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5e462c]">
                    General, Audio &amp; Clock
                  </h2>
                  <div className="divide-y divide-[#c9b388]">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-3.5">
                      <div>
                        <p className="text-sm font-bold text-[#1a1410]">Default Clock Duration</p>
                        <p className="text-xs text-[#473626]">Initial time per side for Bot and 1v1 matches.</p>
                      </div>
                      <div
                        role="group"
                        aria-label="Default clock duration"
                        className="inline-flex gap-1 rounded-lg border border-[#8a704a] bg-[#e5d5b3] p-1"
                      >
                        {CLOCK_OPTIONS.map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            aria-pressed={prefs.defaultClockMinutes === mins}
                            onClick={() => updateAndPersist({ defaultClockMinutes: mins })}
                            className={`rounded-md px-2.5 py-1 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                              prefs.defaultClockMinutes === mins
                                ? 'bg-[#1a1410] text-[#efe3c6]'
                                : 'text-[#473626] hover:text-[#1a1410]'
                            }`}
                          >
                            {mins} min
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
                      label="3D Hand Move Indicator"
                      description="Show a non-blocking pointer path when pieces move on the board."
                      checked={prefs.showHandAnimation}
                      onChange={(showHandAnimation) => updateAndPersist({ showHandAnimation })}
                    />
                  </div>
                </div>
              )}

              {activeSection === 'accessibility' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5e462c]">
                    Accessibility
                  </h2>
                  <div className="divide-y divide-[#c9b388]">
                    <ParchmentToggle
                      id="toggle-high-contrast"
                      label="High Contrast HUD"
                      description="Strengthen border and panel contrast over the 3D viewport."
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
                  </div>
                </div>
              )}

              {activeSection === 'advanced' && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#5e462c]">
                    Advanced
                  </h2>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c9b388] pb-4">
                    <div>
                      <p className="text-sm font-bold text-[#1a1410]">Default Connection Mode</p>
                      <p className="text-xs text-[#473626]">Choose Offline-first play or Online lobby staging.</p>
                    </div>
                    <div
                      role="group"
                      aria-label="Default connection mode"
                      className="inline-flex gap-1 rounded-lg border border-[#8a704a] bg-[#e5d5b3] p-1"
                    >
                      {(['offline', 'online'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={prefs.networkMode === mode}
                          onClick={() => updateAndPersist({ networkMode: mode })}
                          className={`rounded-md px-3 py-1 text-xs font-bold capitalize transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410] ${
                            prefs.networkMode === mode
                              ? 'bg-[#1a1410] text-[#efe3c6]'
                              : 'text-[#473626] hover:text-[#1a1410]'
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
                      className="rounded-lg border-2 border-[#1a1410] px-4 py-2 text-xs font-bold text-[#1a1410] transition hover:bg-[#e2d1ac] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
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
