namespace ChessApi.Application.Abstractions;

public sealed class ConcurrencyConflictException(string message) : Exception(message);
