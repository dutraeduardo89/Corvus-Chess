using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;
using ChessApi.Domain;

namespace ChessApi.Application.Games.Commands;

public sealed record UpdateGameStateCommand(
    int Id,
    string Fen,
    string Status,
    int? ExpectedVersion = null) : IRequest<GameDto?>;

public sealed class UpdateGameStateCommandHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<UpdateGameStateCommand, GameDto?>
{
    public async Task<GameDto?> Handle(UpdateGameStateCommand request, CancellationToken cancellationToken = default)
    {
        var game = await repository.GetByIdWithMovesAsync(request.Id, cancellationToken);
        if (game is null) return null;

        if (request.ExpectedVersion is not null && game.ConcurrencyVersion != request.ExpectedVersion.Value)
            throw new ConcurrencyConflictException(
                $"Stale match version: expected {request.ExpectedVersion.Value}, current {game.ConcurrencyVersion}.");

        game.ApplyState(request.Fen, request.Status, currentUser.UserId);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}
