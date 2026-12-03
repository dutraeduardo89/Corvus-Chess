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

- **Implemented (`Task3And4AuthRoomsMovesConcurrency`)**:
  - `Users`, `UserPreferences`, `Games`, and `Moves` tables in MySQL with `ConcurrencyVersion` concurrency token (`409 Conflict` on stale submissions) and unique/composite indexes (`IX_Users_Email`, `IX_Games_RoomCode`, `IX_Moves_GameId_Ply`, `IX_Games_Mode_Status_CreatedAt`).
  - `CorvusJwtAuthenticationHandler` (Bearer + SignalR `?access_token=`) and `Pbkdf2PasswordHasher`.
  - EF Core global query filter (`HasQueryFilter(p => CurrentUserId == null || p.UserId == CurrentUserId)`) on `UserPreferences`, plus `Game.EnsureParticipant(Guid? userId)` and turn-owner enforcement on `Online` matches.

## Consequences
- Business rules remain testable in `Domain` without a database.
- Existing `POST /games`, `GET /games/{id}`, `PUT /games/{id}` contracts remain intact for offline-first play while Task 3/4 layers on auth, concurrency, and RLS cleanly.
