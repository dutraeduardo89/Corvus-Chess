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
