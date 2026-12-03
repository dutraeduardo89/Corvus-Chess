using ChessApi.Domain;

namespace ChessApi.Application.DTOs;

public sealed record UserPreferencesDto(
    string DefaultBotLevel,
    int DefaultClockMinutes,
    bool ShowCoordinates,
    bool HighContrast,
    bool ReducedMotion,
    bool ScreenReaderCues,
    bool HandIndicator,
    bool SoundEffects,
    DateTime UpdatedAtUtc)
{
    public static UserPreferencesDto FromDomain(UserPreferences p) => new(
        p.DefaultBotLevel,
        p.DefaultClockMinutes,
        p.ShowCoordinates,
        p.HighContrast,
        p.ReducedMotion,
        p.ScreenReaderCues,
        p.HandIndicator,
        p.SoundEffects,
        p.UpdatedAtUtc);
}

public sealed record UserProfileDto(
    Guid Id,
    string Email,
    string DisplayName,
    string ClubHandle,
    DateTime CreatedAtUtc,
    UserPreferencesDto Preferences)
{
    public static UserProfileDto FromDomain(User user)
    {
        var prefs = user.Preferences ?? UserPreferences.CreateDefault(user.Id);
        return new(
            user.Id,
            user.Email,
            user.DisplayName,
            user.ClubHandle,
            user.CreatedAtUtc,
            UserPreferencesDto.FromDomain(prefs));
    }
}

public sealed record AuthResponseDto(
    string Token,
    UserProfileDto User);
