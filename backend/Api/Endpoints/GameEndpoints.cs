using ChessApi.Application.Abstractions;
using ChessApi.Application.Games.Commands;
using ChessApi.Application.Games.Queries;
using ChessApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace ChessApi.Api.Endpoints;

public static class GameEndpoints
{
    public static IEndpointRouteBuilder MapGameEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/", () => "Corvus Chess API Running");

        app.MapPost("/games", async (
            CreateGameRequest? input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var game = await mediator.Send(
                    new CreateGameCommand(input?.Side, input?.ClockMinutes, input?.Mode), ct);
                return Results.Created($"/games/{game.Id}", game);
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        });

        app.MapGet("/games/{id:int}", async (int id, IMediator mediator, CancellationToken ct) =>
        {
            try
            {
                var game = await mediator.Send(new GetGameByIdQuery(id), ct);
                return game is null ? Results.NotFound() : Results.Ok(game);
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Forbid();
            }
        });

        app.MapPut("/games/{id:int}", async (
            int id,
            UpdateGameRequest input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var updated = await mediator.Send(
                    new UpdateGameStateCommand(id, input.Fen, input.Status, input.ExpectedVersion), ct);
                return updated is null ? Results.NotFound() : Results.Ok(updated);
            }
            catch (ConcurrencyConflictException ex)
            {
                return Results.Conflict(new { error = ex.Message });
            }
            catch (DbUpdateConcurrencyException)
            {
                return Results.Conflict(new { error = "Concurrent update conflict. Refresh match state." });
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Forbid();
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        });

        app.MapPost("/games/{id:int}/moves", async (
            int id,
            RecordMoveRequest input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var updated = await mediator.Send(
                    new RecordMoveCommand(
                        id,
                        input.From,
                        input.To,
                        input.ResultingFen,
                        input.Notation,
                        input.NextStatus,
                        input.ExpectedVersion),
                    ct);
                return updated is null ? Results.NotFound() : Results.Ok(updated);
            }
            catch (ConcurrencyConflictException ex)
            {
                return Results.Conflict(new { error = ex.Message });
            }
            catch (DbUpdateConcurrencyException)
            {
                return Results.Conflict(new { error = "Concurrent move conflict. Refresh match state." });
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Forbid();
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        });

        app.MapPost("/api/rooms", async (
            CreateRoomRequest? input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var room = await mediator.Send(
                    new CreateOnlineRoomCommand(input?.RoomCode, input?.Side, input?.ClockMinutes), ct);
                return Results.Created($"/games/{room.Id}", room);
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Unauthorized();
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        }).RequireAuthorization();

        app.MapPost("/api/rooms/{roomCode}/join", async (
            string roomCode,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var room = await mediator.Send(new JoinOnlineRoomCommand(roomCode), ct);
                return room is null ? Results.NotFound(new { error = "Room not found." }) : Results.Ok(room);
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Unauthorized();
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        }).RequireAuthorization();

        app.MapPost("/games/{id:int}/resign", async (int id, IMediator mediator, CancellationToken ct) =>
        {
            try
            {
                var updated = await mediator.Send(new ResignGameCommand(id), ct);
                return updated is null ? Results.NotFound() : Results.Ok(updated);
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Forbid();
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        }).RequireAuthorization();

        app.MapPost("/games/{id:int}/draw", async (int id, IMediator mediator, CancellationToken ct) =>
        {
            try
            {
                var updated = await mediator.Send(new DrawGameCommand(id), ct);
                return updated is null ? Results.NotFound() : Results.Ok(updated);
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Forbid();
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        }).RequireAuthorization();

        app.MapPost("/games/{id:int}/rematch", async (int id, IMediator mediator, CancellationToken ct) =>
        {
            try
            {
                var rematch = await mediator.Send(new RematchGameCommand(id), ct);
                return rematch is null ? Results.NotFound() : Results.Created($"/games/{rematch.Id}", rematch);
            }
            catch (UnauthorizedAccessException)
            {
                return Results.Forbid();
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        }).RequireAuthorization();

        return app;
    }

    public sealed record CreateGameRequest(string? Side = null, int? ClockMinutes = null, string? Mode = null);

    public sealed record CreateRoomRequest(string? RoomCode = null, string? Side = null, int? ClockMinutes = null);

    public sealed record UpdateGameRequest(string Fen, string Status, int? ExpectedVersion = null);

    public sealed record RecordMoveRequest(
        string From,
        string To,
        string ResultingFen,
        string? Notation = null,
        string? NextStatus = null,
        int? ExpectedVersion = null);
}
