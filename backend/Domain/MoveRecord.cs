namespace ChessApi.Domain;

public sealed class MoveRecord
{
    public long Id { get; private set; }
    public int GameId { get; private set; }
    public int Ply { get; private set; }
    public string From { get; private set; } = string.Empty;
    public string To { get; private set; } = string.Empty;
    public string Notation { get; private set; } = string.Empty;
    public TurnColor Turn { get; private set; }
    public string ResultingFen { get; private set; } = string.Empty;
    public Guid? PlayedByUserId { get; private set; }
    public DateTime PlayedAtUtc { get; private set; }

    private MoveRecord() { }

    public MoveRecord(
        int gameId,
        int ply,
        ChessMove move,
        Guid? playedByUserId)
    {
        GameId = gameId;
        Ply = ply;
        From = move.From;
        To = move.To;
        Notation = move.Notation;
        Turn = move.Turn;
        ResultingFen = move.ResultingFen;
        PlayedByUserId = playedByUserId;
        PlayedAtUtc = move.PlayedAtUtc;
    }
}
