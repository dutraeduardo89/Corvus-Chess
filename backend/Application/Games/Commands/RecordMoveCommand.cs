using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Games.Commands;

public sealed record RecordMoveCommand(
    int Id,
    string From,
    string To,
    string ResultingFen,
    string? Notation = null,
    string? NextStatus = null) : IRequest<GameDto?>;

public sealed class RecordMoveCommandHandler(IGameRepository repository)
    : IRequestHandler<RecordMoveCommand, GameDto?>
{
    public async Task<GameDto?> Handle(RecordMoveCommand request, CancellationToken cancellationToken = default)
    {
        var game = await repository.GetByIdAsync(request.Id, cancellationToken);
        if (game is null) return null;

        game.RecordMove(request.From, request.To, request.ResultingFen, request.Notation, request.NextStatus);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}
