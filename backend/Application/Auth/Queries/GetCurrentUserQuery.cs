using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;

namespace ChessApi.Application.Auth.Queries;

public sealed record GetCurrentUserQuery : IRequest<UserProfileDto?>;

public sealed class GetCurrentUserQueryHandler(
    ICurrentUserService currentUser,
    IUserRepository userRepository)
    : IRequestHandler<GetCurrentUserQuery, UserProfileDto?>
{
    public async Task<UserProfileDto?> Handle(GetCurrentUserQuery request, CancellationToken cancellationToken = default)
    {
        if (currentUser.UserId is null) return null;
        var user = await userRepository.GetByIdAsync(currentUser.UserId.Value, cancellationToken);
        return user is null ? null : UserProfileDto.FromDomain(user);
    }
}
