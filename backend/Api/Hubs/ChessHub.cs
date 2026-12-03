using ChessApi.Application.Abstractions;
using ChessApi.Application.Games.Commands;
using ChessApi.Application.Games.Queries;
using ChessApi.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace ChessApi.Api.Hubs;

[Authorize]
public sealed class ChessHub(IMediator mediator) : Hub
{
    public static string GroupName(int gameId) => $"game-{gameId}";

    public async Task JoinMatchGroup(int gameId)
    {
        var game = await mediator.Send(new GetGameByIdQuery(gameId));
        if (game is null)
            throw new HubException("Match not found.");

        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(gameId));
        await Clients.Group(GroupName(gameId)).SendAsync("GameUpdated", game);
    }

    public async Task SubmitMove(
        int gameId,
        string from,
        string to,
        string resultingFen,
        string? notation,
        string? nextStatus,
        int? expectedVersion)
    {
        try
        {
            var updated = await mediator.Send(
                new RecordMoveCommand(gameId, from, to, resultingFen, notation, nextStatus, expectedVersion));

            if (updated is null)
                throw new HubException("Match not found.");

            await Clients.Group(GroupName(gameId)).SendAsync("GameUpdated", updated);
        }
        catch (ConcurrencyConflictException ex)
        {
            throw new HubException($"CONFLICT: {ex.Message}");
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new HubException("CONFLICT: Concurrent move detected.");
        }
        catch (UnauthorizedAccessException ex)
        {
            throw new HubException($"FORBIDDEN: {ex.Message}");
        }
        catch (DomainException ex)
        {
            throw new HubException(ex.Message);
        }
    }

    public async Task Resign(int gameId)
    {
        var updated = await mediator.Send(new ResignGameCommand(gameId));
        if (updated is not null)
            await Clients.Group(GroupName(gameId)).SendAsync("GameUpdated", updated);
    }

    public async Task OfferDraw(int gameId)
    {
        var game = await mediator.Send(new GetGameByIdQuery(gameId));
        if (game is not null)
            await Clients.OthersInGroup(GroupName(gameId)).SendAsync("DrawOffered", game.Id);
    }

    public async Task AcceptDraw(int gameId)
    {
        var updated = await mediator.Send(new DrawGameCommand(gameId));
        if (updated is not null)
            await Clients.Group(GroupName(gameId)).SendAsync("GameUpdated", updated);
    }

    public async Task RequestRematch(int gameId)
    {
        var rematch = await mediator.Send(new RematchGameCommand(gameId));
        if (rematch is not null)
            await Clients.Group(GroupName(gameId)).SendAsync("RematchCreated", rematch);
    }
}
