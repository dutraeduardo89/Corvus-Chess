namespace ChessApi.Domain;

public enum SidePreference
{
    White = 0,
    Black = 1,
    Random = 2,
}

public static class SidePreferenceParser
{
    public static SidePreference Parse(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return SidePreference.White;

        return value.Trim().ToLowerInvariant() switch
        {
            "w" or "white" => SidePreference.White,
            "b" or "black" => SidePreference.Black,
            "random" => SidePreference.Random,
            _ => throw new DomainException($"Invalid side preference: '{value}'."),
        };
    }

    public static TurnColor Resolve(SidePreference preference) => preference switch
    {
        SidePreference.White => TurnColor.White,
        SidePreference.Black => TurnColor.Black,
        SidePreference.Random => Random.Shared.Next(2) == 0 ? TurnColor.White : TurnColor.Black,
        _ => TurnColor.White,
    };
}
