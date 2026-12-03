using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;
using ChessApi.Domain;

namespace ChessApi.Application.Auth.Commands;

public sealed record RegisterCommand(
    string Email,
    string Password,
    string? DisplayName = null,
    string? ClubHandle = null,
    UserPreferencesDto? GuestPreferences = null) : IRequest<AuthResponseDto>;

public sealed class RegisterCommandHandler(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IJwtTokenService jwtTokenService)
    : IRequestHandler<RegisterCommand, AuthResponseDto>
{
    public async Task<AuthResponseDto> Handle(RegisterCommand request, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 4)
            throw new DomainException("Password must be at least 4 characters.");

        var normalizedEmail = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var existing = await userRepository.GetByEmailAsync(normalizedEmail, cancellationToken);
        if (existing is not null)
            throw new DomainException("An account with this email already exists.");

        var hash = passwordHasher.Hash(request.Password);
        var user = User.Register(normalizedEmail, request.DisplayName ?? string.Empty, hash, request.ClubHandle);

        if (request.GuestPreferences is not null && user.Preferences is not null)
        {
            user.Preferences.Update(
                request.GuestPreferences.DefaultBotLevel,
                request.GuestPreferences.DefaultClockMinutes,
                request.GuestPreferences.ShowCoordinates,
                request.GuestPreferences.HighContrast,
                request.GuestPreferences.ReducedMotion,
                request.GuestPreferences.ScreenReaderCues,
                request.GuestPreferences.HandIndicator,
                request.GuestPreferences.SoundEffects);
        }

        await userRepository.AddAsync(user, cancellationToken);
        await userRepository.SaveChangesAsync(cancellationToken);

        var token = jwtTokenService.CreateToken(user);
        return new AuthResponseDto(token, UserProfileDto.FromDomain(user));
    }
}
