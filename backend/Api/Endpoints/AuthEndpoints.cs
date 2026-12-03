using ChessApi.Application.Abstractions;
using ChessApi.Application.Auth.Commands;
using ChessApi.Application.Auth.Queries;
using ChessApi.Application.DTOs;
using ChessApi.Domain;

namespace ChessApi.Api.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/auth/register", async (
            RegisterRequest input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var result = await mediator.Send(
                    new RegisterCommand(
                        input.Email,
                        input.Password,
                        input.DisplayName,
                        input.ClubHandle,
                        input.GuestPreferences),
                    ct);
                return Results.Created($"/api/auth/me", result);
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        });

        app.MapPost("/api/auth/login", async (
            LoginRequest input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var result = await mediator.Send(new LoginCommand(input.Email, input.Password), ct);
                return Results.Ok(result);
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        });

        app.MapGet("/api/auth/me", async (IMediator mediator, CancellationToken ct) =>
        {
            var profile = await mediator.Send(new GetCurrentUserQuery(), ct);
            return profile is null ? Results.Unauthorized() : Results.Ok(profile);
        }).RequireAuthorization();

        app.MapGet("/api/profile/preferences", async (IMediator mediator, CancellationToken ct) =>
        {
            var prefs = await mediator.Send(new GetUserPreferencesQuery(), ct);
            return prefs is null ? Results.Unauthorized() : Results.Ok(prefs);
        }).RequireAuthorization();

        app.MapPut("/api/profile/preferences", async (
            UpdatePreferencesRequest input,
            IMediator mediator,
            CancellationToken ct) =>
        {
            try
            {
                var updated = await mediator.Send(
                    new UpdateUserPreferencesCommand(
                        input.DisplayName,
                        input.ClubHandle,
                        input.DefaultBotLevel,
                        input.DefaultClockMinutes,
                        input.ShowCoordinates,
                        input.HighContrast,
                        input.ReducedMotion,
                        input.ScreenReaderCues,
                        input.HandIndicator,
                        input.SoundEffects),
                    ct);
                return updated is null ? Results.Unauthorized() : Results.Ok(updated);
            }
            catch (DomainException ex)
            {
                return Results.BadRequest(new { error = ex.Message });
            }
        }).RequireAuthorization();

        return app;
    }

    public sealed record RegisterRequest(
        string Email,
        string Password,
        string? DisplayName = null,
        string? ClubHandle = null,
        UserPreferencesDto? GuestPreferences = null);

    public sealed record LoginRequest(string Email, string Password);

    public sealed record UpdatePreferencesRequest(
        string? DisplayName,
        string? ClubHandle,
        string DefaultBotLevel,
        int DefaultClockMinutes,
        bool ShowCoordinates,
        bool HighContrast,
        bool ReducedMotion,
        bool ScreenReaderCues,
        bool HandIndicator,
        bool SoundEffects);
}
