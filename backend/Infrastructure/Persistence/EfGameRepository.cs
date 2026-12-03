using ChessApi.Application.Abstractions;
using ChessApi.Domain;

namespace ChessApi.Infrastructure.Persistence;

public sealed class EfGameRepository(ChessDbContext db) : IGameRepository
{
    public async Task<Game?> GetByIdAsync(int id, CancellationToken cancellationToken = default) =>
        await db.Games.FindAsync([id], cancellationToken);

    public async Task AddAsync(Game game, CancellationToken cancellationToken = default) =>
        await db.Games.AddAsync(game, cancellationToken);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        db.SaveChangesAsync(cancellationToken);
}
