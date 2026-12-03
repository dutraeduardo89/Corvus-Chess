using ChessApi.Application.Abstractions;
using ChessApi.Application.Auth.Commands;
using ChessApi.Application.Auth.Queries;
using ChessApi.Application.DTOs;
using ChessApi.Application.Games.Commands;
using ChessApi.Application.Games.Queries;
using Microsoft.Extensions.DependencyInjection;

namespace ChessApi.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IMediator, Mediator>();

        services.AddScoped<IRequestHandler<RegisterCommand, AuthResponseDto>, RegisterCommandHandler>();
        services.AddScoped<IRequestHandler<LoginCommand, AuthResponseDto>, LoginCommandHandler>();
        services.AddScoped<IRequestHandler<GetCurrentUserQuery, UserProfileDto?>, GetCurrentUserQueryHandler>();
        services.AddScoped<IRequestHandler<GetUserPreferencesQuery, UserPreferencesDto?>, GetUserPreferencesQueryHandler>();
        services.AddScoped<IRequestHandler<UpdateUserPreferencesCommand, UserProfileDto?>, UpdateUserPreferencesCommandHandler>();

        services.AddScoped<IRequestHandler<CreateGameCommand, GameDto>, CreateGameCommandHandler>();
        services.AddScoped<IRequestHandler<UpdateGameStateCommand, GameDto?>, UpdateGameStateCommandHandler>();
        services.AddScoped<IRequestHandler<RecordMoveCommand, GameDto?>, RecordMoveCommandHandler>();
        services.AddScoped<IRequestHandler<CreateOnlineRoomCommand, GameDto>, CreateOnlineRoomCommandHandler>();
        services.AddScoped<IRequestHandler<JoinOnlineRoomCommand, GameDto?>, JoinOnlineRoomCommandHandler>();
        services.AddScoped<IRequestHandler<ResignGameCommand, GameDto?>, ResignGameCommandHandler>();
        services.AddScoped<IRequestHandler<DrawGameCommand, GameDto?>, DrawGameCommandHandler>();
        services.AddScoped<IRequestHandler<RematchGameCommand, GameDto?>, RematchGameCommandHandler>();
        services.AddScoped<IRequestHandler<GetGameByIdQuery, GameDto?>, GetGameByIdQueryHandler>();

        return services;
    }
}
