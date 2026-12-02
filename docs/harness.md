# Verification Harness & Quality Gates

## 1. Execution Rules
Every task must follow `ponytail` (smallest complete change), `surgical-patch` (narrowest responsible layer, preserve unrelated behavior), and `verify-and-stop` (run the smallest sufficient proof set and stop when criteria pass).

## 2. Quality Gates

| Gate | Command | Required Outcome |
|---|---|---|
| **Frontend Typecheck** | `cd frontend && npx tsc --noEmit` | Exit code `0`, 0 TypeScript errors |
| **Frontend Build** | `cd frontend && npm run build` | Exit code `0`, routes `/` and `/play` generated cleanly |
| **Backend Build** | `dotnet build backend/ChessApi.csproj --no-restore` | Exit code `0`, 0 errors, 0 warnings |
| **3D Scene Guard** | `git diff -- frontend/src/components/ChessBoard3D.tsx` | Zero unintended edits to Three.js scene, camera, lighting, or materials |

## 3. Domain & Logic Invariants
- **Chess rules**: `chess.js` enforces legal moves in `bot` and `pvp`; `free` mode uses `movePieceFreely` with FEN snapshots.
- **Backend DDD**: `Game` enforces 6-field FEN validity, turn alternation (`CurrentTurn.Opposite()`), and terminal-state guards (`IsFinished`).
- **Offline fallback**: Frontend must remain playable if `API_BASE_URL` (`http://localhost:5114`) is unreachable.

## 4. Error Reporting & Documentation Protocol
1. Reproduce or capture the exact command/build error before editing.
2. Fix the root cause at the narrowest layer.
3. Re-run the failing gate until it passes.
4. Record any bug found, fix applied, and verification result in `docs/engineering-log.md`.
