namespace ChessApi.Domain;

public sealed record ClockSettings
{
    public const int DefaultMinutes = 5;

    public int InitialMinutes { get; }
    public long WhiteRemainingMs { get; private set; }
    public long BlackRemainingMs { get; private set; }

    public ClockSettings(int initialMinutes = DefaultMinutes)
    {
        if (initialMinutes is < 1 or > 60)
            throw new DomainException($"Clock minutes must be between 1 and 60 (received {initialMinutes}).");

        InitialMinutes = initialMinutes;
        var initialMs = initialMinutes * 60_000L;
        WhiteRemainingMs = initialMs;
        BlackRemainingMs = initialMs;
    }

    public bool Deduct(TurnColor side, long elapsedMs)
    {
        if (elapsedMs < 0)
            throw new DomainException("Elapsed clock time cannot be negative.");

        if (side == TurnColor.White)
        {
            WhiteRemainingMs = Math.Max(0, WhiteRemainingMs - elapsedMs);
            return WhiteRemainingMs == 0;
        }

        BlackRemainingMs = Math.Max(0, BlackRemainingMs - elapsedMs);
        return BlackRemainingMs == 0;
    }
}
