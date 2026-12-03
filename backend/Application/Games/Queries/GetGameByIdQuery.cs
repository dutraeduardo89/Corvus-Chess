using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Games.Queries;

public sealed record GetGameByIdQuery(int Id) : IRequest<GameDto?>;

public sealed class GetGameByIdQueryHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<GetGameByIdQuery, GameDto?>
{
    public async Task<GameDto?> Handle(GetGameByIdQuery request, CancellationToken cancellationToken = default)
    {
        var game = await repository.GetByIdWithMovesAsync(request.Id, cancellationToken);
        if (game is null) return null;

        game.EnsureParticipant(currentUser.UserId);
        return GameDto.FromDomain(game);
    }
}
