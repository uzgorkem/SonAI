using SonAI.Core.Entities;

namespace SonAI.Entities.Concrete;

/// <summary>Yer adı → koordinat önbelleği (il / ilçe / mahalle). Dış servise aynı yer için tekrar gidilmez.</summary>
public class GeoPlace : BaseEntity
{
    /// <summary>"06|Polatlı|Avşar Mahallesi" biçiminde anahtar.</summary>
    public string Key { get; set; } = "";
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    /// <summary>nominatim / bulunamadi</summary>
    public string Source { get; set; } = "";
}
