# ADR-001: Visual Identity, Accessibility & 3D Scene Invariant

- **Status**: Accepted
- **Date**: 2026-12-02

## Context
Corvus Chess needs a cohesive, sober chess-platform identity inspired by the vintage/editorial Corvus illustration, avoiding generic neon/SaaS pill aesthetics while preserving the existing Three.js 3D board, camera, lighting, and piece materials.

## Decision
1. **Color & Surface Tokens**:
   - **Primary background**: Deep charcoal `#0b0d10` (3D viewport `#12151a`).
   - **Elevated surfaces**: Translucent dark charcoal (`bg-[#0b0d10]/92`, `bg-zinc-950/70`) with hairline borders (`border-zinc-800` / `border-zinc-800/90`).
   - **Primary text / Light accent**: Warm parchment / ivory (`#f3ede0`, `#e8dfc8`, `text-stone-100`).
   - **Secondary text**: Muted zinc (`text-zinc-300`, `text-zinc-400`).
   - **Editorial accent**: Warm amber (`#f59e0b`, `amber-400`, `amber-500`) for active turns, primary actions, checks, and focus rings.
2. **Accessibility Standards**:
   - WCAG AA contrast on all text and interactive controls.
   - Full keyboard navigation with visible `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/90`.
   - Semantic landmarks, `aria-live="polite"` turn/status announcements, `aria-pressed` on mode/level selectors, and `role="dialog"`/`aria-modal="true"` on drawers and modals.
3. **3D Scene Invariant**:
   - `frontend/src/components/ChessBoard3D.tsx` Three.js scene, `PerspectiveCamera`, `OrbitControls`, `RoomEnvironment`, `AmbientLight`, `keyLight`, `rimLight`, sculpted piece geometries, and board/piece materials MUST remain intact unless an explicit ADR authorizes changes.
4. **Asset Placement Convention**:
   - User-provided Corvus illustrations, emblems, and textures belong under `frontend/public/assets/corvus/` (referenced at `/assets/corvus/<filename>`). Do not scatter binary assets inside `frontend/src/`.

## Consequences
- UI surfaces stay restrained and legible over the 3D board.
- Future artwork drops cleanly into `frontend/public/assets/corvus/` without touching runtime logic.
