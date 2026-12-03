import type { BotLevel } from '@/components/chessModes';

export type AuthMode = 'guest' | 'online';
export type NetworkMode = 'offline' | 'online';
export type ClockMinutes = 3 | 5 | 10;

export interface CorvusPreferences {
  displayName: string;
  handle: string;
  authMode: AuthMode;
  networkMode: NetworkMode;
  highContrast: boolean;
  reducedMotion: boolean;
  ariaAnnouncements: boolean;
  showHandAnimation: boolean;
  showCoordinates: boolean;
  soundEffects: boolean;
  defaultClockMinutes: ClockMinutes;
  defaultBotLevel: BotLevel;
}

const STORAGE_KEY = 'corvus-chess-preferences-v1';

export const DEFAULT_PREFERENCES: CorvusPreferences = {
  displayName: 'Guest Player',
  handle: '@corvus-guest',
  authMode: 'guest',
  networkMode: 'offline',
  highContrast: false,
  reducedMotion: false,
  ariaAnnouncements: true,
  showHandAnimation: true,
  showCoordinates: true,
  soundEffects: true,
  defaultClockMinutes: 5,
  defaultBotLevel: 'medium',
};

export function loadPreferences(): CorvusPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<CorvusPreferences>;
    const clock =
      parsed.defaultClockMinutes === 3 ||
      parsed.defaultClockMinutes === 5 ||
      parsed.defaultClockMinutes === 10
        ? parsed.defaultClockMinutes
        : DEFAULT_PREFERENCES.defaultClockMinutes;
    const botLevel =
      parsed.defaultBotLevel === 'easy' ||
      parsed.defaultBotLevel === 'medium' ||
      parsed.defaultBotLevel === 'tactical'
        ? parsed.defaultBotLevel
        : DEFAULT_PREFERENCES.defaultBotLevel;

    return {
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : DEFAULT_PREFERENCES.displayName,
      handle:
        typeof parsed.handle === 'string' && parsed.handle.trim()
          ? parsed.handle.trim()
          : DEFAULT_PREFERENCES.handle,
      authMode: parsed.authMode === 'online' ? 'online' : 'guest',
      networkMode: parsed.networkMode === 'online' ? 'online' : 'offline',
      highContrast: Boolean(parsed.highContrast),
      reducedMotion: Boolean(parsed.reducedMotion),
      ariaAnnouncements:
        typeof parsed.ariaAnnouncements === 'boolean'
          ? parsed.ariaAnnouncements
          : DEFAULT_PREFERENCES.ariaAnnouncements,
      showHandAnimation:
        typeof parsed.showHandAnimation === 'boolean'
          ? parsed.showHandAnimation
          : DEFAULT_PREFERENCES.showHandAnimation,
      showCoordinates:
        typeof parsed.showCoordinates === 'boolean'
          ? parsed.showCoordinates
          : DEFAULT_PREFERENCES.showCoordinates,
      soundEffects:
        typeof parsed.soundEffects === 'boolean'
          ? parsed.soundEffects
          : DEFAULT_PREFERENCES.soundEffects,
      defaultClockMinutes: clock,
      defaultBotLevel: botLevel,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(next: CorvusPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
