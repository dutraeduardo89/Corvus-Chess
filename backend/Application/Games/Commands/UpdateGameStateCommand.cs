using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Games.Commands;

public sealed record UpdateGameStateCommand(int Id, string Fen, string Status) : IRequest<GameDto?>;

public sealed class UpdateGameStateCommandHandler(IGameRepository repository)
    : IRequestHandler<UpdateGameStateCommand, GameDto?>
{
    public async Task<GameDto?> Handle(UpdateGameStateCommand request, CancellationToken cancellationToken = default)
    {
        var game = await repository.GetByIdAsync(request.Id, cancellationToken);
        if (game is null) return null;

        game.ApplyState(request.Fen, request.Status);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}
