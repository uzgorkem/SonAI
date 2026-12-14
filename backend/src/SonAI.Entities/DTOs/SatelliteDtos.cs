namespace SonAI.Entities.DTOs;

/// <summary>Bir uydu geçişindeki arazi ortalamaları. Ndvi: bitki gelişimi, Ndre: yaprak klorofili, Ndmi: bitkideki nem.</summary>
public record SatellitePointDto(DateOnly Date, double Ndvi, double Ndre, double Ndmi);

/// <summary>Durum tespiti (öneri değil). Severity: Acil, Onemli, Bilgi.</summary>
public record SatelliteFindingDto(string Index, string Severity, string Title, string Message, double? ChangePercent);

/// <summary>Renkli harita: PNG'ler data URL olarak, kapsadığı alanla birlikte. Renkler tarla ortalamasına göredir.</summary>
public record SatelliteMapDto(DateOnly Date, double South, double West, double North, double East,
    string? Ndvi, string? Ndre, string? Ndmi, SatellitePointDto Mean);

/// <summary>Status: ok, waiting (veri bekleniyor), no_boundary, error.</summary>
public record SatelliteReportDto(bool Enabled, bool IsDemo, string Status, string? StatusMessage,
    DateTime? LastCheckedAt, DateTime? NextCheckAt, SatellitePointDto? Latest,
    List<SatellitePointDto> Series, SatelliteMapDto? Map, List<SatelliteFindingDto> Findings);

public record SatelliteProblemDto(int FieldId, string FieldName, string FarmerName, string Crop, string? Village,
    DateOnly Date, double Ndvi, SatelliteFindingDto Finding);

public record SatelliteProblemsDto(bool Enabled, bool IsDemo, List<SatelliteProblemDto> Items);

/// <summary>Genel bakış satırı. Status: ok, waiting, no_boundary. NdviChange: ~2 hafta öncesine göre fark.</summary>
public record SatelliteFieldSummaryDto(int FieldId, string FieldName, int FarmerId, string FarmerName, string Crop, string? Village,
    string Status, SatellitePointDto? Latest, double? NdviChange, SatelliteFindingDto? Finding);

public record SatelliteOverviewDto(bool Enabled, bool IsDemo, List<SatelliteFieldSummaryDto> Items);
