using ChessApi.Application.Abstractions;
using ChessApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace ChessApi.Infrastructure.Persistence;

public sealed class ChessDbContext(
    DbContextOptions<ChessDbContext> options,
    ICurrentUserService? currentUserService = null) : DbContext(options)
{
    private Guid? CurrentUserId => currentUserService?.UserId;

    public DbSet<Game> Games => Set<Game>();
    public DbSet<MoveRecord> Moves => Set<MoveRecord>();
    public DbSet<User> Users => Set<User>();
    public DbSet<UserPreferences> UserPreferences => Set<UserPreferences>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(builder =>
        {
            builder.ToTable("Users");
            builder.HasKey(u => u.Id);
            builder.Property(u => u.Email).HasMaxLength(256).IsRequired();
            builder.HasIndex(u => u.Email).IsUnique();
            builder.Property(u => u.DisplayName).HasMaxLength(120).IsRequired();
            builder.Property(u => u.ClubHandle).HasMaxLength(120).IsRequired();
            builder.Property(u => u.PasswordHash).HasMaxLength(512).IsRequired();
            builder.Property(u => u.CreatedAtUtc).IsRequired();

            builder.HasOne(u => u.Preferences)
                .WithOne()
                .HasForeignKey<UserPreferences>(p => p.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserPreferences>(builder =>
        {
            builder.ToTable("UserPreferences");
            builder.HasKey(p => p.UserId);
            builder.Property(p => p.DefaultBotLevel).HasMaxLength(32).IsRequired();
            builder.Property(p => p.DefaultClockMinutes).IsRequired();
            builder.Property(p => p.UpdatedAtUtc).IsRequired();

            // RLS isolation: authenticated users can only query their own preferences
            builder.HasQueryFilter(p => CurrentUserId == null || p.UserId == CurrentUserId);
        });

        modelBuilder.Entity<Game>(builder =>
        {
            builder.ToTable("Games");
            builder.HasKey(g => g.Id);
            builder.Property(g => g.Fen).IsRequired();
            builder.Property(g => g.Status).HasMaxLength(32).IsRequired();
            builder.Property(g => g.CreatedAt).IsRequired();
            builder.Property(g => g.RoomCode).HasMaxLength(32);
            builder.HasIndex(g => g.RoomCode).IsUnique();
            builder.HasIndex(g => new { g.Mode, g.Status, g.CreatedAt });

            builder.Property(g => g.Mode).HasConversion<string>().HasMaxLength(32);
            builder.Property(g => g.SidePreference).HasConversion<string>().HasMaxLength(16);
            builder.Property(g => g.PlayerSide).HasConversion<string>().HasMaxLength(16);

            // Optimistic concurrency token
            builder.Property(g => g.ConcurrencyVersion).IsConcurrencyToken();

            builder.HasMany(g => g.MoveRecords)
                .WithOne()
                .HasForeignKey(m => m.GameId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Navigation(g => g.MoveRecords).UsePropertyAccessMode(PropertyAccessMode.Field);

            builder.Ignore(g => g.CurrentTurn);
            builder.Ignore(g => g.StatusEnum);
            builder.Ignore(g => g.IsFinished);
        });

        modelBuilder.Entity<MoveRecord>(builder =>
        {
            builder.ToTable("Moves");
            builder.HasKey(m => m.Id);
            builder.Property(m => m.From).HasMaxLength(4).IsRequired();
            builder.Property(m => m.To).HasMaxLength(4).IsRequired();
            builder.Property(m => m.Notation).HasMaxLength(32).IsRequired();
            builder.Property(m => m.Turn).HasConversion<string>().HasMaxLength(16);
            builder.Property(m => m.ResultingFen).IsRequired();
            builder.Property(m => m.PlayedAtUtc).IsRequired();
            builder.HasIndex(m => new { m.GameId, m.Ply }).IsUnique();
        });
    }
}
