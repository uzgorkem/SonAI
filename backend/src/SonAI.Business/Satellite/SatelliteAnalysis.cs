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
        if (latest.Ndvi < BareNdvi)
        {
            // Hasat ya da çıplak toprak: düşüş uyarısı vermek yanıltıcı olur.
            if (prev != null && prev.Ndvi >= 0.4)
                findings.Add(new SatelliteFindingDto("ndvi", "Bilgi", "Tarla boş görünüyor",
                    $"Bitki gelişimi {F(prev.Ndvi)} → {F(latest.Ndvi)}. Hasat yapıldıysa bu beklenen bir durum.", null));
            prev = null;
        }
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

    /// <summary>Bitki örtüsü yok sayılan gelişim (NDVI) sınırı: hasat edilmiş ya da ekilmemiş tarla.</summary>
    public const double BareNdvi = 0.25;

    /// <summary>Kart özeti. Puan yalnızca uydudan hesaplanır: 100'den 2 haftalık gelişim düşüşünün (%) 1,5 katı,
    /// klorofil düşüşü ve nem kaybı düşülür. Sorun: acil tespit ya da puan &lt; 60; Dikkat: önemli tespit ya da puan &lt; 80.</summary>
    public static SatelliteHealthDto? Summarize(IReadOnlyList<SatellitePointDto> series, IReadOnlyList<SatelliteFindingDto> findings)
    {
        if (series.Count == 0) return null;
        var latest = series.MaxBy(p => p.Date)!;
        if (latest.Ndvi < BareNdvi)
            return new SatelliteHealthDto("Bos", 0, "Tarlada bitki örtüsü görünmüyor (hasat edilmiş ya da henüz çıkış olmamış).");
        var prev = Previous(series);
        double score = 100;
        if (prev != null)
        {
            if (prev.Ndvi >= 0.15) score -= 1.5 * Math.Max(0, (prev.Ndvi - latest.Ndvi) / prev.Ndvi * 100);
            if (prev.Ndre >= 0.15) score -= 0.5 * Math.Max(0, (prev.Ndre - latest.Ndre) / prev.Ndre * 100);
            score -= 50 * Math.Max(0, prev.Ndmi - latest.Ndmi);
        }
        var s = (int)Math.Clamp(Math.Round(score), 0, 100);
        var top = findings.FirstOrDefault(f => f.Severity != "Bilgi");
        var level = top?.Severity == "Acil" || s < 60 ? "Sorun" : top != null || s < 80 ? "Dikkat" : "Iyi";
        var sentence = top != null ? top.Title + "."
            : prev == null ? $"Bitki gelişimi {F(latest.Ndvi)}. Karşılaştırma için yeterli görüntü yok."
            : latest.Ndvi >= prev.Ndvi ? $"Bitki gelişimi {F(prev.Ndvi)} → {F(latest.Ndvi)}, artıyor. Sorun görülmedi."
            : $"Bitki gelişimi {F(latest.Ndvi)}, belirgin bir düşüş yok.";
        return new SatelliteHealthDto(level, s, sentence);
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
