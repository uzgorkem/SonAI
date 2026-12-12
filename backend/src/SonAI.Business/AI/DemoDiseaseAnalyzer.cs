using System.Globalization;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.AI;

/// <summary>Demo analizci: fotoğrafı gerçekten işlemez. Ürün ve yazılan belirtileri hastalık rehberiyle
/// anahtar kelime bazında eşleştirip gerçekçi bir sonuç listesi üretir.</summary>
public class DemoDiseaseAnalyzer(IDiseaseGuideDal guideDal) : IDiseaseAnalyzer
{
    public string ProviderName => "demo";

    private static readonly string[] Keywords =
    {
        "leke", "halka", "sarı", "sarar", "pas", "püstül", "delik", "kurt", "küf", "beyaz", "kuru", "kahverengi",
        "galeri", "çürü", "solgun", "yanık", "yanmış", "siyah", "döküm", "dökül", "emgi", "başak", "meyve", "yaprak", "gövde", "kök"
    };

    public async Task<List<AiCandidateDto>> AnalyzeAsync(string crop, string? symptoms, string? photoUrl)
    {
        var tr = CultureInfo.GetCultureInfo("tr-TR");
        var guides = await guideDal.GetListAsync(g => g.Crop == crop);
        var text = (symptoms ?? "").ToLower(tr);
        var userKeys = Keywords.Where(k => text.Contains(k)).ToList();
        var seed = HashCode.Combine(crop, symptoms, photoUrl);

        var scored = guides.Select(g =>
        {
            var gtext = (g.Symptoms + " " + g.Name).ToLower(tr);
            var hits = userKeys.Count(k => gtext.Contains(k));
            var jitter = new Random(seed ^ g.Id).NextDouble() * 0.6;
            return (Guide: g, Score: 1 + hits * 2 + jitter);
        }).OrderByDescending(x => x.Score).Take(3).ToList();

        var list = scored.Select(x => (x.Guide.Name, Kind: x.Guide.Kind == ThreatKind.Hastalik ? "Hastalık" : "Zararlı",
            x.Score, Desc: x.Guide.Symptoms, Steps: SplitSteps(x.Guide.Control))).ToList();
        list.Add(("Besin eksikliği / fizyolojik bozukluk", "Fizyolojik", 0.8,
            "Sararma veya renk değişimi bazen hastalık değil, besin eksikliği ya da su stresinden kaynaklanır.",
            new List<string> { "Toprak ve yaprak analizi yaptırın.", "Sulama düzenini kontrol edin." }));

        var total = list.Sum(x => x.Score);
        return list.Select(x => new AiCandidateDto(x.Name, x.Kind, Math.Round(x.Score / total, 2), x.Desc, x.Steps))
            .OrderByDescending(x => x.Confidence).ToList();
    }

    private static List<string> SplitSteps(string control) =>
        control.Split(new[] { ',', '.', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(s => s.Length > 3).Select(s => char.ToUpper(s[0], CultureInfo.GetCultureInfo("tr-TR")) + s[1..] + ".").Take(4).ToList();
}
