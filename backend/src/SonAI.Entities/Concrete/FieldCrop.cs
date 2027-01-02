using SonAI.Core.Entities;

namespace SonAI.Entities.Concrete;

/// <summary>Mahsul: bir araziye ekilen ürün ve dönemi. Arazinin "güncel ürünü" en son ekilen mahsulden gelir.</summary>
public class FieldCrop : BaseEntity, IAuditable
{
    public int FieldId { get; set; }
    public Field? Field { get; set; }
    public string Name { get; set; } = "";
    public string? Variety { get; set; }
    public DateOnly PlantingDate { get; set; }
    public DateOnly? ExpectedHarvestDate { get; set; }
    public string? Note { get; set; }
}
