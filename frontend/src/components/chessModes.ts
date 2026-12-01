import { Chess } from 'chess.js';
import type { Move, PieceSymbol, Color, Square } from 'chess.js';

export type GameMode = 'bot' | 'pvp' | 'free';

export interface GameRecord {
  id: number;
  fen: string;
  status: string;
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:5114';

export function computeGameStatus(chess: Chess): string {
  if (chess.isCheckmate()) return 'Checkmate';
  if (
    chess.isDraw() ||
    chess.isStalemate() ||
    chess.isThreefoldRepetition() ||
    chess.isInsufficientMaterial()
  ) {
    return 'Draw';
  }
  if (chess.inCheck()) return 'Check';
  return 'Playing';
}

export function chooseBotMove(chess: Chess): Move | null {
  const verboseMoves = chess.moves({ verbose: true });
  if (verboseMoves.length === 0) return null;

  const pieceValues: Record<string, number> = {
    p: 1,
    n: 3,
    b: 3,
    r: 5,
    q: 9,
    k: 100,
  };

  const scored = verboseMoves.map((mv) => {
    let score = Math.random() * 0.4;
    if (mv.captured) {
      score += (pieceValues[mv.captured] ?? 1) * 3;
    }
    if (mv.san.includes('+') || mv.san.includes('#')) {
      score += 1.5;
    }
    if (mv.promotion === 'q') {
      score += 8;
    }
    return { mv, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topPool = scored.slice(0, Math.min(3, scored.length));
  const picked = topPool[Math.floor(Math.random() * topPool.length)];
  return picked ? picked.mv : verboseMoves[0];
}

/**
 * Move uma peça livremente no modo Prática Livre (sem restrição de turno ou regras de bloqueio).
 */
export function movePieceFreely(
  chess: Chess,
  from: Square,
  to: Square
): { ok: boolean; notation: string } {
  if (from === to) return { ok: false, notation: '' };
  const piece = chess.get(from);
  if (!piece) return { ok: false, notation: '' };

  chess.remove(from);
  chess.remove(to);
  const placed = chess.put({ type: piece.type as PieceSymbol, color: piece.color as Color }, to);
  if (!placed) {
    chess.put({ type: piece.type as PieceSymbol, color: piece.color as Color }, from);
    return { ok: false, notation: '' };
  }

  return { ok: true, notation: `${from}→${to}` };
}

export async function createGameInApi(): Promise<GameRecord | null> {
  const res = await fetch(`${API_BASE_URL}/games`, {
    method: 'POST',
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Partial<GameRecord>;
  if (typeof data.id !== 'number') return null;
  return {
    id: data.id,
    fen: typeof data.fen === 'string' ? data.fen : '',
    status: typeof data.status === 'string' ? data.status : 'Playing',
  };
}

export async function updateGameInApi(
  id: number,
  fen: string,
  status: string
): Promise<boolean> {
  const res = await fetch(`${API_BASE_URL}/games/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fen, status }),
  });
  return res.ok;
}
