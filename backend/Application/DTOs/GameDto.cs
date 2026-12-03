using ChessApi.Domain;

namespace ChessApi.Application.DTOs;

public sealed record MoveRecordDto(
    int Ply,
    string From,
    string To,
    string Notation,
    string Turn,
    string ResultingFen,
    DateTime PlayedAtUtc)
{
    public static MoveRecordDto FromDomain(MoveRecord m) => new(
        m.Ply,
        m.From,
        m.To,
        m.Notation,
        m.Turn.ToString(),
        m.ResultingFen,
        m.PlayedAtUtc);
}

public sealed record GameDto(
    int Id,
    string Fen,
    string Status,
    string Turn,
    string PlayerSide,
    string Mode,
    string? RoomCode,
    Guid? WhitePlayerId,
    Guid? BlackPlayerId,
    int ClockMinutes,
    long WhiteTimeRemainingMs,
    long BlackTimeRemainingMs,
    DateTime? LastTurnStartedAtUtc,
    int ConcurrencyVersion,
    DateTime CreatedAt,
    IReadOnlyList<MoveRecordDto> Moves)
{
    public static GameDto FromDomain(Game game) => new(
        game.Id,
        game.Fen,
        game.Status,
        game.CurrentTurn.ToString(),
        game.PlayerSide.ToString(),
        game.Mode.ToString(),
        game.RoomCode,
        game.WhitePlayerId,
        game.BlackPlayerId,
        game.ClockMinutes,
        game.WhiteTimeRemainingMs,
        game.BlackTimeRemainingMs,
        game.LastTurnStartedAtUtc,
        game.ConcurrencyVersion,
        game.CreatedAt,
        game.MoveRecords.OrderBy(m => m.Ply).Select(MoveRecordDto.FromDomain).ToList());
}
