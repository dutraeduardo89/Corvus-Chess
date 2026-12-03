using ChessApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace ChessApi.Infrastructure.Persistence;

public sealed class ChessDbContext(DbContextOptions<ChessDbContext> options) : DbContext(options)
{
    public DbSet<Game> Games => Set<Game>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Game>(builder =>
        {
            builder.ToTable("Games");
            builder.HasKey(g => g.Id);
            builder.Property(g => g.Fen).IsRequired();
            builder.Property(g => g.Status).IsRequired();
            builder.Property(g => g.CreatedAt).IsRequired();

            builder.Ignore(g => g.Moves);
            builder.Ignore(g => g.CurrentTurn);
            builder.Ignore(g => g.StatusEnum);
            builder.Ignore(g => g.IsFinished);
            builder.Ignore(g => g.PlayerSide);
            builder.Ignore(g => g.Clock);
        });
    }
}
