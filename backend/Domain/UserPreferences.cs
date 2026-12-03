namespace ChessApi.Domain;

public sealed class UserPreferences
{
    public Guid UserId { get; private set; }
    public string DefaultBotLevel { get; private set; } = "medium";
    public int DefaultClockMinutes { get; private set; } = 5;
    public bool ShowCoordinates { get; private set; } = true;
    public bool HighContrast { get; private set; }
    public bool ReducedMotion { get; private set; }
    public bool ScreenReaderCues { get; private set; } = true;
    public bool HandIndicator { get; private set; } = true;
    public bool SoundEffects { get; private set; } = true;
    public DateTime UpdatedAtUtc { get; private set; } = DateTime.UtcNow;

    private UserPreferences() { }

    public static UserPreferences CreateDefault(Guid userId) => new()
    {
        UserId = userId,
        UpdatedAtUtc = DateTime.UtcNow,
    };

    public void Update(
        string defaultBotLevel,
        int defaultClockMinutes,
        bool showCoordinates,
        bool highContrast,
        bool reducedMotion,
        bool screenReaderCues,
        bool handIndicator,
        bool soundEffects)
    {
        var normalizedLevel = (defaultBotLevel ?? "medium").Trim().ToLowerInvariant();
        if (normalizedLevel is not ("easy" or "medium" or "tactical"))
            throw new DomainException($"Invalid default bot level: '{defaultBotLevel}'.");

        if (defaultClockMinutes is < 1 or > 60)
            throw new DomainException($"Clock minutes must be between 1 and 60.");

        DefaultBotLevel = normalizedLevel;
        DefaultClockMinutes = defaultClockMinutes;
        ShowCoordinates = showCoordinates;
        HighContrast = highContrast;
        ReducedMotion = reducedMotion;
        ScreenReaderCues = screenReaderCues;
        HandIndicator = handIndicator;
        SoundEffects = soundEffects;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
