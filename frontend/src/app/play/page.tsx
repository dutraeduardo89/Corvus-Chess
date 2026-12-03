'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ChessBoard3D from '@/components/ChessBoard3D';
import LoadingScreen from '@/components/LoadingScreen';
import type { BotLevel, GameMode } from '@/components/chessModes';

function parseMode(value: string | null): GameMode {
  if (value === 'bot' || value === 'pvp' || value === 'free') {
    return value;
  }
  return 'bot';
}

function parseLevel(value: string | null): BotLevel {
  if (value === 'easy' || value === 'medium' || value === 'tactical') {
    return value;
  }
  return 'medium';
}

function parseSide(value: string | null): 'w' | 'b' {
  if (value === 'b') return 'b';
  if (value === 'random') return Math.random() < 0.5 ? 'w' : 'b';
  return 'w';
}

function parseClockMinutes(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 1 || n > 60) return undefined;
  return n;
}

function PlayView() {
  const searchParams = useSearchParams();
  const mode = parseMode(searchParams.get('mode'));
  const level = parseLevel(searchParams.get('level'));
  const playerSide = parseSide(searchParams.get('side'));
  const clockMinutes = parseClockMinutes(searchParams.get('clock'));
  const guideOpen = searchParams.get('guide') === '1';
  const isOnline = searchParams.get('online') === '1';
  const roomCode = searchParams.get('room')?.trim() || undefined;
  const rawGameId = Number(searchParams.get('gameId'));
  const initialGameId = Number.isInteger(rawGameId) && rawGameId > 0 ? rawGameId : undefined;

  return (
    <ChessBoard3D
      key={`${mode}-${level}-${playerSide}-${clockMinutes ?? 'default'}-${initialGameId ?? (isOnline ? roomCode ?? 'online' : 'offline')}`}
      initialMode={mode}
      initialBotLevel={level}
      playerSide={playerSide}
      initialClockMinutes={clockMinutes}
      initialGuideOpen={guideOpen}
      isOnline={isOnline}
      roomCode={roomCode}
      initialGameId={initialGameId}
    />
  );
}

export default function PlayPage() {
  return (
    <main className="w-full h-screen overflow-hidden bg-[#140f0b]">
      <Suspense fallback={<LoadingScreen message="Preparing the vintage board…" />}>
        <PlayView />
      </Suspense>
    </main>
  );
}
