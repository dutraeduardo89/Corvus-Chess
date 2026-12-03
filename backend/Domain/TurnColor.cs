namespace ChessApi.Domain;

public enum TurnColor
{
    White = 0,
    Black = 1,
}

public static class TurnColorExtensions
{
    public static TurnColor Opposite(this TurnColor turn) =>
        turn == TurnColor.White ? TurnColor.Black : TurnColor.White;

    public static string ToFenChar(this TurnColor turn) =>
        turn == TurnColor.White ? "w" : "b";

    public static TurnColor FromFenChar(string fenTurn) => fenTurn switch
    {
        "w" => TurnColor.White,
        "b" => TurnColor.Black,
        _ => throw new DomainException($"Turno inválido no FEN: '{fenTurn}'."),
    };
}
