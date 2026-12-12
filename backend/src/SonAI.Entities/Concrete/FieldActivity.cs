using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Modül 2: Araziye yapılan uygulama kaydı.</summary>
public class FieldActivity : BaseEntity
{
    public int FieldId { get; set; }
    public Field? Field { get; set; }
    public ActivityType Type { get; set; }
    public DateOnly Date { get; set; }
    public string? Product { get; set; }
    public string? Dose { get; set; }
    public string? Note { get; set; }
    public string? PhotoUrl { get; set; }
}
