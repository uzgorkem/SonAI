using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

public class User : BaseEntity
{
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public UserRole Role { get; set; }
    public string? Phone { get; set; }
    public string? Village { get; set; }
    public string? District { get; set; }
    public string City { get; set; } = "Ankara";
    public List<Field> Fields { get; set; } = new();
}
