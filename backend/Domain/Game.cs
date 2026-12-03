namespace ChessApi.Domain;

public sealed class Game
{
    public const string InitialFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

    private readonly List<ChessMove> _moves = [];

    public int Id { get; private set; }
    public string Fen { get; private set; } = InitialFen;
    public string Status { get; private set; } = nameof(GameStatus.Playing);
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    public TurnColor PlayerSide { get; private set; } = TurnColor.White;
    public ClockSettings Clock { get; private set; } = new();
    public IReadOnlyCollection<ChessMove> Moves => _moves.AsReadOnly();
    public GameStatus StatusEnum => GameStatusParser.Parse(Status);
    public bool IsFinished => GameStatusParser.IsTerminal(StatusEnum);

    public TurnColor CurrentTurn
    {
        get
        {
            var parts = Fen.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            return parts.Length >= 2 ? TurnColorExtensions.FromFenChar(parts[1]) : TurnColor.White;
        }
    }

    private Game() { }

    public static Game Create(
        SidePreference sidePreference = SidePreference.White,
        int clockMinutes = ClockSettings.DefaultMinutes) => new()
    {
        Fen = InitialFen,
        Status = nameof(GameStatus.Playing),
        CreatedAt = DateTime.UtcNow,
        PlayerSide = SidePreferenceParser.Resolve(sidePreference),
        Clock = new ClockSettings(clockMinutes),
    };

    public void ApplyClockTick(TurnColor activeSide, long elapsedMs)
    {
        if (IsFinished)
            throw new DomainException($"Partida já encerrada ({Status}).");

        if (activeSide != CurrentTurn)
            throw new DomainException($"Invariante de relógio: turno ativo é '{CurrentTurn}', não '{activeSide}'.");

        if (Clock.Deduct(activeSide, elapsedMs))
        {
            Status = nameof(GameStatus.Timeout);
        }
    }

    public void ApplyState(string fen, string status)
    {
        var normalizedFen = ValidateFen(fen);
        var parsedStatus = GameStatusParser.Parse(status);

        Fen = normalizedFen;
        Status = parsedStatus.ToString();
    }

    public ChessMove RecordMove(
        string from,
        string to,
        string resultingFen,
        string? notation = null,
        string? nextStatus = null)
    {
        if (IsFinished)
            throw new DomainException($"Partida já encerrada ({Status}).");

        var normalizedFen = ValidateFen(resultingFen);
        var expectedNextTurn = CurrentTurn.Opposite();
        var actualNextTurn = ExtractTurn(normalizedFen);

        if (actualNextTurn != expectedNextTurn)
            throw new DomainException(
                $"Invariante de turno violada: esperado '{expectedNextTurn}', recebido '{actualNextTurn}'.");

        var parsedNextStatus = string.IsNullOrWhiteSpace(nextStatus)
            ? GameStatus.Playing
            : GameStatusParser.Parse(nextStatus);

        var move = new ChessMove(from, to, CurrentTurn, normalizedFen, notation);
        _moves.Add(move);
        Fen = normalizedFen;
        Status = parsedNextStatus.ToString();
        return move;
    }

    public void PassTurn()
    {
        if (IsFinished)
            throw new DomainException($"Partida já encerrada ({Status}).");

        var parts = Fen.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length != 6)
            throw new DomainException("FEN atual inválido para passagem de turno.");

        parts[1] = CurrentTurn.Opposite().ToFenChar();
        parts[3] = "-";
        Fen = string.Join(' ', parts);
    }

    private static string ValidateFen(string? fen)
    {
        if (string.IsNullOrWhiteSpace(fen))
            throw new DomainException("FEN não pode ser vazio.");

        var normalized = fen.Trim();
        var parts = normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length != 6)
            throw new DomainException("FEN inválido: deve conter exatamente 6 campos.");

        _ = TurnColorExtensions.FromFenChar(parts[1]);
        return normalized;
    }

    private static TurnColor ExtractTurn(string fen)
    {
        var parts = fen.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return TurnColorExtensions.FromFenChar(parts[1]);
    }
}
