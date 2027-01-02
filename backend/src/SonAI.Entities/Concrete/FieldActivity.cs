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
    /// <summary>Miktar ve birim (ör. 50 kg, 2 litre, 300 ml/da).</summary>
    public decimal? Quantity { get; set; }
    public string? Unit { get; set; }
    /// <summary>Mühendis geri bildirimi: durum, not, kim ve ne zaman.</summary>
    public ActivityReview? ReviewStatus { get; set; }
    public string? EngineerNote { get; set; }
    public int? ReviewedById { get; set; }
    public string? ReviewerName { get; set; }
    public DateTime? ReviewedAt { get; set; }
}
