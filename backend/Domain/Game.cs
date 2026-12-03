namespace ChessApi.Domain;

public sealed class Game
{
    public const string InitialFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

    private readonly List<MoveRecord> _moveRecords = [];

    public int Id { get; private set; }
    public string Fen { get; private set; } = InitialFen;
    public string Status { get; private set; } = nameof(GameStatus.Playing);
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    public Guid? WhitePlayerId { get; private set; }
    public Guid? BlackPlayerId { get; private set; }
    public string? RoomCode { get; private set; }
    public GameMode Mode { get; private set; } = GameMode.Bot;
    public SidePreference SidePreference { get; private set; } = SidePreference.White;
    public TurnColor PlayerSide { get; private set; } = TurnColor.White;
    public int ClockMinutes { get; private set; } = ClockSettings.DefaultMinutes;
    public long WhiteTimeRemainingMs { get; private set; } = ClockSettings.DefaultMinutes * 60_000L;
    public long BlackTimeRemainingMs { get; private set; } = ClockSettings.DefaultMinutes * 60_000L;
    public DateTime? LastTurnStartedAtUtc { get; private set; }
    public int ConcurrencyVersion { get; private set; } = 1;

    public IReadOnlyCollection<MoveRecord> MoveRecords => _moveRecords.AsReadOnly();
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
        int clockMinutes = ClockSettings.DefaultMinutes,
        GameMode mode = GameMode.Bot,
        Guid? creatorUserId = null,
        string? roomCode = null)
    {
        if (clockMinutes is < 1 or > 60)
            throw new DomainException($"Clock minutes must be between 1 and 60 (received {clockMinutes}).");

        var resolvedSide = SidePreferenceParser.Resolve(sidePreference);
        var initialMs = clockMinutes * 60_000L;
        Guid? whiteId = null;
        Guid? blackId = null;

        if (mode == GameMode.Online)
        {
            if (creatorUserId is null)
                throw new DomainException("Authenticated user is required to create an online room.");

            if (resolvedSide == TurnColor.White) whiteId = creatorUserId;
            else blackId = creatorUserId;
        }
        else if (creatorUserId is not null)
        {
            if (resolvedSide == TurnColor.White) whiteId = creatorUserId;
            else blackId = creatorUserId;
        }

        return new Game
        {
            Fen = InitialFen,
            Status = mode == GameMode.Online ? nameof(GameStatus.Waiting) : nameof(GameStatus.Playing),
            CreatedAt = DateTime.UtcNow,
            WhitePlayerId = whiteId,
            BlackPlayerId = blackId,
            RoomCode = string.IsNullOrWhiteSpace(roomCode) ? null : roomCode.Trim().ToUpperInvariant(),
            Mode = mode,
            SidePreference = sidePreference,
            PlayerSide = resolvedSide,
            ClockMinutes = clockMinutes,
            WhiteTimeRemainingMs = initialMs,
            BlackTimeRemainingMs = initialMs,
            LastTurnStartedAtUtc = mode == GameMode.Online ? null : DateTime.UtcNow,
            ConcurrencyVersion = 1,
        };
    }

    public TurnColor JoinOnline(Guid userId)
    {
        if (Mode != GameMode.Online)
            throw new DomainException("Only online rooms can be joined.");

        if (WhitePlayerId == userId) return TurnColor.White;
        if (BlackPlayerId == userId) return TurnColor.Black;

        if (WhitePlayerId is null)
        {
            WhitePlayerId = userId;
        }
        else if (BlackPlayerId is null)
        {
            BlackPlayerId = userId;
        }
        else
        {
            throw new DomainException("This room already has two seated players.");
        }

        if (WhitePlayerId is not null && BlackPlayerId is not null && StatusEnum == GameStatus.Waiting)
        {
            Status = nameof(GameStatus.Playing);
            LastTurnStartedAtUtc = DateTime.UtcNow;
        }

        ConcurrencyVersion++;
        return WhitePlayerId == userId ? TurnColor.White : TurnColor.Black;
    }

    public void EnsureParticipant(Guid? userId)
    {
        if (Mode != GameMode.Online) return;
        if (userId is null || (WhitePlayerId != userId && BlackPlayerId != userId))
            throw new UnauthorizedAccessException("Only seated players can access or mutate this online match.");
    }

    public void ApplyState(string fen, string status, Guid? actorUserId = null)
    {
        EnsureParticipant(actorUserId);
        var normalizedFen = ValidateFen(fen);
        var parsedStatus = GameStatusParser.Parse(status);

        Fen = normalizedFen;
        Status = parsedStatus.ToString();
        ConcurrencyVersion++;
    }

    public MoveRecord RecordMove(
        string from,
        string to,
        string resultingFen,
        string? notation = null,
        string? nextStatus = null,
        Guid? actorUserId = null,
        DateTime? nowUtc = null)
    {
        EnsureParticipant(actorUserId);

        if (IsFinished)
            throw new DomainException($"Match already finished ({Status}).");

        if (Mode == GameMode.Online && StatusEnum == GameStatus.Waiting)
            throw new DomainException("Waiting for opponent to join the room.");

        var activeSide = CurrentTurn;
        if (Mode == GameMode.Online)
        {
            var expectedPlayerId = activeSide == TurnColor.White ? WhitePlayerId : BlackPlayerId;
            if (expectedPlayerId is null || expectedPlayerId != actorUserId)
                throw new UnauthorizedAccessException($"It is {activeSide}'s turn.");
        }

        var utcNow = nowUtc ?? DateTime.UtcNow;
        if (Mode != GameMode.Practice && LastTurnStartedAtUtc is not null && _moveRecords.Count > 0)
        {
            var elapsedMs = Math.Max(0, (long)(utcNow - LastTurnStartedAtUtc.Value).TotalMilliseconds);
            var timedOut = DeductClock(activeSide, elapsedMs);
            if (timedOut)
            {
                Status = nameof(GameStatus.Timeout);
                ConcurrencyVersion++;
                throw new DomainException($"{activeSide} ran out of time.");
            }
        }

        var normalizedFen = ValidateFen(resultingFen);
        var expectedNextTurn = activeSide.Opposite();
        var actualNextTurn = ExtractTurn(normalizedFen);

        if (Mode != GameMode.Practice && actualNextTurn != expectedNextTurn)
            throw new DomainException(
                $"Turn invariant violated: expected '{expectedNextTurn}', got '{actualNextTurn}'.");

        var parsedNextStatus = string.IsNullOrWhiteSpace(nextStatus)
            ? GameStatus.Playing
            : GameStatusParser.Parse(nextStatus);

        var move = new ChessMove(from, to, activeSide, normalizedFen, notation, utcNow);
        var record = new MoveRecord(Id, _moveRecords.Count + 1, move, actorUserId);
        _moveRecords.Add(record);

        Fen = normalizedFen;
        Status = parsedNextStatus.ToString();
        LastTurnStartedAtUtc = utcNow;
        ConcurrencyVersion++;
        return record;
    }

    public void Resign(Guid userId)
    {
        EnsureParticipant(userId);
        if (IsFinished)
            throw new DomainException($"Match already finished ({Status}).");

        Status = nameof(GameStatus.Resigned);
        ConcurrencyVersion++;
    }

    public void AcceptDraw(Guid userId)
    {
        EnsureParticipant(userId);
        if (IsFinished)
            throw new DomainException($"Match already finished ({Status}).");

        Status = nameof(GameStatus.Draw);
        ConcurrencyVersion++;
    }

    public Game CreateRematch(Guid requesterId, string? newRoomCode = null)
    {
        EnsureParticipant(requesterId);
        var rematch = Create(SidePreference.White, ClockMinutes, Mode, WhitePlayerId ?? requesterId, newRoomCode);
        if (Mode == GameMode.Online && WhitePlayerId is not null && BlackPlayerId is not null)
        {
            rematch.WhitePlayerId = BlackPlayerId;
            rematch.BlackPlayerId = WhitePlayerId;
            rematch.Status = nameof(GameStatus.Playing);
            rematch.LastTurnStartedAtUtc = DateTime.UtcNow;
        }
        return rematch;
    }

    private bool DeductClock(TurnColor side, long elapsedMs)
    {
        if (side == TurnColor.White)
        {
            WhiteTimeRemainingMs = Math.Max(0, WhiteTimeRemainingMs - elapsedMs);
            return WhiteTimeRemainingMs == 0;
        }

        BlackTimeRemainingMs = Math.Max(0, BlackTimeRemainingMs - elapsedMs);
        return BlackTimeRemainingMs == 0;
    }

    private static string ValidateFen(string? fen)
    {
        if (string.IsNullOrWhiteSpace(fen))
            throw new DomainException("FEN cannot be empty.");

        var normalized = fen.Trim();
        var parts = normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length != 6)
            throw new DomainException("Invalid FEN: must contain 6 fields.");

        _ = TurnColorExtensions.FromFenChar(parts[1]);
        return normalized;
    }

    private static TurnColor ExtractTurn(string fen)
    {
        var parts = fen.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return TurnColorExtensions.FromFenChar(parts[1]);
    }
}
