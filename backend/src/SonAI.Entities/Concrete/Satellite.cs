using SonAI.Core.Entities;

namespace SonAI.Entities.Concrete;

/// <summary>Tarla sağlığı: bir arazinin bulutsuz bir uydu geçişindeki (Sentinel-2) ortalama indeks değerleri.
/// Var olan tablolara dokunmaz; arazi silinince kendi kayıtları da silinir.</summary>
public class FieldSatelliteObservation : BaseEntity
{
    public int FieldId { get; set; }
    public Field? Field { get; set; }
    /// <summary>Uydu görüntüsünün çekildiği gün (UTC).</summary>
    public DateOnly Date { get; set; }
    /// <summary>Bitki gelişimi (yeşillik).</summary>
    public double Ndvi { get; set; }
    /// <summary>Yaprak klorofili / azot durumu.</summary>
    public double Ndre { get; set; }
    /// <summary>Bitkideki su (nem).</summary>
    public double Ndmi { get; set; }
    /// <summary>Arazide bulutsuz piksel oranı (0-1).</summary>
    public double ClearRatio { get; set; }
    /// <summary>Renkli harita görüntüleri (PNG, arazi sınırına kırpılmış). Yalnızca son görüntülerde dolu.</summary>
    public byte[]? NdviPng { get; set; }
    public byte[]? NdrePng { get; set; }
    public byte[]? NdmiPng { get; set; }
    /// <summary>Görüntünün kapsadığı alan: güney, batı, kuzey, doğu.</summary>
    public double? South { get; set; }
    public double? West { get; set; }
    public double? North { get; set; }
    public double? East { get; set; }
}

/// <summary>Arazi başına uydu güncelleme durumu (haftalık takvim ve son hata).</summary>
public class FieldSatelliteState : BaseEntity
{
    public int FieldId { get; set; }
    public Field? Field { get; set; }
    public DateTime? LastCheckedAt { get; set; }
    public DateTime? LastSuccessAt { get; set; }
    public string? LastError { get; set; }
}
