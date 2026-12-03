import { API_BASE_URL } from '@/components/chessModes';
import type { CorvusPreferences } from '@/lib/preferences';

const TOKEN_STORAGE_KEY = 'corvus-chess-jwt-v1';

export interface BackendPreferencesDto {
  defaultBotLevel: 'easy' | 'medium' | 'tactical';
  defaultClockMinutes: 3 | 5 | 10;
  showCoordinates: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  screenReaderCues: boolean;
  handIndicator: boolean;
  soundEffects: boolean;
  updatedAtUtc?: string;
}

export interface BackendUserProfile {
  id: string;
  email: string;
  displayName: string;
  clubHandle: string;
  createdAtUtc: string;
  preferences: BackendPreferencesDto;
}

export interface BackendAuthResponse {
  token: string;
  user: BackendUserProfile;
}

export interface BackendMoveRecord {
  ply: number;
  from: string;
  to: string;
  notation: string;
  turn: string;
  resultingFen: string;
  playedAtUtc: string;
}

export interface BackendGameDto {
  id: number;
  fen: string;
  status: string;
  turn: 'White' | 'Black';
  playerSide: 'White' | 'Black';
  mode: string;
  roomCode?: string | null;
  whitePlayerId?: string | null;
  blackPlayerId?: string | null;
  clockMinutes: number;
  whiteTimeRemainingMs: number;
  blackTimeRemainingMs: number;
  lastTurnStartedAtUtc?: string | null;
  concurrencyVersion: number;
  createdAt: string;
  moves: BackendMoveRecord[];
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function toBackendPreferencesDto(prefs: CorvusPreferences): BackendPreferencesDto {
  return {
    defaultBotLevel: prefs.defaultBotLevel,
    defaultClockMinutes: prefs.defaultClockMinutes,
    showCoordinates: prefs.showCoordinates,
    highContrast: prefs.highContrast,
    reducedMotion: prefs.reducedMotion,
    screenReaderCues: prefs.ariaAnnouncements,
    handIndicator: prefs.showHandAnimation,
    soundEffects: prefs.soundEffects,
  };
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = (await res.json()) as { error?: string };
      if (err?.error) message = err.error;
    } catch {
      // Ignore JSON parse failure
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export async function registerUser(
  email: string,
  password: string,
  displayName: string,
  guestPreferences: CorvusPreferences
): Promise<BackendAuthResponse> {
  const data = await apiFetch<BackendAuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      displayName,
      guestPreferences: toBackendPreferencesDto(guestPreferences),
    }),
  });
  setAuthToken(data.token);
  return data;
}

export async function loginUser(email: string, password: string): Promise<BackendAuthResponse> {
  const data = await apiFetch<BackendAuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser(): Promise<BackendUserProfile | null> {
  if (!getAuthToken()) return null;
  try {
    return await apiFetch<BackendUserProfile>('/api/auth/me');
  } catch {
    return null;
  }
}

export async function syncPreferencesToApi(prefs: CorvusPreferences): Promise<BackendUserProfile | null> {
  if (!getAuthToken()) return null;
  return await apiFetch<BackendUserProfile>('/api/profile/preferences', {
    method: 'PUT',
    body: JSON.stringify({
      displayName: prefs.displayName,
      clubHandle: prefs.handle,
      ...toBackendPreferencesDto(prefs),
    }),
  });
}

export async function createOnlineRoom(
  roomCode?: string,
  side?: 'w' | 'b' | 'random',
  clockMinutes?: number
): Promise<BackendGameDto> {
  return await apiFetch<BackendGameDto>('/api/rooms', {
    method: 'POST',
    body: JSON.stringify({
      roomCode: roomCode?.trim() || null,
      side: side ?? 'w',
      clockMinutes: clockMinutes ?? 5,
    }),
  });
}

export async function joinOnlineRoom(roomCode: string): Promise<BackendGameDto> {
  return await apiFetch<BackendGameDto>(`/api/rooms/${encodeURIComponent(roomCode.trim())}/join`, {
    method: 'POST',
  });
}

export async function fetchGameById(gameId: number): Promise<BackendGameDto> {
  return await apiFetch<BackendGameDto>(`/games/${gameId}`);
}
