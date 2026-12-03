using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Auth.Queries;

public sealed record GetUserPreferencesQuery : IRequest<UserPreferencesDto?>;

public sealed class GetUserPreferencesQueryHandler(
    ICurrentUserService currentUser,
    IUserRepository userRepository)
    : IRequestHandler<GetUserPreferencesQuery, UserPreferencesDto?>
{
    public async Task<UserPreferencesDto?> Handle(
        GetUserPreferencesQuery request,
        CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null) return null;
        var prefs = await userRepository.GetPreferencesAsync(currentUser.UserId.Value, cancellationToken);
        return prefs is null ? null : UserPreferencesDto.FromDomain(prefs);
    }
}
