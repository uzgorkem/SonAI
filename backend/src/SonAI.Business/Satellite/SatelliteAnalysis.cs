using System.Globalization;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Satellite;

/// <summary>Uydu serisinden durum tespiti. Yalnızca ne olduğunu söyler; sulama ya da gübre önerisi vermez.</summary>
public static class SatelliteAnalysis
{
    private static readonly CultureInfo Tr = CultureInfo.GetCultureInfo("tr-TR");

    public static List<SatelliteFindingDto> Evaluate(IReadOnlyList<SatellitePointDto> series, double dropPercent, DateOnly today)
    {
        var findings = new List<SatelliteFindingDto>();
        if (series.Count == 0) return findings;
        var s = series.OrderBy(p => p.Date).ToList();
        var latest = s[^1];

        var prev = Previous(s);
        if (prev != null)
        {
            var days = latest.Date.DayNumber - prev.Date.DayNumber;
            var span = days is >= 12 and <= 16 ? "son 2 haftada" : $"son {days} günde";
            Drop(findings, "ndvi", "Bitki gelişimi", prev.Ndvi, latest.Ndvi, dropPercent, span,
                "Yeşillik belirgin azaldı. Hastalık, zararlı, don ya da susuzluk olabilir; tarlada kontrol edilmesi iyi olur.");
            Drop(findings, "ndre", "Yaprak rengi (klorofil)", prev.Ndre, latest.Ndre, dropPercent, span,
                "Yapraklardaki yeşil renk maddesi azaldı; sararma başlamış olabilir.");
            // Nem (NDMI) sıfır çevresinde gezebildiği için yüzde yerine mutlak fark kullanılır.
            var nd = prev.Ndmi - latest.Ndmi;
            if (nd >= 0.08)
                findings.Add(new SatelliteFindingDto("ndmi", nd >= 0.15 ? "Acil" : "Onemli", "Bitkideki nem azaldı",
                    $"Bitkideki nem {span} {F(prev.Ndmi)} → {F(latest.Ndmi)} seviyesine indi.", null));
        }

        var age = today.DayNumber - latest.Date.DayNumber;
        if (age > 21)
            findings.Add(new SatelliteFindingDto("info", "Bilgi", "Yeni uydu görüntüsü yok",
                $"Son bulutsuz görüntü {latest.Date.ToString("d MMMM", Tr)} tarihli. Bulut nedeniyle daha yeni görüntü alınamadı.", null));

        return findings.OrderBy(f => f.Severity switch { "Acil" => 0, "Onemli" => 1, _ => 2 }).ToList();
    }

    /// <summary>Karşılaştırma noktası: son görüntüden 10-21 gün önceki, 14. güne en yakın bulutsuz görüntü.</summary>
    public static SatellitePointDto? Previous(IReadOnlyList<SatellitePointDto> series)
    {
        if (series.Count == 0) return null;
        var latest = series.MaxBy(p => p.Date)!;
        return series.Where(p => p.Date <= latest.Date.AddDays(-10) && p.Date >= latest.Date.AddDays(-21))
            .OrderBy(p => Math.Abs(latest.Date.DayNumber - p.Date.DayNumber - 14)).FirstOrDefault();
    }

    private static void Drop(List<SatelliteFindingDto> list, string index, string name, double prev, double cur, double threshold, string span, string hint)
    {
        if (prev < 0.15) return; // çıplak toprakta oransal değişim anlamsız
        var pct = (prev - cur) / prev * 100;
        if (pct < threshold) return;
        list.Add(new SatelliteFindingDto(index, pct >= threshold + 10 ? "Acil" : "Onemli",
            $"{name} {span} %{Math.Round(pct, 0).ToString(Tr)} düştü",
            $"{F(prev)} → {F(cur)}. {hint}", Math.Round(-pct, 1)));
    }

    private static string F(double v) => v.ToString("0.00", Tr);
}
