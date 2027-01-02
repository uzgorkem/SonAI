using System.Globalization;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Planning;

/// <summary>Destek/hibe/sigorta programına uygunluk ön kontrolü. Kesin karar değildir: il/ilçe müdürlüğü ya da
/// sigorta acentesi son kararı verir. Bilinmeyen bilgi (ör. doğum yılı girilmemiş) "Bilgi eksik" olarak döner.</summary>
public static class SupportEligibility
{
    private static readonly CultureInfo Tr = CultureInfo.GetCultureInfo("tr-TR");

    public static string Norm(string? s) => (s ?? "").Trim().ToLower(Tr);
    public static List<string> Split(string? csv) =>
        (csv ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();

    public static EligibilityDto Evaluate(SupportProgram p, User u, FarmProfile? profile, IReadOnlyList<Field> fields, DateOnly today)
    {
        var checks = new List<EligibilityCheckDto>();
        var crops = Split(p.Crops).Select(Norm).ToHashSet();
        var provinces = Split(p.Provinces).Select(Norm).ToHashSet();

        // Ürün: kapsamdaki ürünlerden en az biri ekili olmalı.
        var matching = fields.Where(f => crops.Count == 0 || crops.Contains(Norm(f.Crop))).ToList();
        if (crops.Count > 0)
        {
            if (fields.Count == 0) checks.Add(new("Ürün", null, "Henüz arazi eklemediniz; ektiğiniz ürüne göre kontrol edilecek."));
            else if (matching.Count > 0) checks.Add(new("Ürün", true, $"{string.Join(", ", matching.Select(f => f.Crop).Distinct())} kapsamda."));
            else checks.Add(new("Ürün", false, $"Ektiğiniz ürünler kapsamda değil. Kapsam: {Split(p.Crops).Count} ürün."));
        }

        // İl: kullanıcının ya da kapsamdaki arazilerinin ili listede olmalı.
        if (provinces.Count > 0)
        {
            var mine = matching.Select(f => f.City).Append(u.City).Where(c => !string.IsNullOrWhiteSpace(c)).Select(c => c!).Distinct().ToList();
            var hit = mine.FirstOrDefault(c => provinces.Contains(Norm(c)));
            if (hit != null) checks.Add(new("İl", true, $"{hit} kapsamda."));
            else if (mine.Count == 0) checks.Add(new("İl", null, "İliniz bilinmiyor."));
            else checks.Add(new("İl", false, $"{string.Join(", ", mine)} bu programın illeri arasında değil."));
        }

        if (p.MinDecare is > 0)
        {
            var total = matching.Sum(f => f.AreaDecare);
            if (fields.Count == 0) checks.Add(new("Alan", null, $"En az {p.MinDecare:0.#} dönüm gerekiyor."));
            else checks.Add(new("Alan", total >= p.MinDecare, total >= p.MinDecare
                ? $"{total:0.#} dönüm (en az {p.MinDecare:0.#})."
                : $"{total:0.#} dönüm; en az {p.MinDecare:0.#} dönüm gerekiyor."));
        }

        if (p.MinAge != null || p.MaxAge != null)
        {
            var range = p.MinAge != null && p.MaxAge != null ? $"{p.MinAge}-{p.MaxAge} yaş" : p.MinAge != null ? $"en az {p.MinAge} yaş" : $"en çok {p.MaxAge} yaş";
            if (profile?.BirthYear == null) checks.Add(new("Yaş", null, $"{range} şartı var. Doğum yılınızı girin."));
            else
            {
                var age = today.Year - profile.BirthYear.Value;
                var ok = (p.MinAge == null || age >= p.MinAge) && (p.MaxAge == null || age <= p.MaxAge);
                checks.Add(new("Yaş", ok, ok ? $"{age} yaş ({range})." : $"{age} yaş; {range} şartı var."));
            }
        }

        if (p.RequiresCks)
        {
            checks.Add(profile?.CksRegistered switch
            {
                true => new("ÇKS kaydı", true, "Çiftçi Kayıt Sistemi kaydınız var."),
                false => new("ÇKS kaydı", false, "Çiftçi Kayıt Sistemi (ÇKS) kaydı gerekiyor. İl/ilçe tarım müdürlüğüne başvurun."),
                _ => new("ÇKS kaydı", null, "ÇKS kaydınız olup olmadığını belirtin."),
            });
        }

        var status = checks.Any(c => c.Ok == false) ? EligibilityStatus.UygunDegil
            : checks.Any(c => c.Ok == null) ? EligibilityStatus.BilgiEksik : EligibilityStatus.Uygun;
        return new EligibilityDto(status, checks, matching.Select(f => f.Name).ToList());
    }

    /// <summary>Başvuru dönemi: Yakinda, Acik, Kapandi ya da Belirsiz (tarih açıklanmadı). DaysLeft: açıksa bitişe, yakındaysa başlangıca kalan gün.</summary>
    public static (string Phase, int? DaysLeft) Phase(SupportProgram p, DateOnly today)
    {
        if (p.ApplyEnd is { } end && end < today) return ("Kapandi", null);
        if (p.ApplyStart is { } start && start > today) return ("Yakinda", start.DayNumber - today.DayNumber);
        if (p.ApplyEnd is { } e) return ("Acik", e.DayNumber - today.DayNumber);
        return p.ApplyStart != null ? ("Acik", null) : ("Belirsiz", null);
    }
}
