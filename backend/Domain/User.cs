namespace ChessApi.Domain;

public sealed class User
{
    public Guid Id { get; private set; }
    public string Email { get; private set; } = string.Empty;
    public string DisplayName { get; private set; } = string.Empty;
    public string ClubHandle { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public DateTime CreatedAtUtc { get; private set; }
    public UserPreferences? Preferences { get; private set; }

    private User() { }

    public static User Register(
        string email,
        string displayName,
        string passwordHash,
        string? clubHandle = null)
    {
        if (string.IsNullOrWhiteSpace(email) || !email.Contains('@'))
            throw new DomainException("A valid email address is required.");

        if (string.IsNullOrWhiteSpace(passwordHash))
            throw new DomainException("Password hash is required.");

        var normalizedEmail = email.Trim().ToLowerInvariant();
        var cleanName = string.IsNullOrWhiteSpace(displayName)
            ? normalizedEmail.Split('@')[0]
            : displayName.Trim();

        var cleanHandle = NormalizeHandle(clubHandle, cleanName);

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = normalizedEmail,
            DisplayName = cleanName,
            ClubHandle = cleanHandle,
            PasswordHash = passwordHash,
            CreatedAtUtc = DateTime.UtcNow,
        };

        user.Preferences = UserPreferences.CreateDefault(user.Id);
        return user;
    }

    public void UpdateIdentity(string displayName, string clubHandle)
    {
        if (!string.IsNullOrWhiteSpace(displayName))
            DisplayName = displayName.Trim();

        if (!string.IsNullOrWhiteSpace(clubHandle))
            ClubHandle = NormalizeHandle(clubHandle, DisplayName);
    }

    private static string NormalizeHandle(string? handle, string fallbackName)
    {
        var raw = string.IsNullOrWhiteSpace(handle) ? fallbackName : handle.Trim();
        var cleaned = new string(raw.ToLowerInvariant().Select(c => char.IsLetterOrDigit(c) ? c : '-').ToArray())
            .Trim('-');
        return string.IsNullOrEmpty(cleaned) ? "@corvus-player" : $"@{cleaned}";
    }
}
