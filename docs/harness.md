# Verification Harness & Quality Gates

## 1. Execution Rules
Every task must follow `ponytail` (smallest complete change), `surgical-patch` (narrowest responsible layer, preserve unrelated behavior), and `verify-and-stop` (run the smallest sufficient proof set and stop when criteria pass).

## 2. Quality Gates

| Gate | Command | Required Outcome |
|---|---|---|
| **Frontend Typecheck** | `cd frontend && npx tsc --noEmit` | Exit code `0`, 0 TypeScript errors |
| **Frontend Build** | `cd frontend && npm run build` | Exit code `0`, routes `/`, `/auth`, `/play`, `/settings` generated cleanly |
| **Backend Build** | `dotnet build backend/ChessApi.csproj --no-restore` | Exit code `0`, 0 errors, 0 warnings |
| **3D Scene Guard** | `git diff -- frontend/src/components/ChessBoard3D.tsx` | Zero unintended edits to Three.js scene, camera, lighting, or materials |

## 3. Manual Browser Testing Checklist (Before Commit / PR)
1. **Hub (`/`)**: Verify Corvus logo, start-screen artwork, Offline/Online toggle, Bot difficulty selector (`Easy`/`Medium`/`Tactical`), Online room code input, and links to `/auth`, `/settings`, and `Pieces & Tactical Guide`.
2. **Auth (`/auth`) & Settings (`/settings`)**: Save a display name, toggle `High Contrast` / `Reduced Motion` / `Default Clock`, and confirm persistence after page reload.
3. **Match (`/play?mode=bot&level=tactical`)**: Verify `LoadingScreen` fallback, 3D board rendering/camera/lighting, `Pause` screen (`Esc` or button), `Chess Clock`, `Pass Turn · Clock`, `Undo`, `Restart`, and `Guide` drawer.

## 4. Git Workflow (`develop`), Versioning & PR Checklist
- **Branch Model**:
  - `main`: production-ready releases only (tagged with Semantic Versioning `v0.x.y`).
  - `develop`: integration branch where completed `feat/*`, `fix/*`, and `docs/*` branches merge via PR.
  - Current active branch: `fix/bot-turn-and-hud-guide` (ready to commit, PR into `develop`, and verify).
- **Versioning & Commits**:
  - Use Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`) with clear scope.
  - Bump minor (`0.x.0`) on feature milestones (Tasks 1–4) and patch (`0.x.y`) on bug fixes.
- **Safety**: Never force-push or rewrite shared history (`main` / `develop`).
- **Pre-PR Checklist**:
  1. Run `cd frontend && npx tsc --noEmit`, `cd frontend && npm run build`, and `dotnet build backend/ChessApi.csproj --no-restore` (when backend files changed).
  2. Update `docs/engineering-log.md` with changes, asset maps, and verification results.
  3. Stage intentionally (`git status --short`), commit on the feature branch, and open PR into `develop`.

## 5. Error Reporting & Documentation Protocol
1. Reproduce or capture the exact command/build error before editing.
2. Fix the root cause at the narrowest layer.
3. Re-run the failing gate until it passes.
4. Record any bug found, fix applied, and verification result in `docs/engineering-log.md`.
