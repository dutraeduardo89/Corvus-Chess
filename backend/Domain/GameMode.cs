namespace ChessApi.Domain;

public enum GameMode
{
    Bot = 0,
    Local = 1,
    Online = 2,
    Practice = 3,
}

public static class GameModeParser
{
    public static GameMode Parse(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return GameMode.Bot;

        return value.Trim().ToLowerInvariant() switch
        {
            "bot" => GameMode.Bot,
            "local" or "pvp" => GameMode.Local,
            "online" => GameMode.Online,
            "practice" or "free" => GameMode.Practice,
            _ => throw new DomainException($"Invalid game mode: '{value}'."),
        };
    }
}
