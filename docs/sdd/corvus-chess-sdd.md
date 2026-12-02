# Corvus Chess — Software Design Document (SDD)

## 1. Overview
Corvus Chess is a 3D editorial chess platform built with **Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS v4, Three.js, chess.js)** and a **.NET 9 Minimal API (Clean Architecture + DDD + CQRS/Mediator + EF Core/MySQL)**.

## 2. Core Screens & Navigation Flow

| Screen | Route / Component | Purpose & Status |
|---|---|---|
| **Splash / Start** | Planned (`/splash` or Hub intro) | Branded Corvus entrance with emblem & quick resume/start action. |
| **Central Hub** | `frontend/src/app/page.tsx` (`/`) | **Implemented.** Minimalist dark (`#0b0d10`) hub with Corvus SVG emblem, Bot level selector (`Fácil`, `Médio`, `Tático`), `1v1 Local`, `Treino Livre`, and `Guia de Peças & Tática`. |
| **Loading Screen** | `Suspense` fallback in `/play` | **Implemented (minimal).** Displays loading state while `useSearchParams` and WebGL initialize. Expandable to branded asset preloader. |
| **Board / Match View** | `frontend/src/app/play/page.tsx` + `ChessBoard3D.tsx` | **Implemented.** Fullscreen 3D board, editorial top HUD (`← Menu`, mode badge, turn/status, `Voltar Lance`, `Reiniciar`, `Guia`), chess clock, move history panel, promotion modal, and guide drawer. |
| **Pause Screen** | Planned (Match overlay) | Modal/overlay pausing local clock & input with Resume, Restart, Settings, and Exit to Hub. |
| **Auth Screen** | Planned (`/auth`) | Sign-in / registration / guest mode for online matchmaking and persisted player profiles. |
| **Settings Screen** | Planned (`/settings`) | Accessibility (reduced motion, high contrast, keyboard hints, sound volume), user profile, and default clock/board preferences. |

## 3. Game Modes
- **Offline Bot (`mode=bot&level=easy|medium|tactical`)**: Human plays White; local heuristic bot plays Black after a short thinking delay.
- **1v1 Local (`mode=pvp`)**: Pass-and-play on the same screen enforcing official chess rules.
- **Treino Livre (`mode=free`)**: Unrestricted piece movement (`movePieceFreely`) with undo snapshots for study.
- **Online Multiplayer (Roadmap)**: Room-based matchmaking with server-authoritative move validation (`POST /games/{id}/moves`) and real-time sync.

## 4. Match Mechanics
- **Chess Clock & Turn Button**:
  - 5-minute (`05:00`) countdown per side in turn-based modes (`bot`, `pvp`), `tabular-nums`, low-time amber warning (`< 30s`), and automatic timeout adjudication.
  - Accessible `Passar turno · Relógio` control (`aria-label`, disabled during check, promotion, bot thinking, or game over).
- **3D Hand / Pointer Move Animation**:
  - Read-only 3D-to-2D projection (`projectSquareRef`) maps source/target squares to viewport coordinates without altering the Three.js scene/camera.
  - Renders a `pointer-events-none` dashed trajectory + sliding hand SVG badge (`460ms cubic-bezier(0.22, 1, 0.36, 1)`) so user clicks are never blocked.

## 5. Assets & Directory Layout
- Currently `frontend/public/` contains only Next.js starter SVGs (`next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`).
- Place user-provided Corvus illustrations, emblems, and textures in `frontend/public/assets/corvus/` and reference them via `/assets/corvus/<file>`.
