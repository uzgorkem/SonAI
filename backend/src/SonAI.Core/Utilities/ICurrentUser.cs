namespace SonAI.Core.Utilities;

/// <summary>İsteği yapan kullanıcı. WebAPI katmanı JWT'den doldurur; iş katmanı sadece bu arayüzü bilir.</summary>
public interface ICurrentUser
{
    int Id { get; }
    bool IsAuthenticated { get; }
    bool IsEngineer { get; }
    /// <summary>Sistem Yöneticisi.</summary>
    bool IsAdmin { get; }
    string? Name { get; }
}
