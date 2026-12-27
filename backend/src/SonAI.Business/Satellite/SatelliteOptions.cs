namespace SonAI.Business.Satellite;

/// <summary>Uydu (Sentinel-2) ayarları. Render'da: Satellite__Enabled, Satellite__ClientId, Satellite__ClientSecret.</summary>
public class SatelliteOptions
{
    /// <summary>Açma/kapama düğmesi. false iken Tarla Sağlığı uydu bölümü gizlenir ve hiçbir istek atılmaz.</summary>
    public bool Enabled { get; set; } = true;
    /// <summary>Copernicus Data Space (Sentinel Hub) OAuth istemci bilgileri.</summary>
    public string? ClientId { get; set; }
    public string? ClientSecret { get; set; }
    public string ApiUrl { get; set; } = "https://sh.dataspace.copernicus.eu/";
    public string TokenUrl { get; set; } = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
    /// <summary>Her arazi kaç günde bir güncellenir (uydu 2-3 günde bir geçer).</summary>
    public int RefreshDays { get; set; } = 2;
    /// <summary>İlk çekimde geriye dönük kaç gün alınır.</summary>
    public int BackfillDays { get; set; } = 180;
    /// <summary>Kaydedilen çekimler kaç gün saklanır.</summary>
    public int KeepScenesDays { get; set; } = 90;
    /// <summary>Bir turda en fazla kaç arazi güncellenir (aylık kota için).</summary>
    public int MaxFieldsPerRun { get; set; } = 40;
    /// <summary>Düşüş uyarısı eşiği (%).</summary>
    public double DropPercent { get; set; } = 15;

    public bool HasCredentials => !string.IsNullOrWhiteSpace(ClientId) && !string.IsNullOrWhiteSpace(ClientSecret);
}
