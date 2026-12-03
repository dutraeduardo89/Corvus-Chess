import { Chess } from 'chess.js';
import type { Move, PieceSymbol, Color, Square } from 'chess.js';

export type GameMode = 'bot' | 'pvp' | 'free';

export type BotLevel = 'easy' | 'medium' | 'tactical';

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

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

const CENTER_SQUARES = new Set<string>(['d4', 'd5', 'e4', 'e5']);

function scoreMoveBase(mv: Move): number {
  let score = 0;
  if (mv.san.includes('#')) score += 1000;
  if (mv.captured) {
    const capturedVal = PIECE_VALUES[mv.captured] ?? 1;
    const moverVal = PIECE_VALUES[mv.piece] ?? 1;
    score += capturedVal * 3 - moverVal * 0.25;
  }
  if (mv.promotion === 'q') score += 8;
  if (mv.san.includes('+')) score += 1.5;
  if (CENTER_SQUARES.has(mv.to)) score += 0.5;
  if (mv.san === 'O-O' || mv.san === 'O-O-O') score += 0.8;
  return score;
}

export function chooseBotMove(chess: Chess, level: BotLevel = 'medium'): Move | null {
  const verboseMoves = chess.moves({ verbose: true });
  if (verboseMoves.length === 0) return null;

  if (level === 'easy') {
    const scored = verboseMoves.map((mv) => {
      let score = Math.random() * 6;
      if (mv.captured) score += (PIECE_VALUES[mv.captured] ?? 1) * 0.8;
      if (mv.san.includes('+') || mv.san.includes('#')) score += 0.5;
      return { mv, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(6, scored.length));
    return pool[Math.floor(Math.random() * pool.length)]?.mv ?? verboseMoves[0];
  }

  if (level === 'tactical') {
    const scored = verboseMoves.map((mv) => {
      let score = scoreMoveBase(mv) + Math.random() * 0.15;
      if (mv.san.includes('#')) {
        score += 10000;
        return { mv, score };
      }

      const sim = new Chess(chess.fen());
      sim.move({
        from: mv.from,
        to: mv.to,
        ...(mv.promotion ? { promotion: mv.promotion } : {}),
      });

      if (sim.isCheckmate()) {
        score += 10000;
        return { mv, score };
      }

      const oppMoves = sim.moves({ verbose: true });
      let maxRecapture = 0;
      let oppHasMate = false;
      for (const opp of oppMoves) {
        if (opp.san.includes('#')) {
          oppHasMate = true;
          break;
        }
        if (opp.captured) {
          const val = PIECE_VALUES[opp.captured] ?? 1;
          if (val > maxRecapture) maxRecapture = val;
        }
      }

      if (oppHasMate) {
        score -= 9000;
      } else {
        score -= maxRecapture * 2.4;
      }

      return { mv, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.mv ?? verboseMoves[0];
  }

  const scored = verboseMoves.map((mv) => ({
    mv,
    score: scoreMoveBase(mv) + Math.random() * 0.6,
  }));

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
