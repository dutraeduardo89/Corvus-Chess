using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Games.Commands;

public sealed record RecordMoveCommand(
    int Id,
    string From,
    string To,
    string ResultingFen,
    string? Notation = null,
    string? NextStatus = null,
    int? ExpectedVersion = null) : IRequest<GameDto?>;

public sealed class RecordMoveCommandHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<RecordMoveCommand, GameDto?>
{
    public async Task<GameDto?> Handle(RecordMoveCommand request, CancellationToken cancellationToken = default)
    {
        var game = await repository.GetByIdWithMovesAsync(request.Id, cancellationToken);
        if (game is null) return null;

        if (request.ExpectedVersion is not null && game.ConcurrencyVersion != request.ExpectedVersion.Value)
            throw new ConcurrencyConflictException(
                $"Stale match version: expected {request.ExpectedVersion.Value}, current {game.ConcurrencyVersion}.");

        game.RecordMove(
            request.From,
            request.To,
            request.ResultingFen,
            request.Notation,
            request.NextStatus,
            currentUser.UserId);

        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}
