# Corvus Chess — Software Design Document (SDD)

## 1. Overview & Anti-AI-Slop Conventions
Corvus Chess is an **English-first**, 1930s vintage club chess platform built with:
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `chess.js`, hand-inked SVG pieces.
- **Backend**: .NET 9 Minimal API structured with Clean Architecture (`Domain`, `Application`, `Infrastructure`, `Api`), Rich DDD aggregates, in-process CQRS/Mediator, and EF Core + Pomelo MySQL.

### Anti-AI-Slop & Editorial Rules
- Vintage/Victorian club restraint: aged parchment (`#efe3c6`), india ink (`#1a1410`), sepia walnut (`#473626`), antique gold (`#c99642`).
- Minimal borders, shadows, and gradients; zero SaaS/dashboard card clutter; board is protagonist; every control is functional.

### Color & Token Standards (Sampled from Corvus Artwork — `globals.css`)
- Deep espresso ink: `--corvus-ink` (`#140f0b`)
- Warm walnut & mahogany surfaces: `--corvus-walnut` (`#1f1711`), `--corvus-mahogany` (`#2c2016`)
- Warm sepia hairline borders: `--corvus-border` (`#473626`)
- Warm parchment & aged cream text: `--corvus-parchment` (`#efe3c6`), `--corvus-cream` (`#d8c59e`), `--corvus-muted` (`#a48e6c`)
- Antique gold & bright brass accents: `--corvus-gold` (`#c99642`), `--corvus-gold-bright` (`#e2b45d`) (focus rings, active turns, primary CTAs).
- 3D viewport background remains untouched (`#12151a` in `ChessBoard3D.tsx`).

### Folder Organization & Contributing
- `frontend/src/app/`: App Router pages (`/` Start Screen, `/hub` Xbox-style Central Hub, `/play`, `/auth`, `/settings`).
- `frontend/src/components/`: 3D board (`ChessBoard3D.tsx`), guide drawer (`ChessGuideDrawer.tsx`), `LoadingScreen.tsx`, `chessModes.ts`.
- `frontend/src/lib/`: Client preferences & local storage (`preferences.ts`).
- `frontend/public/assets/corvus/`: Branded Corvus artwork served at `/assets/corvus/<file>`.
- `backend/`: `Domain/`, `Application/`, `Infrastructure/`, `Api/`, `Migrations/`.
- **Contribution rule**: Follow `AGENTS.md` task precedence (`Task 0 → Task 1 → Task 2 → Task 3 → Task 4`), keep `ChessBoard3D.tsx` 3D scene/camera/materials/lighting intact, and update `docs/engineering-log.md` on every task.

## 2. Core Screens & Navigation Flow

| Screen | Route / Component | Purpose & Status |
|---|---|---|
| **Start Screen** | `frontend/src/app/page.tsx` (`/`) | **Implemented.** Clean full-bleed `start-screen.jpg` with lower-docked **Enter Hub**, **Sign In**, and **Settings** triggers (no top bar or corner logo clutter). |
| **Central Hub (Xbox-Style)** | `frontend/src/app/hub/page.tsx` (`/hub`) | **Implemented.** Compact top bar (`← Start`, `Settings`, `Offline`/`Online`, `Sign In`), full-bleed dynamic artwork switcher, Bot difficulty + Side (`White`/`Black`/`Random`) + Clock (`Default`, `3m`–`15m`, `Custom`), Online room shell, and Guide trigger. |
| **Loading Screen** | `frontend/src/components/LoadingScreen.tsx` | **Implemented.** Full-bleed `loading-screen.jpg`, Corvus crest, and determinate progress bar (`role="progressbar"`) used when entering `/hub`, launching modes, and in `/play` `Suspense` fallback. |
| **Auth Screen** | `frontend/src/app/auth/page.tsx` (`/auth`) | **Implemented.** `PLAYER ACCESS` header, `Welcome Back, Player` / `Join Corvus Chess`, `Sign In` / `Create Account` tabs, show/hide password toggle, `Enter the Club` / `Join the Club` / `Play as Guest` / `Forgot your password?`. |
| **Settings Screen** | `frontend/src/app/settings/page.tsx` (`/settings`) | **Implemented.** 4-section parchment console (`Account & Profile`, `General & Match`, `Accessibility`, `Advanced`) with `Player Identity`, `Default Bot Difficulty`, `Show Board Coordinates`, `Clock`, `Audio`, and `Reduced Motion`. |
| **Board / Match View + Pause** | `frontend/src/app/play/page.tsx` + `ChessBoard3D.tsx` | **Implemented.** `Playing vs Computer` HUD with `Undo`/`Pause`/`Restart` group + `?` guide button, larger 1930s 2D board, stacked Black-over-White `Club Clock`, `Moves` panel (`1. e4 e5`), gloved-hand animation, and Pause modal. |

## 3. Task & Checklist Tracker (`Task 0 → Task 4`)

- **Task 0 — Foundation, ADR/SDD, Harness & Governance**
  - [x] `docs/adr/` (ADR-001, ADR-002, ADR-003)
  - [x] `docs/sdd/corvus-chess-sdd.md`, `docs/harness.md`, `docs/engineering-log.md`
  - [x] Root `AGENTS.md` and `frontend/AGENTS.md` alignment
- **Task 1 — English-First Core UX, Assets, Hub, Auth, Settings, Loading & Pause**
  - [x] Import Corvus artwork from Downloads to `frontend/public/assets/corvus/`
  - [x] English-first UI across Hub, Play HUD, Guide Drawer, Auth, Settings, Loading, and Pause
  - [x] Offline/Online mode toggle + Online room code lobby shell
  - [x] Accessibility preferences (`High Contrast`, `Reduced Motion`, `ARIA Announcements`) wired to `ChessBoard3D`
- **Task 2 — Backend Clean Architecture, Rich DDD & CQRS/Mediator**
  - [x] `Domain` (`Game`, `ChessMove`, `GameStatus`, `TurnColor`, `DomainException`)
  - [x] `Application` (`IMediator`, Commands & Queries, `IGameRepository`, `GameDto`)
  - [x] `Infrastructure` (`ChessDbContext`, `EfGameRepository`) & `Api` (`GameEndpoints`)
- **Task 3 — Auth, User Profiles, Server Persistence & Concurrency**
  - [x] JWT Bearer authentication (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) & Guest-to-Account preferences import
  - [x] `Users`, `UserPreferences`, and `Moves` tables persisted in MySQL via EF Core migration `Task3And4AuthRoomsMovesConcurrency`
  - [x] Optimistic concurrency (`ConcurrencyVersion`) returning `409 Conflict` on stale/duplicate move submissions
- **Task 4 — Online Multiplayer, Real-Time Sync & Row-Level Security (RLS)**
  - [x] SignalR `/hubs/chess` (`JoinMatchGroup`, `SubmitMove`, `Resign`, `OfferDraw`, `AcceptDraw`, `RequestRematch`) + `POST /api/rooms` & `POST /api/rooms/{code}/join`
  - [x] Server-authoritative chess clock deduction & turn ownership enforcement per move
  - [x] EF Core global query filter RLS on `UserPreferences` + `EnsureParticipant` authorization on `Online` matches
