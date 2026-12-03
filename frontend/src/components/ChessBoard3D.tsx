'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as signalR from '@microsoft/signalr';
import { Chess, Square } from 'chess.js';
import {
  API_BASE_URL,
  chooseBotMove,
  computeGameStatus,
  createGameInApi,
  movePieceFreely,
  updateGameInApi,
  type BotLevel,
  type GameMode,
} from './chessModes';
import ChessGuideDrawer from './ChessGuideDrawer';
import VintagePieceSvg from './VintagePieceSvg';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  type CorvusPreferences,
} from '@/lib/preferences';
import { getAuthToken, type BackendGameDto } from '@/lib/apiClient';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

type PromotionPiece = 'q' | 'r' | 'b' | 'n';
type PendingPromotion = { from: Square; to: Square; color: 'w' | 'b' };

const PROMOTION_OPTIONS: ReadonlyArray<{
  piece: PromotionPiece;
  label: string;
}> = [
  { piece: 'q', label: 'Queen' },
  { piece: 'r', label: 'Rook' },
  { piece: 'b', label: 'Bishop' },
  { piece: 'n', label: 'Knight' },
];

const PIECE_NAMES: Record<string, string> = {
  k: 'King',
  q: 'Queen',
  r: 'Rook',
  b: 'Bishop',
  n: 'Knight',
  p: 'Pawn',
};

const INITIAL_CLOCK_MS = 5 * 60 * 1000;

function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface HandAnimState {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  isBot: boolean;
}

export interface ChessBoard3DProps {
  initialMode?: GameMode;
  initialBotLevel?: BotLevel;
  playerSide?: 'w' | 'b';
  initialClockMinutes?: number;
  initialGuideOpen?: boolean;
  isOnline?: boolean;
  roomCode?: string;
  initialGameId?: number;
}

export default function ChessBoard3D({
  initialMode = 'bot',
  initialBotLevel = 'medium',
  playerSide = 'w',
  initialClockMinutes,
  initialGuideOpen = false,
  isOnline = false,
  roomCode,
  initialGameId,
}: ChessBoard3DProps = {}) {
  const router = useRouter();
  const chessRef = useRef(new Chess());
  const squareRefs = useRef<Partial<Record<Square, HTMLButtonElement | null>>>({});
  const gameIdRef = useRef<number | null>(initialGameId ?? null);
  const hubConnectionRef = useRef<signalR.HubConnection | null>(null);
  const concurrencyVersionRef = useRef<number>(1);
  const modeRef = useRef<GameMode>(initialMode);
  const botLevelRef = useRef<BotLevel>(initialBotLevel);
  const botColor: 'w' | 'b' = playerSide === 'w' ? 'b' : 'w';
  const botColorRef = useRef<'w' | 'b'>(botColor);
  const isBotThinkingRef = useRef<boolean>(false);
  const pendingPromotionRef = useRef<PendingPromotion | null>(null);
  const freeSnapshotsRef = useRef<Array<{ fen: string; label: string }>>([]);
  const timeoutWinnerRef = useRef<'w' | 'b' | null>(null);
  const isPausedRef = useRef<boolean>(false);
  const handAnimRafRef = useRef<number | null>(null);
  const handAnimTimerRef = useRef<number | null>(null);

  const mode = initialMode;
  const botLevel = initialBotLevel;
  const initialClockMs =
    initialClockMinutes !== undefined ? initialClockMinutes * 60 * 1000 : INITIAL_CLOCK_MS;

  const [prefs, setPrefs] = useState<CorvusPreferences>(DEFAULT_PREFERENCES);
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [legalMoves, setLegalMoves] = useState<
    Array<{ from: Square; to: Square; isPromotion: boolean }>
  >([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [gameId, setGameId] = useState<number | null>(initialGameId ?? null);
  const [drawOfferPending, setDrawOfferPending] = useState<boolean>(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [freeMoveCount, setFreeMoveCount] = useState<number>(0);
  const [dbSyncState, setDbSyncState] = useState<'idle' | 'saving' | 'saved' | 'offline'>('idle');
  const [boardRevision, setBoardRevision] = useState<number>(0);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(initialGuideOpen);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [whiteTimeMs, setWhiteTimeMs] = useState<number>(initialClockMs);
  const [blackTimeMs, setBlackTimeMs] = useState<number>(initialClockMs);
  const [clockRunning, setClockRunning] = useState<boolean>(false);
  const [timeoutWinner, setTimeoutWinner] = useState<'w' | 'b' | null>(null);
  const [handAnim, setHandAnim] = useState<HandAnimState | null>(null);
  const [handMoved, setHandMoved] = useState<boolean>(false);

  useEffect(() => {
    const loaded = loadPreferences();
    setPrefs(loaded);
    const resolvedMs = (initialClockMinutes ?? loaded.defaultClockMinutes) * 60 * 1000;
    setWhiteTimeMs(resolvedMs);
    setBlackTimeMs(resolvedMs);
  }, [initialClockMinutes]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    modeRef.current = initialMode;
    botLevelRef.current = initialBotLevel;
    botColorRef.current = playerSide === 'w' ? 'b' : 'w';
  }, [initialMode, initialBotLevel, playerSide]);

  const updatePendingPromotion = useCallback((next: PendingPromotion | null) => {
    pendingPromotionRef.current = next;
    setPendingPromotion(next);
  }, []);

  const persistGame = useCallback(async (fen: string, status: string) => {
    setDbSyncState('saving');
    try {
      let id = gameIdRef.current;
      if (id === null) {
        const created = await createGameInApi();
        if (!created) {
          setDbSyncState('offline');
          return;
        }
        id = created.id;
        gameIdRef.current = id;
        setGameId(id);
      }

      const ok = await updateGameInApi(id, fen, status);
      setDbSyncState(ok ? 'saved' : 'offline');
    } catch {
      setDbSyncState('offline');
    }
  }, []);

  const triggerHandAnimation = useCallback(
    (from: Square, to: Square, isBot = false) => {
      if (!prefs.showHandAnimation || prefs.reducedMotion) return;
      const fromEl = squareRefs.current[from];
      const toEl = squareRefs.current[to];
      if (!fromEl || !toEl) return;

      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();

      if (handAnimRafRef.current !== null) {
        cancelAnimationFrame(handAnimRafRef.current);
        handAnimRafRef.current = null;
      }
      if (handAnimTimerRef.current !== null) {
        window.clearTimeout(handAnimTimerRef.current);
        handAnimTimerRef.current = null;
      }

      setHandMoved(false);
      setHandAnim({
        id: Date.now(),
        fromX: fromRect.left + fromRect.width / 2,
        fromY: fromRect.top + fromRect.height / 2,
        toX: toRect.left + toRect.width / 2,
        toY: toRect.top + toRect.height / 2,
        isBot,
      });

      handAnimRafRef.current = requestAnimationFrame(() => {
        setHandMoved(true);
        handAnimRafRef.current = null;
      });

      handAnimTimerRef.current = window.setTimeout(() => {
        setHandAnim(null);
        setHandMoved(false);
        handAnimTimerRef.current = null;
      }, 640);
    },
    [prefs.showHandAnimation, prefs.reducedMotion]
  );

  useEffect(() => {
    return () => {
      if (handAnimRafRef.current !== null) cancelAnimationFrame(handAnimRafRef.current);
      if (handAnimTimerRef.current !== null) window.clearTimeout(handAnimTimerRef.current);
    };
  }, []);

  const syncHud = useCallback(() => {
    const chess = chessRef.current;
    setTurn(chess.turn());
    setHistory(chess.history());
    setBoardRevision((r) => r + 1);
    setCanUndo(
      modeRef.current === 'free'
        ? freeSnapshotsRef.current.length > 0
        : chess.history().length > 0
    );

    if (modeRef.current === 'free') {
      setStatusBanner(null);
      return;
    }

    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'Black' : 'White';
      setStatusBanner(`Checkmate — ${winner} wins`);
    } else if (chess.isDraw()) {
      setStatusBanner('Draw');
    } else if (chess.isCheck()) {
      const side = chess.turn() === 'w' ? 'White' : 'Black';
      setStatusBanner(`Check on ${side}`);
    } else {
      setStatusBanner(null);
    }
  }, []);

  useEffect(() => {
    if (isOnline && initialGameId) {
      const token = getAuthToken();
      if (!token) {
        setDbSyncState('offline');
        setOnlineError('Sign in required for real-time online match.');
        return;
      }

      const connection = new signalR.HubConnectionBuilder()
        .withUrl(`${API_BASE_URL}/hubs/chess`, {
          accessTokenFactory: () => getAuthToken() ?? '',
        })
        .withAutomaticReconnect()
        .build();

      hubConnectionRef.current = connection;

      const applyRemoteGame = (dto: BackendGameDto) => {
        concurrencyVersionRef.current = dto.concurrencyVersion;
        gameIdRef.current = dto.id;
        setGameId(dto.id);
        setWhiteTimeMs(dto.whiteTimeRemainingMs);
        setBlackTimeMs(dto.blackTimeRemainingMs);
        setClockRunning(dto.status === 'Playing');
        setDbSyncState('saved');
        setOnlineError(null);

        try {
          chessRef.current.load(dto.fen);
        } catch {
          // Ignore malformed remote FEN
        }

        const moveNotations = dto.moves.map((m) => m.notation);
        setTurn(chessRef.current.turn());
        setHistory(moveNotations.length > 0 ? moveNotations : chessRef.current.history());
        setBoardRevision((r) => r + 1);

        const last = dto.moves[dto.moves.length - 1];
        if (last) {
          setLastMove({ from: last.from as Square, to: last.to as Square });
        }

        if (dto.status === 'Waiting') {
          setStatusBanner(`Waiting for opponent · Room ${dto.roomCode ?? roomCode ?? ''}`);
        } else if (dto.status === 'Resigned') {
          setStatusBanner('Match ended by resignation');
        } else if (dto.status === 'Timeout') {
          setStatusBanner('Time expired');
        } else if (dto.status === 'Draw') {
          setStatusBanner('Draw');
        } else if (dto.status === 'Checkmate') {
          const winner = chessRef.current.turn() === 'w' ? 'Black' : 'White';
          setStatusBanner(`Checkmate — ${winner} wins`);
        } else if (dto.status === 'Check') {
          const side = chessRef.current.turn() === 'w' ? 'White' : 'Black';
          setStatusBanner(`Check on ${side}`);
        } else {
          setStatusBanner(null);
        }
      };

      connection.on('GameUpdated', applyRemoteGame);
      connection.on('DrawOffered', () => setDrawOfferPending(true));
      connection.on('RematchCreated', (rematch: BackendGameDto) => {
        const nextSide = rematch.playerSide.toLowerCase() === 'black' ? 'b' : 'w';
        router.push(
          `/play?mode=pvp&online=1&gameId=${rematch.id}&room=${encodeURIComponent(rematch.roomCode ?? '')}&side=${nextSide}&clock=${rematch.clockMinutes}`
        );
      });

      connection
        .start()
        .then(() => connection.invoke('JoinMatchGroup', initialGameId))
        .catch((err) => {
          setDbSyncState('offline');
          setOnlineError(err instanceof Error ? err.message : 'Unable to connect to match hub.');
        });

      return () => {
        hubConnectionRef.current = null;
        void connection.stop();
      };
    }

    let cancelled = false;

    const initGame = async () => {
      try {
        const created = await createGameInApi();
        if (cancelled) return;
        if (created) {
          gameIdRef.current = created.id;
          setGameId(created.id);
          setDbSyncState('saved');
        } else {
          setDbSyncState('offline');
        }
      } catch {
        if (!cancelled) {
          setDbSyncState('offline');
        }
      }
    };

    void initGame();
    return () => {
      cancelled = true;
    };
  }, [isOnline, initialGameId, roomCode, router]);

  useEffect(() => {
    timeoutWinnerRef.current = timeoutWinner;
  }, [timeoutWinner]);

  useEffect(() => {
    if (
      mode === 'free' ||
      isPaused ||
      !clockRunning ||
      timeoutWinner !== null ||
      pendingPromotion !== null ||
      chessRef.current.isGameOver()
    ) {
      return;
    }

    let lastTick = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastTick;
      lastTick = now;

      if (turn === 'w') {
        setWhiteTimeMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0) {
            timeoutWinnerRef.current = 'b';
            setTimeoutWinner('b');
            setClockRunning(false);
            setStatusBanner('Time expired — Black wins');
          }
          return next;
        });
      } else {
        setBlackTimeMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0) {
            timeoutWinnerRef.current = 'w';
            setTimeoutWinner('w');
            setClockRunning(false);
            setStatusBanner('Time expired — White wins');
          }
          return next;
        });
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [mode, isPaused, clockRunning, turn, timeoutWinner, pendingPromotion]);

  const handleReset = useCallback(() => {
    chessRef.current.reset();
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(null);
    freeSnapshotsRef.current = [];
    setFreeMoveCount(0);
    updatePendingPromotion(null);
    isBotThinkingRef.current = false;
    setIsBotThinking(false);
    setIsPaused(false);
    const resetMs = (initialClockMinutes ?? prefs.defaultClockMinutes) * 60 * 1000;
    setWhiteTimeMs(resetMs);
    setBlackTimeMs(resetMs);
    setClockRunning(false);
    timeoutWinnerRef.current = null;
    setTimeoutWinner(null);
    setHandAnim(null);
    setHandMoved(false);
    syncHud();

    gameIdRef.current = null;
    setGameId(null);
    setDbSyncState('saving');
    void createGameInApi()
      .then((created) => {
        if (created) {
          gameIdRef.current = created.id;
          setGameId(created.id);
          setDbSyncState('saved');
        } else {
          setDbSyncState('offline');
        }
      })
      .catch(() => {
        setDbSyncState('offline');
      });
  }, [initialClockMinutes, prefs.defaultClockMinutes, syncHud, updatePendingPromotion]);

  const handleUndo = useCallback(() => {
    if (isBotThinkingRef.current || isPausedRef.current) return;

    const chess = chessRef.current;
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(null);
    updatePendingPromotion(null);

    if (modeRef.current === 'free') {
      const snapshot = freeSnapshotsRef.current.pop();
      if (!snapshot) return;
      chess.load(snapshot.fen);
      setFreeMoveCount(freeSnapshotsRef.current.length);
      syncHud();
      void persistGame(chess.fen(), 'Playing');
      return;
    }

    if (chess.history().length === 0) return;
    chess.undo();
    if (
      modeRef.current === 'bot' &&
      chess.turn() === botColorRef.current &&
      chess.history().length > 0
    ) {
      chess.undo();
    }

    syncHud();
    void persistGame(chess.fen(), computeGameStatus(chess));
  }, [persistGame, syncHud, updatePendingPromotion]);

  const submitOnlineMove = useCallback(
    (from: Square, to: Square, resultingFen: string, notation: string, nextStatus: string) => {
      const conn = hubConnectionRef.current;
      const gId = gameIdRef.current;
      if (!conn || !gId) return;

      void conn
        .invoke('SubmitMove', gId, from, to, resultingFen, notation, nextStatus, concurrencyVersionRef.current)
        .catch((err) => {
          setOnlineError(err instanceof Error ? err.message : 'Move rejected by server.');
          void conn.invoke('JoinMatchGroup', gId);
        });
    },
    []
  );

  const handleSelectPromotion = useCallback(
    (promotion: PromotionPiece) => {
      const pending = pendingPromotionRef.current;
      if (!pending) return;

      updatePendingPromotion(null);
      const chess = chessRef.current;
      let moveSan = `${pending.from}-${pending.to}`;
      try {
        const moved = chess.move({
          from: pending.from,
          to: pending.to,
          promotion,
        });
        if (!moved) return;
        moveSan = moved.san;
      } catch {
        return;
      }

      setSelectedSquare(null);
      setLegalMoves([]);
      setLastMove({ from: pending.from, to: pending.to });
      syncHud();
      if (modeRef.current !== 'free' && !timeoutWinnerRef.current) {
        setClockRunning(true);
      }
      triggerHandAnimation(pending.from, pending.to, false);
      const status = computeGameStatus(chess);
      if (isOnline && gameIdRef.current) {
        submitOnlineMove(pending.from, pending.to, chess.fen(), moveSan, status);
      } else {
        void persistGame(chess.fen(), status);
      }
    },
    [isOnline, persistGame, submitOnlineMove, syncHud, triggerHandAnimation, updatePendingPromotion]
  );

  const handleCancelPromotion = useCallback(() => {
    updatePendingPromotion(null);
    setSelectedSquare(null);
    setLegalMoves([]);
  }, [updatePendingPromotion]);

  const handlePassTurn = useCallback(() => {
    if (
      modeRef.current === 'free' ||
      isBotThinkingRef.current ||
      pendingPromotionRef.current ||
      timeoutWinnerRef.current ||
      isPausedRef.current
    ) {
      return;
    }

    const chess = chessRef.current;
    if (chess.isGameOver() || chess.inCheck()) return;

    const parts = chess.fen().split(' ');
    if (parts.length < 4) return;
    parts[1] = parts[1] === 'w' ? 'b' : 'w';
    parts[3] = '-';

    try {
      chess.load(parts.join(' '));
    } catch {
      return;
    }

    setSelectedSquare(null);
    setLegalMoves([]);
    setClockRunning(true);
    syncHud();
    void persistGame(chess.fen(), computeGameStatus(chess));
  }, [persistGame, syncHud]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (e.key === 'Escape') {
        if (pendingPromotionRef.current) {
          e.preventDefault();
          handleCancelPromotion();
          return;
        }

        if (!isGuideOpen && selectedSquare) {
          setSelectedSquare(null);
          setLegalMoves([]);
          return;
        }

        if (!isGuideOpen) {
          e.preventDefault();
          setIsPaused((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCancelPromotion, handleUndo, isGuideOpen, selectedSquare]);

  useEffect(() => {
    const chess = chessRef.current;
    if (
      mode !== 'bot' ||
      isPaused ||
      chess.turn() !== botColor ||
      chess.isGameOver() ||
      pendingPromotion ||
      timeoutWinner !== null
    ) {
      isBotThinkingRef.current = false;
      setIsBotThinking(false);
      return;
    }

    isBotThinkingRef.current = true;
    setIsBotThinking(true);

    const timer = window.setTimeout(() => {
      try {
        const currentChess = chessRef.current;
        if (
          modeRef.current !== 'bot' ||
          isPausedRef.current ||
          currentChess.turn() !== botColorRef.current ||
          currentChess.isGameOver() ||
          pendingPromotionRef.current ||
          timeoutWinnerRef.current !== null
        ) {
          return;
        }

        const botMove = chooseBotMove(currentChess, botLevelRef.current);
        if (!botMove) return;

        let executedFrom = botMove.from as Square;
        let executedTo = botMove.to as Square;

        try {
          currentChess.move({
            from: botMove.from,
            to: botMove.to,
            ...(botMove.promotion ? { promotion: botMove.promotion } : {}),
          });
        } catch {
          const fallback = currentChess.moves({ verbose: true })[0];
          if (!fallback) return;
          executedFrom = fallback.from as Square;
          executedTo = fallback.to as Square;
          currentChess.move(fallback);
        }

        setSelectedSquare(null);
        setLegalMoves([]);
        setLastMove({ from: executedFrom, to: executedTo });
        syncHud();
        setClockRunning(true);
        triggerHandAnimation(executedFrom, executedTo, true);
        void persistGame(currentChess.fen(), computeGameStatus(currentChess));
      } finally {
        isBotThinkingRef.current = false;
        setIsBotThinking(false);
      }
    }, 360);

    return () => {
      window.clearTimeout(timer);
      isBotThinkingRef.current = false;
      setIsBotThinking(false);
    };
  }, [mode, botColor, isPaused, turn, boardRevision, pendingPromotion, timeoutWinner, persistGame, syncHud, triggerHandAnimation]);

  const handleSquareClick = (clickedSq: Square) => {
    if (
      isPausedRef.current ||
      isBotThinkingRef.current ||
      pendingPromotionRef.current ||
      timeoutWinnerRef.current
    ) {
      return;
    }
    if (modeRef.current === 'bot' && chessRef.current.turn() === botColorRef.current) return;
    if (isOnline && chessRef.current.turn() !== playerSide) return;

    const chess = chessRef.current;

    if (selectedSquare && selectedSquare !== clickedSq) {
      const matchingMove = legalMoves.find((m) => m.to === clickedSq);
      if (matchingMove) {
        if (matchingMove.isPromotion) {
          updatePendingPromotion({
            from: matchingMove.from,
            to: matchingMove.to,
            color: chess.turn(),
          });
          return;
        }

        try {
          const moved = chess.move({
            from: matchingMove.from,
            to: matchingMove.to,
          });
          if (moved) {
            setSelectedSquare(null);
            setLegalMoves([]);
            setLastMove({ from: matchingMove.from, to: matchingMove.to });
            syncHud();
            setClockRunning(true);
            triggerHandAnimation(matchingMove.from, matchingMove.to, false);
            const status = computeGameStatus(chess);
            if (isOnline && gameIdRef.current) {
              submitOnlineMove(matchingMove.from, matchingMove.to, chess.fen(), moved.san, status);
            } else {
              void persistGame(chess.fen(), status);
            }
            return;
          }
        } catch {
          // Ignore invalid move
        }
      }
    }

    if (selectedSquare && selectedSquare !== clickedSq && modeRef.current === 'free') {
      const prevFen = chess.fen();
      const result = movePieceFreely(chess, selectedSquare, clickedSq);
      if (result.ok) {
        freeSnapshotsRef.current.push({ fen: prevFen, label: result.notation });
        setFreeMoveCount(freeSnapshotsRef.current.length);
        setSelectedSquare(null);
        setLegalMoves([]);
        setLastMove({ from: selectedSquare, to: clickedSq });
        syncHud();
        triggerHandAnimation(selectedSquare, clickedSq, false);
        void persistGame(chess.fen(), 'Playing');
        return;
      }
    }

    const piece = chess.get(clickedSq);
    if (piece && (modeRef.current === 'free' || piece.color === chess.turn())) {
      if (selectedSquare === clickedSq) {
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      if (modeRef.current === 'free') {
        setSelectedSquare(clickedSq);
        setLegalMoves([]);
        return;
      }

      const verbose = chess.moves({ square: clickedSq, verbose: true });
      setSelectedSquare(clickedSq);
      setLegalMoves(
        verbose.map((m) => ({
          from: m.from as Square,
          to: m.to as Square,
          isPromotion:
            Boolean(m.promotion) ||
            (m.piece === 'p' &&
              ((m.color === 'w' && m.to[1] === '8') || (m.color === 'b' && m.to[1] === '1'))),
        }))
      );
      return;
    }

    if (selectedSquare) {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  };

  const chess = chessRef.current;
  const boardGrid = chess.board();
  const legalDestSet = new Set(legalMoves.map((m) => m.to));
  const kingInCheckColor = chess.inCheck() ? chess.turn() : null;
  const isFlipped = (mode === 'bot' || isOnline) && playerSide === 'b';
  const displayRanks = isFlipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = isFlipped ? [...FILES].reverse() : FILES;

  const movePairs: Array<{ num: number; white?: string; black?: string }> = [];
  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({
      num: i / 2 + 1,
      white: history[i],
      black: history[i + 1],
    });
  }

  const dbSyncTitle =
    dbSyncState === 'saving'
      ? 'Syncing match…'
      : dbSyncState === 'saved'
        ? `${gameId ? `Match #${gameId}` : 'Match'} saved to MySQL`
        : dbSyncState === 'offline'
          ? 'API offline — playing locally'
          : 'Local session';

  const hudStatusLabel = isPaused
    ? 'Match paused'
    : statusBanner
      ? statusBanner
      : mode === 'free'
        ? `Free · ${freeMoveCount} ${freeMoveCount === 1 ? 'move' : 'moves'}`
        : isBotThinking
          ? 'Bot thinking…'
          : turn === 'w'
            ? 'White to move'
            : 'Black to move';

  const modeBadgeLabel =
    mode === 'bot'
      ? `Playing vs Computer · ${botLevel === 'easy' ? 'Easy' : botLevel === 'tactical' ? 'Tactical' : 'Medium'}`
      : mode === 'pvp'
        ? '1v1 Local'
        : 'Free Practice';

  const isClockTurnDisabled =
    mode === 'free' ||
    isPaused ||
    isBotThinking ||
    Boolean(pendingPromotion) ||
    timeoutWinner !== null ||
    chess.isGameOver() ||
    chess.inCheck();

  const activeWhite = mode !== 'free' && !isPaused && turn === 'w' && timeoutWinner === null;
  const activeBlack = mode !== 'free' && !isPaused && turn === 'b' && timeoutWinner === null;
  const panelBorder = prefs.highContrast ? 'border-[#e2b45d]' : 'border-[#473626]/80';

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#140f0b] text-[#efe3c6] select-none">
      <header
        role="region"
        aria-label="Corvus Chess match controls"
        className={`z-10 mx-auto mt-3 flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center justify-center gap-2.5 rounded-sm border ${panelBorder} bg-[#1a1410] px-3.5 py-2 shadow-lg`}
      >
        <Link
          href="/hub"
          aria-label="Back to Hub"
          className="rounded-sm border border-[#473626]/70 bg-[#2c2016] px-2.5 py-1 font-sans text-xs font-semibold text-[#efe3c6] transition hover:border-[#c99642] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
        >
          ← Hub
        </Link>

        <span className="font-serif text-xs font-bold tracking-wide text-[#efe3c6]">
          {modeBadgeLabel}
        </span>

        {isOnline && (
          <span className="rounded-sm border border-[#c99642]/70 bg-[#c99642]/15 px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider text-[#e2b45d]">
            Online{roomCode ? ` · ${roomCode}` : ''}
          </span>
        )}

        <span aria-hidden="true" className="h-4 w-px bg-[#473626]" />

        <div
          className="flex items-center gap-2 px-1 font-sans"
          aria-live={prefs.ariaAnnouncements ? 'polite' : 'off'}
        >
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 rounded-full border ${
              statusBanner || isPaused
                ? 'border-[#e2b45d] bg-[#c99642]'
                : mode === 'free'
                  ? 'border-[#c99642] bg-[#c99642]/70'
                  : turn === 'w'
                    ? 'border-[#efe3c6] bg-[#efe3c6]'
                    : 'border-[#a48e6c] bg-[#1a1410]'
            }`}
          />
          <span
            className={`text-xs font-semibold ${
              statusBanner || isPaused ? 'text-[#e2b45d]' : 'text-[#efe3c6]'
            }`}
          >
            {hudStatusLabel}
          </span>
          <span
            title={dbSyncTitle}
            aria-label={dbSyncTitle}
            className={`h-1.5 w-1.5 rounded-full ${
              dbSyncState === 'saving'
                ? 'bg-[#e2b45d] animate-pulse'
                : dbSyncState === 'saved'
                  ? 'bg-[#d8c59e]'
                  : 'bg-[#5e462c]'
            }`}
          />
        </div>

        <span aria-hidden="true" className="h-4 w-px bg-[#473626]" />

        <div className="flex items-center gap-1.5 font-sans text-xs">
          {!isOnline && (
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo || isPaused || isBotThinking || Boolean(pendingPromotion) || timeoutWinner !== null}
              aria-label="Undo move (shortcut Ctrl+Z)"
              title="Undo move (Ctrl+Z)"
              className="rounded-sm px-2.5 py-1 font-semibold text-[#d8c59e] transition hover:bg-[#2c2016] hover:text-[#efe3c6] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
            >
              Undo
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsPaused(true)}
            aria-label="Pause match (Esc)"
            aria-expanded={isPaused}
            aria-controls="pause-screen-dialog"
            className="rounded-sm px-2.5 py-1 font-semibold text-[#d8c59e] transition hover:bg-[#2c2016] hover:text-[#efe3c6] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
          >
            Pause
          </button>

          {isOnline ? (
            <>
              <button
                type="button"
                onClick={() => {
                  const gId = gameIdRef.current;
                  if (gId && hubConnectionRef.current) {
                    void hubConnectionRef.current.invoke('Resign', gId);
                  }
                }}
                className="rounded-sm border border-[#473626] bg-[#2c2016] px-2.5 py-1 font-semibold text-[#efe3c6] transition hover:border-[#c99642] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
              >
                Resign
              </button>
              <button
                type="button"
                onClick={() => {
                  const gId = gameIdRef.current;
                  if (!gId || !hubConnectionRef.current) return;
                  if (drawOfferPending) {
                    setDrawOfferPending(false);
                    void hubConnectionRef.current.invoke('AcceptDraw', gId);
                  } else {
                    void hubConnectionRef.current.invoke('OfferDraw', gId);
                  }
                }}
                className="rounded-sm border border-[#1a1410] bg-[#c99642] px-2.5 py-1 font-bold text-[#1a1410] transition hover:bg-[#e2b45d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
              >
                {drawOfferPending ? 'Accept Draw' : 'Draw'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Restart match"
              className="rounded-sm border border-[#1a1410] bg-[#c99642] px-3 py-1 font-bold text-[#1a1410] transition hover:bg-[#e2b45d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
            >
              Restart
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsGuideOpen((prev) => !prev)}
            aria-label="Open pieces and tactical guide"
            title="Pieces & Tactical Guide"
            aria-expanded={isGuideOpen}
            aria-controls="chess-guide-dialog"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#473626] bg-[#2c2016] font-serif text-xs font-bold text-[#efe3c6] transition hover:border-[#c99642] hover:text-[#e2b45d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
          >
            ?
          </button>
        </div>
      </header>

      {onlineError && (
        <div
          role="alert"
          className="mx-auto mt-2 max-w-md rounded-sm border border-[#c99642]/60 bg-[#2c2016] px-4 py-1.5 font-sans text-xs text-[#e2b45d]"
        >
          {onlineError}
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[54rem] flex-1 flex-col items-center justify-center gap-4 px-4 py-4 lg:flex-row lg:items-start lg:py-5">
        <section
          aria-label="Vintage 2D chess board"
          className="flex flex-col items-center justify-center"
        >
          <div className="rounded-sm border border-[#5e462c] bg-[#241911] p-3 shadow-2xl ring-1 ring-inset ring-[#c99642]/25 sm:p-4">
            <div
              role="grid"
              aria-label="Chessboard"
              className="grid grid-cols-8 border-2 border-[#140f0b] bg-[#140f0b]"
            >
              {displayRanks.map((rank, rowIdx) =>
                displayFiles.map((file, colIdx) => {
                  const boardRow = 8 - Number(rank);
                  const boardCol = FILES.indexOf(file);
                  const sq = `${file}${rank}` as Square;
                  const isLight = (boardRow + boardCol) % 2 === 0;
                  const piece = boardGrid[boardRow]?.[boardCol] ?? null;
                  const isSelected = selectedSquare === sq;
                  const isLegalDest = legalDestSet.has(sq);
                  const isLastMoveSq = lastMove?.from === sq || lastMove?.to === sq;
                  const isKingCheck =
                    piece?.type === 'k' && kingInCheckColor !== null && piece.color === kingInCheckColor;

                  const squareBg = isSelected
                    ? 'bg-[#c99642]'
                    : isLastMoveSq
                      ? isLight
                        ? 'bg-[#dfd0a4]'
                        : 'bg-[#8d6f44]'
                      : isLight
                        ? 'bg-gradient-to-br from-[#f2e5c6] to-[#e2cfa6]'
                        : 'bg-gradient-to-br from-[#765a3d] to-[#5a422b]';

                  const pieceLabel = piece
                    ? `${piece.color === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[piece.type] ?? 'Piece'}`
                    : 'Empty';

                  return (
                    <button
                      key={sq}
                      ref={(el) => {
                        squareRefs.current[sq] = el;
                      }}
                      type="button"
                      onClick={() => handleSquareClick(sq)}
                      aria-label={`${sq}: ${pieceLabel}${isLegalDest ? ', legal move' : ''}`}
                      className={`relative flex h-12 w-12 items-center justify-center border-[0.5px] border-[#1a1410]/15 transition-colors cursor-pointer focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d] sm:h-16 sm:w-16 md:h-[4.5rem] md:w-[4.5rem] ${squareBg} ${
                        isKingCheck ? 'ring-2 ring-inset ring-[#991b1b]' : ''
                      }`}
                    >
                      {prefs.showCoordinates && colIdx === 0 && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute left-1 top-0.5 font-mono text-[10px] font-bold ${
                            isLight ? 'text-[#5e462c]' : 'text-[#efe3c6]/75'
                          }`}
                        >
                          {rank}
                        </span>
                      )}

                      {prefs.showCoordinates && rowIdx === 7 && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute bottom-0.5 right-1 font-mono text-[10px] font-bold ${
                            isLight ? 'text-[#5e462c]' : 'text-[#efe3c6]/75'
                          }`}
                        >
                          {file}
                        </span>
                      )}

                      {isLegalDest && !piece && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none h-3.5 w-3.5 rounded-full border border-[#1a1410]/50 bg-[#1a1410]/30"
                        />
                      )}

                      {isLegalDest && piece && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-1 rounded-full border-2 border-[#1a1410]/75"
                        />
                      )}

                      {piece && (
                        <VintagePieceSvg
                          type={piece.type}
                          color={piece.color}
                          className={`pointer-events-none h-10 w-10 transition-transform duration-200 sm:h-12 sm:w-12 md:h-14 md:w-14 ${
                            isSelected ? 'scale-110' : lastMove?.to === sq ? 'scale-105' : ''
                          }`}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </section>

        <aside
          aria-label="Match sidebar"
          className="flex w-full max-w-md flex-col gap-3 lg:w-64"
        >
          {mode !== 'free' && (
            <section
              aria-label="Chess clock"
              className={`rounded-sm border ${panelBorder} bg-[#1a1410] p-3.5 shadow-lg`}
            >
              <div className="mb-2.5 flex items-center justify-between border-b border-[#473626] pb-1.5">
                <h2 className="font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-[#a48e6c]">
                  Club Clock
                </h2>
                <span className="font-mono text-[10px] uppercase text-[#e2b45d]">
                  {isPaused ? 'Paused' : clockRunning ? 'Running' : 'Ready'}
                </span>
              </div>

              <div className="divide-y divide-[#473626]/70">
                <div
                  aria-label={`Black clock: ${formatClock(blackTimeMs)}`}
                  className={`flex items-center justify-between border-l-2 py-2 pl-2.5 transition ${
                    activeBlack
                      ? 'border-l-[#e2b45d] text-[#efe3c6]'
                      : 'border-l-transparent text-[#a48e6c]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-sans text-xs font-semibold">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-[#a48e6c] bg-[#140f0b]" />
                    Black{mode === 'bot' ? (playerSide === 'b' ? ' (You)' : ' (Bot)') : ''}
                  </span>
                  <span
                    className={`font-mono text-2xl font-bold tabular-nums ${
                      activeBlack ? 'text-[#efe3c6]' : blackTimeMs < 30000 ? 'text-[#e2b45d]' : ''
                    }`}
                  >
                    {formatClock(blackTimeMs)}
                  </span>
                </div>

                <div
                  aria-label={`White clock: ${formatClock(whiteTimeMs)}`}
                  className={`flex items-center justify-between border-l-2 py-2 pl-2.5 transition ${
                    activeWhite
                      ? 'border-l-[#e2b45d] text-[#efe3c6]'
                      : 'border-l-transparent text-[#a48e6c]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-sans text-xs font-semibold">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-[#473626] bg-[#f5ebd2]" />
                    White{mode === 'bot' ? (playerSide === 'w' ? ' (You)' : ' (Bot)') : ''}
                  </span>
                  <span
                    className={`font-mono text-2xl font-bold tabular-nums ${
                      activeWhite ? 'text-[#efe3c6]' : whiteTimeMs < 30000 ? 'text-[#e2b45d]' : ''
                    }`}
                  >
                    {formatClock(whiteTimeMs)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePassTurn}
                disabled={isClockTurnDisabled}
                aria-label="Hit clock and pass turn"
                className="mt-2.5 w-full rounded-sm border border-[#1a1410] bg-[#c99642] px-2.5 py-1.5 font-sans text-[11px] font-bold text-[#1a1410] transition hover:bg-[#e2b45d] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b45d]"
              >
                Hit Clock · Pass Turn
              </button>
            </section>
          )}

          <section
            aria-label="Move history"
            className={`flex flex-col rounded-sm border ${panelBorder} bg-[#1a1410] p-3.5 shadow-lg`}
          >
            <div className="mb-2 border-b border-[#473626] pb-1.5">
              <h2 className="font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-[#a48e6c]">
                Moves
              </h2>
            </div>

            <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1 font-mono text-xs tabular-nums">
              {movePairs.length === 0 ? (
                <p className="py-2 font-sans text-xs text-[#a48e6c]">Moves will appear here.</p>
              ) : (
                movePairs.map((pair, idx) => {
                  const isLatest = idx === movePairs.length - 1;
                  return (
                    <div
                      key={pair.num}
                      className={`grid grid-cols-[2rem_1fr_1fr] items-center rounded-xs px-1.5 py-1 ${
                        isLatest ? 'bg-[#c99642]/15 text-[#efe3c6]' : 'odd:bg-[#2c2016]/45'
                      }`}
                    >
                      <span className="text-[#a48e6c]">{pair.num}.</span>
                      <span className="text-[#efe3c6]">{pair.white ?? ''}</span>
                      <span className="text-[#d8c59e]">{pair.black ?? ''}</span>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </aside>
      </div>

      {handAnim && (
        <div
          key={handAnim.id}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
        >
          <svg className="h-full w-full">
            <line
              x1={handAnim.fromX}
              y1={handAnim.fromY}
              x2={handAnim.toX}
              y2={handAnim.toY}
              stroke={handAnim.isBot ? 'rgba(226, 180, 93, 0.55)' : 'rgba(239, 227, 198, 0.45)'}
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle
              cx={handAnim.toX}
              cy={handAnim.toY}
              r="11"
              fill="none"
              stroke={handAnim.isBot ? 'rgba(226, 180, 93, 0.6)' : 'rgba(239, 227, 198, 0.5)'}
              strokeWidth="1.5"
            />
          </svg>
          <div
            style={{
              transform: `translate3d(${handMoved ? handAnim.toX : handAnim.fromX}px, ${
                handMoved ? handAnim.toY : handAnim.fromY
              }px, 0) translate(-50%, -50%)`,
              transition: 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="absolute left-0 top-0 drop-shadow-[0_4px_6px_rgba(20,15,11,0.75)]"
          >
            <svg viewBox="0 0 36 36" className="h-9 w-9">
              <path
                d="M15 29c-3.8 0-6.5-2.6-8.4-6.2l-2.3-4.2c-.7-1.3.8-2.6 2-1.8l3.2 2.2V9.2c0-1.3 1.9-1.6 2.3-.3l1.2 4.3V6.8c0-1.3 2-1.5 2.4-.2l.9 4.7V7.6c0-1.3 2-1.4 2.4-.1l.8 4.9V10c0-1.2 1.9-1.2 2.3 0l.7 6.8c.4 6.8-2.6 12.2-7.5 12.2Z"
                fill={handAnim.isBot ? '#efe3c6' : '#f7eed8'}
                stroke="#1a1410"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M12.5 23.5v-3M16 23.5v-3.5M19.5 23.5v-3"
                stroke="#473626"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      )}

      {pendingPromotion && (
        <div
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 px-4"
          onClick={handleCancelPromotion}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="promotion-dialog-title"
            className="w-full max-w-sm rounded-sm border border-[#473626] bg-[#efe3c6] p-5 text-[#1a1410] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="promotion-dialog-title"
              className="font-serif text-base font-bold tracking-tight text-[#1a1410]"
            >
              Choose promotion piece
            </h2>
            <p className="mt-1 font-sans text-xs text-[#473626]">
              Pawn on {pendingPromotion.from} → {pendingPromotion.to}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 font-sans">
              {PROMOTION_OPTIONS.map((opt, idx) => (
                <button
                  key={opt.piece}
                  type="button"
                  autoFocus={idx === 0}
                  onClick={() => handleSelectPromotion(opt.piece)}
                  className="flex items-center justify-center gap-2 rounded-sm border border-[#8a704a] bg-[#f7eed8] px-3 py-2.5 text-sm font-bold text-[#1a1410] transition hover:border-[#1a1410] hover:bg-[#e2d1ac] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
                >
                  <VintagePieceSvg
                    type={opt.piece}
                    color={pendingPromotion.color}
                    className="h-7 w-7"
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleCancelPromotion}
                className="rounded-sm px-3 py-1.5 font-sans text-xs font-semibold text-[#473626] transition hover:text-[#1a1410] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
              >
                Cancel (Esc)
              </button>
            </div>
          </div>
        </div>
      )}

      {isPaused && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 px-4"
          onClick={() => setIsPaused(false)}
        >
          <div
            id="pause-screen-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pause-dialog-title"
            className="w-full max-w-sm rounded-sm border border-[#473626] bg-[#efe3c6] p-6 text-[#1a1410] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#5e462c]">
              {modeBadgeLabel}
            </p>
            <h2
              id="pause-dialog-title"
              className="mt-1 font-serif text-xl font-bold tracking-tight text-[#1a1410]"
            >
              Match Paused
            </h2>
            <p className="mt-1 font-sans text-xs text-[#473626]">
              The chess clock is halted while paused. Press Esc or Resume to continue.
            </p>

            <div className="mt-5 flex flex-col gap-2 font-sans">
              <button
                type="button"
                autoFocus
                onClick={() => setIsPaused(false)}
                className="w-full rounded-sm bg-[#1a1410] px-4 py-2.5 text-xs font-bold text-[#efe3c6] transition hover:bg-[#2c2016] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99642]"
              >
                Resume Match
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="w-full rounded-sm border border-[#8a704a] bg-[#f7eed8] px-4 py-2 text-xs font-bold text-[#1a1410] transition hover:bg-[#e2d1ac] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
              >
                Restart Match
              </button>
              <Link
                href="/settings"
                className="w-full rounded-sm border border-[#8a704a] bg-[#f7eed8] px-4 py-2 text-center text-xs font-semibold text-[#1a1410] transition hover:bg-[#e2d1ac] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
              >
                Settings &amp; Accessibility
              </Link>
              <Link
                href="/hub"
                className="w-full rounded-sm px-4 py-2 text-center text-xs font-semibold text-[#473626] transition hover:text-[#1a1410] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1410]"
              >
                Exit to Hub
              </Link>
            </div>
          </div>
        </div>
      )}

      <ChessGuideDrawer open={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
}
