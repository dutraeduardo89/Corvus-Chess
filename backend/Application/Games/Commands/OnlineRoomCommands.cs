using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;
using ChessApi.Domain;

namespace ChessApi.Application.Games.Commands;

public sealed record CreateOnlineRoomCommand(
    string? RoomCode = null,
    string? Side = null,
    int? ClockMinutes = null) : IRequest<GameDto>;

public sealed class CreateOnlineRoomCommandHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<CreateOnlineRoomCommand, GameDto>
{
    public async Task<GameDto> Handle(CreateOnlineRoomCommand request, CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null)
            throw new UnauthorizedAccessException("Sign in to create an online room.");

        var code = string.IsNullOrWhiteSpace(request.RoomCode)
            ? $"CRV-{Random.Shared.Next(1000, 9999)}"
            : request.RoomCode.Trim().ToUpperInvariant();

        var existing = await repository.GetByRoomCodeAsync(code, cancellationToken);
        if (existing is not null && !existing.IsFinished)
            throw new DomainException($"Room '{code}' already exists.");

        var side = SidePreferenceParser.Parse(request.Side);
        var clockMinutes = request.ClockMinutes ?? ClockSettings.DefaultMinutes;
        var game = Game.Create(side, clockMinutes, GameMode.Online, currentUser.UserId, code);

        await repository.AddAsync(game, cancellationToken);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}

public sealed record JoinOnlineRoomCommand(string RoomCode) : IRequest<GameDto?>;

public sealed class JoinOnlineRoomCommandHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<JoinOnlineRoomCommand, GameDto?>
{
    public async Task<GameDto?> Handle(JoinOnlineRoomCommand request, CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null)
            throw new UnauthorizedAccessException("Sign in to join an online room.");

        var code = (request.RoomCode ?? string.Empty).Trim().ToUpperInvariant();
        var game = await repository.GetByRoomCodeAsync(code, cancellationToken);
        if (game is null) return null;

        game.JoinOnline(currentUser.UserId.Value);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}
