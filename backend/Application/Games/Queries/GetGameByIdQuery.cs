using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Games.Queries;

public sealed record GetGameByIdQuery(int Id) : IRequest<GameDto?>;

public sealed class GetGameByIdQueryHandler(IGameRepository repository)
    : IRequestHandler<GetGameByIdQuery, GameDto?>
{
    public async Task<GameDto?> Handle(GetGameByIdQuery request, CancellationToken cancellationToken = default)
    {
        var game = await repository.GetByIdAsync(request.Id, cancellationToken);
        return game is null ? null : GameDto.FromDomain(game);
    }
}
