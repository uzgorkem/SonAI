using SonAI.Core.Entities;

namespace SonAI.Entities.Concrete;

/// <summary>Modül 7: Fotoğraftan yapılan hastalık analizi.</summary>
public class AiAnalysis : BaseEntity
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public int? FieldId { get; set; }
    public Field? Field { get; set; }
    public string Crop { get; set; } = "";
    public string? Symptoms { get; set; }
    public string? PhotoUrl { get; set; }
    public string TopDiagnosis { get; set; } = "";
    public double Confidence { get; set; }
    /// <summary>Olası teşhis listesi (JSON).</summary>
    public string ResultJson { get; set; } = "[]";
    public string Provider { get; set; } = "demo";
}
