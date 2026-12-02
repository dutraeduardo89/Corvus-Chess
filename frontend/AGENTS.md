<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Corvus Chess Frontend Alignment
- Follow root [AGENTS.md](../AGENTS.md) precedence (`Task 0 → Task 1 → Task 2 → Task 3 → Task 4`), [docs/harness.md](../docs/harness.md), and [docs/adr/ADR-001-visual-identity.md](../docs/adr/ADR-001-visual-identity.md).
- Keep Three.js scene, camera, lighting, and materials in `src/components/ChessBoard3D.tsx` intact.
- Place Corvus artwork/assets in `public/assets/corvus/` and reference them via `/assets/corvus/...`.
