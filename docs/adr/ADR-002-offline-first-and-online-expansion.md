# ADR-002: Offline-First Play & Online Multi-Match Expansion

- **Status**: Accepted
- **Date**: 2026-12-02

## Context
Corvus Chess must work reliably offline/locally (against the built-in bot, 1v1 on the same device, or in free-study mode) even when the .NET API or MySQL is unavailable, while preparing a clean path to online multiplayer and concurrent matches.

## Decision
1. **Offline-First Core**:
   - `chess.js` owns client-side legal move generation, FEN state, check/checkmate/draw detection, and promotion rules.
   - Local modes (`bot` with `easy` | `medium` | `tactical`, `pvp`, `free`) run without requiring a live backend.
   - API persistence (`POST /games`, `PUT /games/{id}`) degrades gracefully to `'offline'` sync status without interrupting gameplay.
2. **Online Expansion & Multi-Match Readiness**:
   - Every match is identified by a server-assigned `Game.Id` (and future `MatchCode` / room token for matchmaking).
   - Online matches will shift move validation, turn enforcement, and clock authority to the backend (`POST /games/{id}/moves`), broadcasting updates over WebSocket/SignalR.
   - Client state supports keyed remounting per match/mode (`key={`${mode}-${level}`}`) so multiple concurrent or sequential matches do not leak state.

## Consequences
- Zero single point of failure for local play and development.
- Clear boundary between local-only convenience (`free` mode) and server-authoritative online matches.
