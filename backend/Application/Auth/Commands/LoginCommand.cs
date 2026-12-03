using ChessApi.Application.Abstractions;
using ChessApi.Application.DTOs;
using ChessApi.Domain;

namespace ChessApi.Application.Auth.Commands;

public sealed record LoginCommand(string Email, string Password) : IRequest<AuthResponseDto>;

public sealed class LoginCommandHandler(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IJwtTokenService jwtTokenService)
    : IRequestHandler<LoginCommand, AuthResponseDto>
{
    public async Task<AuthResponseDto> Handle(LoginCommand request, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var user = await userRepository.GetByEmailAsync(normalizedEmail, cancellationToken);

        if (user is null || !passwordHasher.Verify(request.Password ?? string.Empty, user.PasswordHash))
            throw new DomainException("Invalid email or password.");

        var token = jwtTokenService.CreateToken(user);
        return new AuthResponseDto(token, UserProfileDto.FromDomain(user));
    }
}
