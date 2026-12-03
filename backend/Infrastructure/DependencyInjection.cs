using ChessApi.Application.Abstractions;
using ChessApi.Infrastructure.Persistence;
using ChessApi.Infrastructure.Security;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ChessApi.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");

        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, HttpContextCurrentUserService>();
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();
        services.AddSingleton<IJwtTokenService, JwtTokenService>();

        services.AddAuthentication(CorvusJwtAuthenticationHandler.SchemeName)
            .AddScheme<AuthenticationSchemeOptions, CorvusJwtAuthenticationHandler>(
                CorvusJwtAuthenticationHandler.SchemeName,
                _ => { });

        services.AddAuthorization();

        services.AddDbContext<ChessDbContext>(options =>
            options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

        services.AddScoped<IGameRepository, EfGameRepository>();
        services.AddScoped<IUserRepository, EfUserRepository>();
        return services;
    }
}
