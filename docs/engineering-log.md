# Corvus Chess — Engineering Log

Living record of tasks, architectural decisions, bugs found/fixed, and verification results.

## Entry Template
```markdown
### [YYYY-MM-DD] Task X — <Short Title>
- **Summary**: What was created or changed.
- **Architectural Decisions**: References to ADRs/SDD if applicable.
- **Bugs Found & Fixed**: Root cause and fix (or `None`).
- **Verification**: Exact commands run and observed results.
- **Commit / PR**: Hash or checklist status.
```

---

### [2026-12-03] Tasks 3 & 4 — Auth, Preferences Sync, Concurrency, SignalR Multiplayer & RLS (`feat/backend-persistence-and-online-multiplayer`)
- **Summary**:
  - **Task 3**: Added `User`, `UserPreferences`, `MoveRecord`, `GameMode`, `ConcurrencyVersion` (`409 Conflict`), PBKDF2 hashing, HMAC-SHA256 JWT Bearer auth (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/profile/preferences`), EF Core migration `Task3And4AuthRoomsMovesConcurrency` applied to MySQL, and wired `/auth` and `/settings` with Guest fallback.
  - **Task 4**: Added SignalR `/hubs/chess` (`ChessHub`), room endpoints (`/api/rooms`, `/api/rooms/{roomCode}/join`, `resign`, `draw`, `rematch`), server-authoritative clock deduction, EF Core global query filter RLS on `UserPreferences`, and participant/turn enforcement on `Online` matches; wired `/hub` and `ChessBoard3D.tsx` via `@microsoft/signalr`.
- **Verification**: `dotnet build backend/ChessApi.csproj --no-restore`, `cd frontend && npx tsc --noEmit`, `cd frontend && npm run build` (0 errors).

### [2026-12-03] `/play`, `/auth`, `/settings` Refinements & Backend Side/Clock DDD Invariants
- **Summary**:
  - Refined `/play` (`ChessBoard3D.tsx`): `Playing vs Computer` HUD, grouped `Undo`/`Pause`/`Restart`, `?` guide icon button, larger board with tighter spacing, stacked Black-over-White `Club Clock` with larger digits, and clean `Moves` panel (`Moves will appear here.`).
  - Refined `/auth` (`auth/page.tsx`): `#17130F`/`#EADDBE`/`#F4EBD6`/`#BBA77F`/`#211A14`/`#281E15`/`#A48753` palette, `PLAYER ACCESS` header, `Welcome Back, Player`, show/hide password toggle, `Enter the Club` / `Join the Club` / `Play as Guest`.
  - Refined `/settings` (`settings/page.tsx`, `preferences.ts`): left indicator bar, `Player Identity`, `Default Bot Difficulty`, `Show Board Coordinates`, softer shadow, no internal task labels.
  - Extended Backend DDD (`SidePreference.cs`, `ClockSettings.cs`, `Game.cs`, `CreateGameCommand.cs`, `GameDto.cs`, `GameEndpoints.cs`) to enforce side (`White`/`Black`/`Random`) and clock (`1..60` min) invariants.
- **Verification**: `cd frontend && npx tsc --noEmit`, `cd frontend && npm run build`, `dotnet build backend/ChessApi.csproj --no-restore` (0 errors).

### [2026-12-03] Anti-Slop Hub Polish, Side (`White`/`Black`/`Random`) & Clock Pre-Match Setup
- **Summary**:
  - Removed `CORVUS CHESS` title from `/hub` top bar and softened borders/shadows to restrained vintage hairlines.
  - Added pre-match **Side** (`White`, `Black`, `Random`) for Bot matches and **Clock** (`Default`, `3m`, `5m`, `10m`, `15m`, `Custom`) across Bot, 1v1, and Online room flows, passed cleanly through `LoadingScreen` into `/play`.
  - Updated `frontend/src/app/play/page.tsx` and `frontend/src/components/ChessBoard3D.tsx` to support playing as either `White` or `Black` vs Bot (auto-flipping board orientation when playing Black, running bot turns on `botColor`, and displaying `(You)` / `(Bot)` on the `Club Clock`).
  - Documented anti-AI-slop rules and pre-match side/clock config in `docs/sdd/corvus-chess-sdd.md`.
- **Verification**: `cd frontend && npx tsc --noEmit`, `cd frontend && npm run build`, and `dotnet build backend/ChessApi.csproj --no-restore` (0 errors).

### [2026-12-03] Hub Header Fix, 1930s SVG Pieces/Board, Gloved Hand & `develop` Git Workflow
- **Summary**:
  - Updated `frontend/src/app/hub/page.tsx`: removed the boxed header logo emblem, moved **Settings** to the left side alongside `← Start` and `Corvus Chess`, and simplified header borders to vintage sepia hairlines.
  - Created `frontend/src/components/VintagePieceSvg.tsx`: custom 1930s woodcut/india-ink SVG Staunton pieces (`#f5ebd2` ivory White, `#231a14` espresso Black with `#d8c59e` engraving).
  - Upgraded `frontend/src/components/ChessBoard3D.tsx`: aged parchment/sepia-walnut gradient squares, `VintagePieceSvg` on board and promotion modal, twin-face `Club Clock` with `Hit Clock · Pass Turn` button, and a non-blocking 1930s white-gloved hand SVG move animation (`pointer-events-none`).
  - Documented `develop` + feature-branch + SemVer + PR workflow in `docs/harness.md`.
- **Git Branch Status**: Working on `fix/bot-turn-and-hud-guide`, ready to test, commit, and open PR into `develop`.
- **Verification**: `cd frontend && npx tsc --noEmit` and `cd frontend && npm run build` (0 errors).

### [2026-12-02] UI Cleanup, New Downloads Assets & Vintage 2D Board Shift
- **Summary**:
  - Copied newly saved assets from `/home/desenvolvedor/Downloads` into `frontend/public/assets/corvus/`:
    - `1v1-icon.jpg` → `/assets/corvus/1v1-icon.jpg`
    - `club-room.jpg` → `/assets/corvus/club-room.jpg`
    - `illustrated-ledger.jpg` → `/assets/corvus/illustrated-ledger.jpg`
  - Wired `club-room.jpg` (Online Multiplayer) and `illustrated-ledger.jpg` (Pieces & Tactical Guide) in `frontend/src/app/hub/page.tsx`.
  - Cleaned up `/` (`page.tsx`) by removing the top bar and corner logo, placing **Enter Hub**, **Sign In**, and **Settings** cleanly in the lower area, and standardized branding to **Corvus Chess**.
  - Cleaned up `/auth` (`auth/page.tsx`) by removing the corner logo, clunky copy, and heavy double borders.
  - Replaced the clashing 3D Three.js board in `frontend/src/components/ChessBoard3D.tsx` with a cohesive 1930s vintage 2D hand-drawn parchment-and-walnut board (`#e9dab8` / `#7a6244`) while preserving `ChessBoard3DProps` and all game, clock, bot, free-practice, pause, and guide features.
  - Documented Git branch/PR workflow in `docs/harness.md` (current branch: `fix/bot-turn-and-hud-guide`).
- **Verification**: `cd frontend && npx tsc --noEmit` and `cd frontend && npm run build` (0 errors).

### [2026-12-02] Fix — `LoadingScreen` ARIA Attribute & 1930s Vintage Club Alignment
- **Summary**:
  - Removed invalid `aria-valuemax-text` from `role="progressbar"` in `frontend/src/components/LoadingScreen.tsx` (kept `aria-label`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow`).
  - Added `Playfair_Display` (`--font-vintage-serif`) in `frontend/src/app/layout.tsx` and `frontend/src/app/globals.css`.
  - Realigned `/`, `/hub`, `/auth`, `/settings`, and `LoadingScreen.tsx` to a cohesive 1930s printed parchment & india-ink club aesthetic (`#efe3c6`, `#1a1410`, `#c99642`, sharp `border-2 border-[#1a1410]` + offset ink shadows), preserving `ChessBoard3D.tsx` 3D scene/camera/lighting/materials intact.
- **Bugs Found & Fixed**:
  - React/DOM warning from invalid `aria-valuemax-text` attribute on `LoadingScreen.tsx` progressbar `<div>`; removed attribute.
- **Verification**: `cd frontend && npx tsc --noEmit` and `cd frontend && npm run build` (0 errors).

### [2026-12-02] Fix — Loading Screen Freeze, Contrast/Logo Visibility & Parchment Auth/Settings
- **Summary**:
  - Fixed critical loading-screen freeze when navigating back from `/play` to `/hub` or `/`.
  - Upgraded contrast on `/` and `/hub` with solid dark espresso plaques (`#1a1410`), parchment medallion backing (`#efe3c6`) for `corvus-logo.png`, and vintage-editorial controls.
  - Rebuilt `/auth` as a split illustrated/parchment login & registration screen (with `Forgot password?` and `Continue Offline as Guest`) and `/settings` as a vintage parchment console with left section navigation (`Account & Profile`, `General & Match`, `Accessibility`, `Advanced`).
- **Bugs Found & Fixed**:
  - **Loading Screen Freeze**: `frontend/next.config.ts` has `cacheComponents: true`, which preserves React component state via `<Activity>` / Router Cache across navigations; `enteringHub` / `loadingTarget` stayed truthy when returning via `← Hub`, `Exit to Hub`, or browser Back. Fixed by managing navigation timers inside `useEffect` with cleanup resets (`setEnteringHub(false)` / `setLoadingTarget(null)`), safety auto-reset, and `usePathname` + `pageshow` state resets.
- **Verification**: `cd frontend && npx tsc --noEmit` and `cd frontend && npm run build` (0 errors).

### [2026-12-02] Task 1b — Artwork-Derived Palette & Start (`/`) → Xbox-Style Hub (`/hub`) → Play (`/play`) Flow
- **Summary**:
  - Sampled vintage sepia/espresso/parchment/gold palette directly from `frontend/public/assets/corvus/*` and defined `--corvus-*` CSS variables and `@theme inline` tokens in `frontend/src/app/globals.css`.
  - Split entry flow into full-bleed **Start Screen** (`frontend/src/app/page.tsx`, `/`) and **Xbox-Style Full-Bleed Hub** (`frontend/src/app/hub/page.tsx`, `/hub`) with keyboard-navigable mode rail and dynamic background showcase.
  - Upgraded `frontend/src/components/LoadingScreen.tsx` with `loading-screen.jpg`, Corvus crest, and determinate progress bar (`role="progressbar"`).
  - Restyled `/auth`, `/settings` (with `soundEffects` toggle), `ChessGuideDrawer.tsx`, and `ChessBoard3D.tsx` HUD/Pause Screen (`← Hub` / `Exit to Hub` → `/hub`) with the artwork-derived tokens while keeping the 3D scene/camera/lighting/materials intact.
- **Verification**: `cd frontend && npx tsc --noEmit` and `cd frontend && npm run build` (0 errors; `/`, `/hub`, `/play`, `/auth`, `/settings` prerendered).

### [2026-12-02] Task 1 — English-First UI, Downloads Assets, Core Screens & Task 0→4 Docs Alignment
- **Summary**:
  - Imported 6 Corvus assets from `/home/desenvolvedor/Downloads` into `frontend/public/assets/corvus/`:
    - `corvus-logo.png` → `/assets/corvus/corvus-logo.png`
    - `start-screen.jpg` → `/assets/corvus/start-screen.jpg`
    - `loading-screen.jpg` → `/assets/corvus/loading-screen.jpg`
    - `vs-bot-icon.jpg` → `/assets/corvus/vs-bot-icon.jpg`
    - `1v1-icon.jpg` → `/assets/corvus/1v1-icon.jpg`
    - `training-icon.jpg` → `/assets/corvus/training-icon.jpg`
  - Created `frontend/src/lib/preferences.ts` (`localStorage` preferences & accessibility settings) and `frontend/src/components/LoadingScreen.tsx`.
  - Built English-first Hub (`frontend/src/app/page.tsx`) with Offline/Online toggle and Online room shell, Auth (`frontend/src/app/auth/page.tsx`), Settings (`frontend/src/app/settings/page.tsx`), and updated `/play` (`frontend/src/app/play/page.tsx`), `ChessGuideDrawer.tsx`, and `ChessBoard3D.tsx` (English HUD, Pause Screen on `Esc`/button, preferences integration, Online/Offline badge).
  - Updated `docs/sdd/corvus-chess-sdd.md` (with Task 0→4 tracker), `docs/adr/ADR-003-backend-clean-arch-ddd-cqrs-rls.md` (Task 3 concurrency & RLS blueprint), and `docs/harness.md`.
- **Bugs Found & Fixed**: None; 3D scene/camera/materials/lighting in `ChessBoard3D.tsx` kept untouched.
- **Verification**: `cd frontend && npx tsc --noEmit` and `cd frontend && npm run build` (recorded below).

### [2026-12-02] Task 0 — Foundation, ADR/SDD Docs, Harness & Workflow
- **Summary**: Created `docs/adr/` (ADR-001, ADR-002, ADR-003), `docs/sdd/corvus-chess-sdd.md`, `docs/harness.md`, `docs/engineering-log.md`, root `AGENTS.md`, and aligned `frontend/AGENTS.md`. Inspected `frontend/public/` and standardized `frontend/public/assets/corvus/` for Corvus artwork.
- **Architectural Decisions**: ADR-001 (visual identity & 3D invariant), ADR-002 (offline-first & online expansion), ADR-003 (Clean Architecture + DDD + CQRS/Mediator + RLS roadmap).
- **Bugs Found & Fixed**: None.
- **Verification**: `cd frontend && npx tsc --noEmit` (0 errors).

### [2026-12-02] Bloco A (Tasks 1 + 2) — Editorial HUD, Clock, Hand Animation & Backend Clean Architecture
- **Summary**: Redesigned `ChessBoard3D.tsx` HUD and history to editorial charcoal/amber/ivory style, added 5-min chess clocks with `Passar turno · Relógio`, added non-blocking 3D-projected hand move animation, and restructured `backend/` into `Domain`, `Application` (CQRS/Mediator), `Infrastructure` (EF Core/MySQL), and `Api`.
- **Bugs Found & Fixed**: None; 3D scene/camera/materials/lighting kept untouched.
- **Verification**: `cd frontend && npx tsc --noEmit` (0 errors); `dotnet build backend/ChessApi.csproj --no-restore` (0 warnings, 0 errors).

### [2026-12-02] Hub/Play Route Split
- **Summary**: Split app into Central Hub (`frontend/src/app/page.tsx`) and Match View (`frontend/src/app/play/page.tsx` with `Suspense`), simplifying `ChessBoard3D.tsx` top HUD.
- **Bugs Found & Fixed**: `next/font/google` requires network access outside the sandbox during `npm run build`; verified build cleanly.
- **Verification**: `cd frontend && npx tsc --noEmit` (0 errors); `cd frontend && npm run build` (0 errors, `/` and `/play` prerendered).
