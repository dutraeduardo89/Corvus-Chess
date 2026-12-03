using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;
using ChessApi.Domain;

namespace ChessApi.Application.Games.Commands;

public sealed record CreateGameCommand(
    string? Side = null,
    int? ClockMinutes = null) : IRequest<GameDto>;

public sealed class CreateGameCommandHandler(IGameRepository repository)
    : IRequestHandler<CreateGameCommand, GameDto>
{
    public async Task<GameDto> Handle(CreateGameCommand request, CancellationToken cancellationToken = default)
    {
        var sidePreference = SidePreferenceParser.Parse(request.Side);
        var clockMinutes = request.ClockMinutes ?? ClockSettings.DefaultMinutes;
        var game = Game.Create(sidePreference, clockMinutes);
        await repository.AddAsync(game, cancellationToken);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}
