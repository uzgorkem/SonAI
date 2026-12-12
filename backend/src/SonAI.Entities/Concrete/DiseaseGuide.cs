using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Modül 4: Ürün bazlı hastalık / zararlı rehberi.</summary>
public class DiseaseGuide : BaseEntity
{
    public string Crop { get; set; } = "";
    public string Name { get; set; } = "";
    public ThreatKind Kind { get; set; }
    public string Symptoms { get; set; } = "";
    public string RiskPeriod { get; set; } = "";
    public string Control { get; set; } = "";
}
