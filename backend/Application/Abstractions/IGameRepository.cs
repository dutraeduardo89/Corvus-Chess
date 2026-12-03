using ChessApi.Domain;

namespace ChessApi.Application.Abstractions;

public interface IGameRepository
{
    Task<Game?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task AddAsync(Game game, CancellationToken cancellationToken = default);
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
