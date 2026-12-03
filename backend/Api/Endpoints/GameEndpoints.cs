using ChessApi.Application.Abstractions;
using ChessApi.Application.Games.Commands;
using ChessApi.Application.Games.Queries;
using ChessApi.Domain;

namespace ChessApi.Api.Endpoints;

public static class GameEndpoints
{
    public static IEndpointRouteBuilder MapGameEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/", () => "Corvus Chess API Rodando!");

        app.MapPost("/games", async (
            CreateGameRequest? input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var game = await mediator.Send(new CreateGameCommand(input?.Side, input?.ClockMinutes), ct);
                return Results.Created($"/games/{game.Id}", game);
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        });

        app.MapGet("/games/{id:int}", async (int id, IMediator mediator, CancellationToken ct) =>
        {
            var game = await mediator.Send(new GetGameByIdQuery(id), ct);
            return game is null ? Results.NotFound() : Results.Ok(game);
        });

        app.MapPut("/games/{id:int}", async (
            int id,
            UpdateGameRequest input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var updated = await mediator.Send(new UpdateGameStateCommand(id, input.Fen, input.Status), ct);
                return updated is null ? Results.NotFound() : Results.Ok(updated);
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
                    new RecordMoveCommand(id, input.From, input.To, input.ResultingFen, input.Notation, input.NextStatus),
                    ct);
                return updated is null ? Results.NotFound() : Results.Ok(updated);
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        });

        return app;
    }

    public sealed record CreateGameRequest(string? Side = null, int? ClockMinutes = null);

    public sealed record UpdateGameRequest(string Fen, string Status);

    public sealed record RecordMoveRequest(
        string From,
        string To,
        string ResultingFen,
        string? Notation = null,
        string? NextStatus = null);
}
