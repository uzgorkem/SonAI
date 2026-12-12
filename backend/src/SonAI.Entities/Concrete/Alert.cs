using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Modül 4: Mühendisin yayınladığı erken uyarı / risk duyurusu.
/// Crop veya District boş ise herkese gösterilir.</summary>
public class Alert : BaseEntity
{
    public int CreatedById { get; set; }
    public User? CreatedBy { get; set; }
    public string Title { get; set; } = "";
    public string Message { get; set; } = "";
    public string? Crop { get; set; }
    public string? District { get; set; }
    public AlertSeverity Severity { get; set; }
    public DateOnly ValidUntil { get; set; }
}
