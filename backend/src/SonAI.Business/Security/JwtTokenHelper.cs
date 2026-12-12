using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using SonAI.Entities.Concrete;

namespace SonAI.Business.Security;

public class TokenOptions
{
    public string Issuer { get; set; } = "sonai";
    public string Audience { get; set; } = "sonai";
    public string SecurityKey { get; set; } = "";
    public int ExpirationMinutes { get; set; } = 720;
}

public interface ITokenHelper
{
    (string Token, DateTime ExpiresAt) CreateToken(User user);
}

public class JwtTokenHelper(TokenOptions options) : ITokenHelper
{
    public (string Token, DateTime ExpiresAt) CreateToken(User user)
    {
        var expires = DateTime.UtcNow.AddMinutes(options.ExpirationMinutes);
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.SecurityKey));
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role.ToString())
        };
        var jwt = new JwtSecurityToken(options.Issuer, options.Audience, claims, DateTime.UtcNow, expires,
            new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return (new JwtSecurityTokenHandler().WriteToken(jwt), expires);
    }
}
