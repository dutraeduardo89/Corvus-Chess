# ADR-003: Backend Clean Architecture, Rich DDD, CQRS/Mediator & RLS Roadmap

- **Status**: Accepted (Updated for Task 3 Blueprint)
- **Date**: 2026-12-02

## Context
The backend (`backend/ChessApi.csproj`, .NET 9 + EF Core + Pomelo MySQL) needs clear architectural boundaries to support server-authoritative chess rules, concurrent matches, user authentication, and strict data isolation without external library bloat.

## Decision
1. **Clean Architecture Layers** (`backend/`):
   - `Domain/`: Pure C# entities, value objects, enums, and domain exceptions (`Game`, `ChessMove`, `GameStatus`, `TurnColor`, `DomainException`) with zero EF Core or ASP.NET dependencies.
   - `Application/`: Use-case orchestration via a lightweight in-process `IMediator` (`IRequest<T>`, `IRequestHandler<,>`), separated `Commands/` (`CreateGameCommand`, `UpdateGameStateCommand`, `RecordMoveCommand`) and `Queries/` (`GetGameByIdQuery`), `IGameRepository`, and `GameDto`.
   - `Infrastructure/`: `ChessDbContext` (EF Core/MySQL) and `EfGameRepository`, preserving compatibility with the existing `Games` table.
   - `Api/`: Minimal API endpoint mapping (`GameEndpoints`) translating `DomainException` into `400 Bad Request`.
2. **Rich DDD Invariants**:
   - `Game` encapsulates `Fen`, `Status`, and `Moves`; enforces 6-field FEN validity, active turn alternation on `RecordMove`, and terminal-state guards (`IsFinished`).

## Task 3 & 4 Backend Blueprint (Auth, Multi-Match Concurrency & RLS)
- **Database Best Practices & Concurrency**:
  - Add `RowVersion` (`[Timestamp]` / `IsRowVersion()`) on `Game` to prevent lost updates when two players or concurrent requests submit moves simultaneously (`DbUpdateConcurrencyException` → `409 Conflict`).
  - Persist `ChessMoves` in a dedicated indexed table (`IX_ChessMoves_GameId_Ply`) and add indexes on `Games(Status, CreatedAt)` and `Games(RoomCode)` for fast lobby lookup.
- **Auth & Row-Level Security (RLS)**:
  - Add `WhitePlayerId` and `BlackPlayerId` (nullable for offline/guest matches) on `Game`, plus `Users` / `UserPreferences` tables.
  - Enforce authorization at two layers:
    1. **Application/EF Core**: Global query filters (`HasQueryFilter`) and `ICurrentUserService` checks ensuring only match participants can read private matches or submit moves for their assigned color.
    2. **Database RLS**: Session-scoped player context / MySQL view & policy isolation so direct queries cannot leak private match state across users.

## Consequences
- Business rules remain testable in `Domain` without a database.
- Existing `POST /games`, `GET /games/{id}`, `PUT /games/{id}` contracts remain intact for offline-first play while Task 3/4 layers on auth, concurrency, and RLS cleanly.
