namespace ChessApi.Domain;

public enum GameStatus
{
    Waiting,
    Playing,
    Check,
    Checkmate,
    Draw,
    Timeout,
    Resigned,
}

public static class GameStatusParser
{
    public static GameStatus Parse(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new DomainException("Status da partida não pode ser vazio.");

        if (!Enum.TryParse<GameStatus>(value.Trim(), ignoreCase: true, out var parsed))
            throw new DomainException($"Status de partida inválido: '{value}'.");

        return parsed;
    }

    public static bool IsTerminal(GameStatus status) =>
        status is GameStatus.Checkmate or GameStatus.Draw or GameStatus.Timeout or GameStatus.Resigned;
}
