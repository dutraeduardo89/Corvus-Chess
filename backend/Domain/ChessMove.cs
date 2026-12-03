namespace ChessApi.Domain;

public sealed record ChessMove
{
    public string From { get; }
    public string To { get; }
    public string Notation { get; }
    public TurnColor Turn { get; }
    public string ResultingFen { get; }
    public DateTime PlayedAtUtc { get; }

    public ChessMove(
        string from,
        string to,
        TurnColor turn,
        string resultingFen,
        string? notation = null,
        DateTime? playedAtUtc = null)
    {
        if (!IsValidSquare(from))
            throw new DomainException($"Casa de origem inválida: '{from}'.");

        if (!IsValidSquare(to))
            throw new DomainException($"Casa de destino inválida: '{to}'.");

        if (string.Equals(from, to, StringComparison.OrdinalIgnoreCase))
            throw new DomainException("Origem e destino do lance devem ser diferentes.");

        if (string.IsNullOrWhiteSpace(resultingFen))
            throw new DomainException("FEN resultante do lance é obrigatório.");

        From = from.ToLowerInvariant();
        To = to.ToLowerInvariant();
        Turn = turn;
        ResultingFen = resultingFen.Trim();
        Notation = string.IsNullOrWhiteSpace(notation) ? $"{From}-{To}" : notation.Trim();
        PlayedAtUtc = playedAtUtc ?? DateTime.UtcNow;
    }

    private static bool IsValidSquare(string? sq) =>
        sq is { Length: 2 } &&
        char.ToLowerInvariant(sq[0]) is >= 'a' and <= 'h' &&
        sq[1] is >= '1' and <= '8';
}
