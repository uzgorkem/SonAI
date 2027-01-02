using System.Security.Claims;
using SonAI.Core.Utilities;

namespace SonAI.WebAPI.Infrastructure;

public class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private ClaimsPrincipal? User => accessor.HttpContext?.User;
    public int Id => int.TryParse(User?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
    public bool IsAuthenticated => User?.Identity?.IsAuthenticated == true;
    public bool IsEngineer => User?.IsInRole("Engineer") == true;
    public bool IsAdmin => User?.IsInRole("Admin") == true;
    public string? Name => User?.FindFirstValue(ClaimTypes.Name);
}
