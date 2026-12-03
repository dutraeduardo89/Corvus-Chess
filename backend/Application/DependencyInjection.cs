using ChessApi.Application.Abstractions;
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
        services.AddScoped<IRequestHandler<CreateGameCommand, GameDto>, CreateGameCommandHandler>();
        services.AddScoped<IRequestHandler<UpdateGameStateCommand, GameDto?>, UpdateGameStateCommandHandler>();
        services.AddScoped<IRequestHandler<RecordMoveCommand, GameDto?>, RecordMoveCommandHandler>();
        services.AddScoped<IRequestHandler<GetGameByIdQuery, GameDto?>, GetGameByIdQueryHandler>();
        return services;
    }
}
