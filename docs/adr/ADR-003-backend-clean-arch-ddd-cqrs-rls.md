# ADR-003: Backend Clean Architecture, Rich DDD, CQRS/Mediator & RLS Roadmap

- **Status**: Accepted
- **Date**: 2026-12-02

## Context
The backend (`backend/ChessApi.csproj`, .NET 9 + EF Core + Pomelo MySQL) started as a flat minimal API. To support server-authoritative move validation, multi-match state, and future user isolation without external library bloat, the backend needs clear boundaries.

## Decision
1. **Clean Architecture Layers** (inside `backend/`):
   - `Domain/`: Pure C# entities, value objects, enums, and domain exceptions (`Game`, `ChessMove`, `GameStatus`, `TurnColor`, `DomainException`) with zero EF Core or ASP.NET dependencies.
   - `Application/`: Use-case orchestration via a lightweight in-process `IMediator` (`IRequest<T>`, `IRequestHandler<,>`), separated `Commands/` and `Queries/`, `IGameRepository`, and `GameDto`.
   - `Infrastructure/`: `ChessDbContext` (EF Core/MySQL) and `EfGameRepository`, preserving compatibility with the existing `Games` table.
   - `Api/`: Minimal API endpoint mapping (`GameEndpoints`) translating `DomainException` into `400 Bad Request`.
2. **Rich DDD Invariants**:
   - `Game` encapsulates `Fen`, `Status`, and `Moves`; enforces 6-field FEN validity, active turn alternation on `RecordMove`, and terminal-state guards (`IsFinished`).
3. **Database & RLS Roadmap**:
   - Current schema stores single-table `Games` (`Id`, `Fen`, `Status`, `CreatedAt`).
   - Next phase (Auth & Online): add `WhitePlayerId`, `BlackPlayerId`, `Visibility`, and persisted `Moves` table; enforce tenant/player isolation via EF Core global query filters and MySQL/DB-level access policies (RLS) so players can only mutate matches they belong to.

## Consequences
- Business rules are testable in `Domain` without a database.
- Existing `POST /games`, `GET /games/{id}`, `PUT /games/{id}` contracts remain intact for the frontend.
