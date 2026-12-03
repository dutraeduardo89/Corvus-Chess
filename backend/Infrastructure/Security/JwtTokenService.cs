using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using ChessApi.Application.Abstractions;
using ChessApi.Domain;
using Microsoft.Extensions.Configuration;

namespace ChessApi.Infrastructure.Security;

public sealed class JwtTokenService(IConfiguration configuration) : IJwtTokenService
{
    private readonly string _secret =
        configuration["Jwt:Secret"] ?? "CorvusChess_DevOnly_ChangeInProduction_2026_Key!";
    private readonly string _issuer = configuration["Jwt:Issuer"] ?? "corvus-chess";

    public string CreateToken(User user)
    {
        var headerJson = JsonSerializer.Serialize(new { alg = "HS256", typ = "JWT" });
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var exp = DateTimeOffset.UtcNow.AddDays(7).ToUnixTimeSeconds();

        var payloadJson = JsonSerializer.Serialize(new
        {
            sub = user.Id.ToString(),
            email = user.Email,
            name = user.DisplayName,
            handle = user.ClubHandle,
            iss = _issuer,
            iat = now,
            exp,
        });

        var header = Base64UrlEncode(Encoding.UTF8.GetBytes(headerJson));
        var payload = Base64UrlEncode(Encoding.UTF8.GetBytes(payloadJson));
        var signingInput = $"{header}.{payload}";
        var sig = Base64UrlEncode(Sign(signingInput));
        return $"{signingInput}.{sig}";
    }

    public Guid? ValidateToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;
        var parts = token.Split('.');
        if (parts.Length != 3) return null;

        var signingInput = $"{parts[0]}.{parts[1]}";
        var expectedSig = Sign(signingInput);
        byte[] actualSig;
        try
        {
            actualSig = Base64UrlDecode(parts[2]);
        }
        catch
        {
            return null;
        }

        if (!CryptographicOperations.FixedTimeEquals(expectedSig, actualSig))
            return null;

        try
        {
            var json = Encoding.UTF8.GetString(Base64UrlDecode(parts[1]));
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;

            if (root.TryGetProperty("exp", out var expProp) &&
                expProp.GetInt64() < DateTimeOffset.UtcNow.ToUnixTimeSeconds())
            {
                return null;
            }

            if (root.TryGetProperty("sub", out var subProp) &&
                Guid.TryParse(subProp.GetString(), out var userId))
            {
                return userId;
            }
        }
        catch
        {
            return null;
        }

        return null;
    }

    private byte[] Sign(string input)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_secret));
        return hmac.ComputeHash(Encoding.UTF8.GetBytes(input));
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2: padded += "=="; break;
            case 3: padded += "="; break;
        }
        return Convert.FromBase64String(padded);
    }
}
