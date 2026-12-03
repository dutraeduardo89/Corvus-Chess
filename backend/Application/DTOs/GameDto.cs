using ChessApi.Domain;

namespace ChessApi.Application.DTOs;

public sealed record GameDto(
    int Id,
    string Fen,
    string Status,
    string Turn,
    string PlayerSide,
    int ClockMinutes,
    DateTime CreatedAt)
{
    public static GameDto FromDomain(Game game) => new(
        game.Id,
        game.Fen,
        game.Status,
        game.CurrentTurn.ToString(),
        game.PlayerSide.ToString(),
        game.Clock.InitialMinutes,
        game.CreatedAt);
}
