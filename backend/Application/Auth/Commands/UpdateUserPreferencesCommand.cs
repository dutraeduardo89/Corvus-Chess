using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Auth.Commands;

public sealed record UpdateUserPreferencesCommand(
    string? DisplayName,
    string? ClubHandle,
    string DefaultBotLevel,
    int DefaultClockMinutes,
    bool ShowCoordinates,
    bool HighContrast,
    bool ReducedMotion,
    bool ScreenReaderCues,
    bool HandIndicator,
    bool SoundEffects) : IRequest<UserProfileDto?>;

public sealed class UpdateUserPreferencesCommandHandler(
    ICurrentUserService currentUser,
    IUserRepository userRepository)
    : IRequestHandler<UpdateUserPreferencesCommand, UserProfileDto?>
{
    public async Task<UserProfileDto?> Handle(
        UpdateUserPreferencesCommand request,
        CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null) return null;

        var user = await userRepository.GetByIdAsync(currentUser.UserId.Value, cancellationToken);
        if (user is null) return null;

        if (!string.IsNullOrWhiteSpace(request.DisplayName) || !string.IsNullOrWhiteSpace(request.ClubHandle))
        {
            user.UpdateIdentity(request.DisplayName ?? user.DisplayName, request.ClubHandle ?? user.ClubHandle);
        }

        user.Preferences?.Update(
            request.DefaultBotLevel,
            request.DefaultClockMinutes,
            request.ShowCoordinates,
            request.HighContrast,
            request.ReducedMotion,
            request.ScreenReaderCues,
            request.HandIndicator,
            request.SoundEffects);

        await userRepository.SaveChangesAsync(cancellationToken);
        return UserProfileDto.FromDomain(user);
    }
}
