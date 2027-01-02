using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Modül 1: Haritada işaretlenen arazi.</summary>
public class Field : BaseEntity
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public string Name { get; set; } = "";
    public string? Village { get; set; }
    /// <summary>İl adı (ör. Ankara).</summary>
    public string? City { get; set; }
    public string? District { get; set; }
    public string Crop { get; set; } = "";
    public DateOnly? PlantingDate { get; set; }
    public decimal AreaDecare { get; set; }
    public IrrigationType IrrigationType { get; set; }
    public string? Note { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    /// <summary>Arazi sınırı: [[enlem, boylam], ...] JSON. Alan ve merkez bu poligondan hesaplanır.</summary>
    public string? BoundaryJson { get; set; }
    public List<FieldActivity> Activities { get; set; } = new();
    public List<FieldCrop> Crops { get; set; } = new();
}
