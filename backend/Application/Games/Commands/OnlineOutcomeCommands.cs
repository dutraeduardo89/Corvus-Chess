using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Games.Commands;

public sealed record ResignGameCommand(int Id) : IRequest<GameDto?>;

public sealed class ResignGameCommandHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<ResignGameCommand, GameDto?>
{
    public async Task<GameDto?> Handle(ResignGameCommand request, CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null)
            throw new UnauthorizedAccessException("Authentication required.");

        var game = await repository.GetByIdWithMovesAsync(request.Id, cancellationToken);
        if (game is null) return null;

        game.Resign(currentUser.UserId.Value);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}

public sealed record DrawGameCommand(int Id) : IRequest<GameDto?>;

public sealed class DrawGameCommandHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<DrawGameCommand, GameDto?>
{
    public async Task<GameDto?> Handle(DrawGameCommand request, CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null)
            throw new UnauthorizedAccessException("Authentication required.");

        var game = await repository.GetByIdWithMovesAsync(request.Id, cancellationToken);
        if (game is null) return null;

        game.AcceptDraw(currentUser.UserId.Value);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(game);
    }
}

public sealed record RematchGameCommand(int Id) : IRequest<GameDto?>;

public sealed class RematchGameCommandHandler(
    IGameRepository repository,
    ICurrentUserService currentUser)
    : IRequestHandler<RematchGameCommand, GameDto?>
{
    public async Task<GameDto?> Handle(RematchGameCommand request, CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null)
            throw new UnauthorizedAccessException("Authentication required.");

        var game = await repository.GetByIdWithMovesAsync(request.Id, cancellationToken);
        if (game is null) return null;

        var newCode = game.RoomCode is not null ? $"CRV-{Random.Shared.Next(1000, 9999)}" : null;
        var rematch = game.CreateRematch(currentUser.UserId.Value, newCode);
        await repository.AddAsync(rematch, cancellationToken);
        await repository.SaveChangesAsync(cancellationToken);
        return GameDto.FromDomain(rematch);
    }
}
