using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;
using ChessApi.Domain;

namespace ChessApi.Application.Games.Commands;

public sealed record CreateGameCommand : IRequest<GameDto>;

public sealed class CreateGameCommandHandler(IGameRepository repository)
    : IRequestHandler<CreateGameCommand, GameDto>
{
    public async Task<GameDto> Handle(CreateGameCommand request, CancellationToken cancellationToken = default)
    {
        var game = Game.Create();
        await repository.AddAsync(game, cancellationToken);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}
