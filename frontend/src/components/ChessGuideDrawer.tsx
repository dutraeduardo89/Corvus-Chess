'use client';

import { useEffect, useRef, useState } from 'react';

interface ChessGuideDrawerProps {
  open: boolean;
  onClose: () => void;
}

type GuideTab = 'pieces' | 'tactics';

const PIECES_DATA: Array<{
  symbol: string;
  name: string;
  value: string;
  move: string;
}> = [
  {
    symbol: '♔',
    name: 'King',
    value: '∞',
    move: 'Moves 1 square in any direction. Can never step into an attacked square.',
  },
  {
    symbol: '♕',
    name: 'Queen',
    value: '9',
    move: 'Combines rook and bishop: straight ranks, files, and diagonals across any open distance.',
  },
  {
    symbol: '♖',
    name: 'Rook',
    value: '5',
    move: 'Moves horizontally or vertically across open files and ranks. Participates in castling.',
  },
  {
    symbol: '♗',
    name: 'Bishop',
    value: '3',
    move: 'Slides along open diagonals, always remaining on squares of its starting color.',
  },
  {
    symbol: '♘',
    name: 'Knight',
    value: '3',
    move: 'Leaps in an L-shape (two squares plus one perpendicular). The only piece that jumps over others.',
  },
  {
    symbol: '♙',
    name: 'Pawn',
    value: '1',
    move: 'Advances 1 square (or 2 on its first move), captures diagonally forward, and promotes on the 8th rank.',
  },
];

const TACTICS_DATA: Array<{ title: string; summary: string }> = [
  {
    title: 'Check & Checkmate',
    summary:
      'When in check, the king is under direct attack and must escape immediately. If no legal move removes the threat, it is checkmate.',
  },
  {
    title: 'Castling (O-O / O-O-O)',
    summary:
      'A special king-and-rook move (neither has moved, clear squares between them, king not in or passing through check) to shelter the king.',
  },
  {
    title: 'En Passant',
    summary:
      'When a pawn advances two squares and lands beside an opponent pawn, it may be captured diagonally as if it had moved one square—only on the very next turn.',
  },
  {
    title: 'Center Control',
    summary:
      'Contesting d4, d5, e4, and e5 with pawns and minor pieces maximizes piece mobility and restricts your opponent.',
  },
  {
    title: 'King Safety',
    summary:
      'Avoid leaving the king exposed in the center during the opening. Castle early and preserve the pawn shield in front of your king.',
  },
];

export default function ChessGuideDrawer({ open, onClose }: ChessGuideDrawerProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('pieces');
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-30 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
      />

      <aside
        id="chess-guide-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="chess-guide-title"
        className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-corvus-border bg-corvus-ink/96 text-corvus-parchment shadow-2xl backdrop-blur-md"
      >
        <header className="flex items-center justify-between border-b border-corvus-border/80 px-5 py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-corvus-muted">
              Quick Reference
            </p>
            <h2 id="chess-guide-title" className="text-base font-semibold tracking-tight text-corvus-parchment">
              Pieces &amp; Tactical Guide
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-md border border-corvus-border px-2.5 py-1 text-xs font-medium text-corvus-cream transition hover:border-corvus-gold hover:bg-corvus-walnut hover:text-corvus-parchment cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corvus-gold-bright"
          >
            Esc
          </button>
        </header>

        <div
          role="tablist"
          aria-label="Guide sections"
          className="grid grid-cols-2 gap-1 border-b border-corvus-border/80 bg-corvus-walnut/90 p-1.5 px-5"
        >
          <button
            type="button"
            role="tab"
            id="guide-tab-pieces"
            aria-selected={activeTab === 'pieces'}
            aria-controls="guide-panel-pieces"
            onClick={() => setActiveTab('pieces')}
            className={`rounded-md py-1.5 text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corvus-gold-bright ${
              activeTab === 'pieces'
                ? 'bg-corvus-mahogany text-corvus-parchment shadow-sm'
                : 'text-corvus-muted hover:text-corvus-parchment'
            }`}
          >
            Pieces
          </button>
          <button
            type="button"
            role="tab"
            id="guide-tab-tactics"
            aria-selected={activeTab === 'tactics'}
            aria-controls="guide-panel-tactics"
            onClick={() => setActiveTab('tactics')}
            className={`rounded-md py-1.5 text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-corvus-gold-bright ${
              activeTab === 'tactics'
                ? 'bg-corvus-mahogany text-corvus-parchment shadow-sm'
                : 'text-corvus-muted hover:text-corvus-parchment'
            }`}
          >
            Rules &amp; Tactics
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {activeTab === 'pieces' ? (
            <div
              role="tabpanel"
              id="guide-panel-pieces"
              aria-labelledby="guide-tab-pieces"
              className="divide-y divide-corvus-border/60"
            >
              {PIECES_DATA.map((piece) => (
                <div key={piece.name} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-corvus-border bg-corvus-walnut text-xl text-corvus-parchment"
                  >
                    {piece.symbol}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-corvus-parchment">{piece.name}</span>
                      <span className="font-mono text-[11px] text-corvus-gold-bright">
                        {piece.value === '∞' ? 'Value ∞' : `${piece.value} pts`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-corvus-cream/80">{piece.move}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              role="tabpanel"
              id="guide-panel-tactics"
              aria-labelledby="guide-tab-tactics"
              className="space-y-4"
            >
              {TACTICS_DATA.map((item) => (
                <section
                  key={item.title}
                  className="border-b border-corvus-border/60 pb-3.5 last:border-b-0 last:pb-0"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-corvus-gold-bright">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-corvus-cream/85">{item.summary}</p>
                </section>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
