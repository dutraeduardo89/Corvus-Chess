using ChessApi.Application.Abstractions;
using ChessApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace ChessApi.Infrastructure.Persistence;

public sealed class EfGameRepository(ChessDbContext db) : IGameRepository
{
    public async Task<Game?> GetByIdAsync(int id, CancellationToken cancellationToken = default) =>
        await db.Games.FindAsync([id], cancellationToken);

    public async Task<Game?> GetByIdWithMovesAsync(int id, CancellationToken cancellationToken = default) =>
        await db.Games
            .Include(g => g.MoveRecords)
            .FirstOrDefaultAsync(g => g.Id == id, cancellationToken);

    public async Task<Game?> GetByRoomCodeAsync(string roomCode, CancellationToken cancellationToken = default) =>
        await db.Games
            .Include(g => g.MoveRecords)
            .FirstOrDefaultAsync(g => g.RoomCode == roomCode, cancellationToken);

    public async Task AddAsync(Game game, CancellationToken cancellationToken = default) =>
        await db.Games.AddAsync(game, cancellationToken);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        db.SaveChangesAsync(cancellationToken);
}

public sealed class EfUserRepository(ChessDbContext db) : IUserRepository
{
    public async Task<User?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        await db.Users
            .Include(u => u.Preferences)
            .FirstOrDefaultAsync(u => u.Id == id, cancellationToken);

    public async Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default) =>
        await db.Users
            .Include(u => u.Preferences)
            .FirstOrDefaultAsync(u => u.Email == email, cancellationToken);

    public async Task<UserPreferences?> GetPreferencesAsync(Guid userId, CancellationToken cancellationToken = default) =>
        await db.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId, cancellationToken);

    public async Task AddAsync(User user, CancellationToken cancellationToken = default) =>
        await db.Users.AddAsync(user, cancellationToken);

    public Task SaveChangesAsync(CancellationToken cancellationToken = default) =>
        db.SaveChangesAsync(cancellationToken);
}
