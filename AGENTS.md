# Corvus Chess — Agent & Engineering Governance

## 1. Task Precedence Order
Always organize foundation and architecture before broad features:
`Task 0 (Foundation, ADR/SDD, Harness)` → `Task 1 (Core UX, Hub, HUD)` → `Task 2 (Backend Clean Arch/DDD/CQRS)` → `Task 3 (Auth, Settings, Pause/Loading Screens)` → `Task 4 (Online Multiplayer, Real-Time Sync, RLS)`.

## 2. Core Engineering Rules
- **Method**: Follow `ponytail` (smallest complete change), `surgical-patch` (narrowest responsible layer), and `verify-and-stop` (run minimal sufficient gates and stop).
- **3D Scene Invariant**: Never alter the Three.js scene, `PerspectiveCamera`, `OrbitControls`, lighting, sculpted piece geometries, or materials in `frontend/src/components/ChessBoard3D.tsx` unless explicitly requested.
- **Asset Placement**: Place user-provided Corvus illustrations, emblems, and textures in `frontend/public/assets/corvus/` (served at `/assets/corvus/<file>`). Keep `frontend/src/` free of binary artwork.
- **Documentation Discipline**: On every task, architectural change, or bug fix, update `docs/engineering-log.md` (and `docs/adr/` or `docs/sdd/` when decisions or screen contracts change).

## 3. Quality Gates (see `docs/harness.md`)
- Frontend typecheck: `cd frontend && npx tsc --noEmit`
- Frontend build: `cd frontend && npm run build`
- Backend build: `dotnet build backend/ChessApi.csproj --no-restore`

## 4. Commits & PR Checklist
- Use concise Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`).
- Before committing or opening a PR:
  - [ ] Relevant quality gates pass with 0 errors.
  - [ ] 3D scene/camera/materials/lighting in `ChessBoard3D.tsx` are intact.
  - [ ] `docs/engineering-log.md` is updated with changes, fixes, and observed verification commands.
  - [ ] Response to user is concise and reports only directly observed files, symbols, and command outputs.
