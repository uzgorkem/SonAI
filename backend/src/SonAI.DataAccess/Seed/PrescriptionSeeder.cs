using Microsoft.EntityFrameworkCore;
using SonAI.DataAccess.Concrete.EntityFramework;
using SonAI.Entities.Concrete;
using SonAI.Entities.Enums;

namespace SonAI.DataAccess.Seed;

/// <summary>
/// Reçete modülü demo verisi. Katalog boşsa çalışır (mevcut veritabanlarına da eklenir).
/// UYARI: Ruhsat, doz ve PHI değerleri gösterim amaçlıdır; Tarım ve Orman Bakanlığı BKÜ veri tabanından alınmamıştır.
/// </summary>
public static class PrescriptionSeeder
{
    public static async Task SeedAsync(SonAIContext db)
    {
        if (await db.Set<Product>().AnyAsync()) return;
        var users = await db.Set<User>().ToListAsync();
        var fields = await db.Set<Field>().ToListAsync();
        User? U(string mail) => users.FirstOrDefault(u => u.Email == mail);
        Field? F(string name) => fields.FirstOrDefault(f => f.Name == name);
        var eng = U("muhendis@sonai.app");

        ProductRegistration R(string crop, string? target, decimal min, decimal max, int phi = 0) =>
            new() { Crop = crop, Target = target, MinDosePerDecare = min, MaxDosePerDecare = max, PhiDays = phi };
        Product Ilac(string name, string cat, string ai, string moa, string unit, string maker, params ProductRegistration[] regs) =>
            new() { Name = name, Type = ProductType.Ilac, Category = cat, ActiveIngredient = ai, ModeOfActionGroup = moa, Unit = unit, Manufacturer = maker, Registrations = regs.ToList() };
        Product Gubre(string name, string cat, decimal n, decimal p, decimal k, params ProductRegistration[] regs) =>
            new() { Name = name, Type = ProductType.Gubre, Category = cat, NitrogenPercent = n, PhosphorusPercent = p, PotassiumPercent = k, Unit = "kg", Manufacturer = "Demo Gübre A.Ş.", Registrations = regs.ToList() };
        Product Tohum(string name, string crop, string variety, string cat, string unit, decimal min, decimal max) =>
            new() { Name = name, Type = ProductType.Tohum, Crop = crop, Variety = variety, Category = cat, Unit = unit, Manufacturer = "Demo Tohumculuk", Registrations = { R(crop, null, min, max) } };

        var delta = Ilac("Deltametrin 25 EC", "İnsektisit", "Deltametrin", "IRAC 3A", "ml", "Demo Agro",
            R("Buğday", "Süne", 30, 50, 14), R("Elma", "Elma içkurdu", 40, 60, 7), R("Mısır", "Mısır koçan kurdu", 30, 50, 21));
        var lambda = Ilac("Lambda-cyhalothrin 5 EC", "İnsektisit", "Lambda-cyhalothrin", "IRAC 3A", "ml", "Demo Agro",
            R("Buğday", "Süne", 15, 25, 14), R("Ceviz", "Ceviz içkurdu", 40, 60, 14));
        var spine = Ilac("Spinetoram 25 WG", "İnsektisit", "Spinetoram", "IRAC 5", "g", "Demo Kimya",
            R("Domates", "Domates güvesi (Tuta absoluta)", 10, 15, 3), R("Elma", "Elma içkurdu", 20, 30, 7));
        var klor = Ilac("Klorantraniliprol 200 SC", "İnsektisit", "Klorantraniliprol", "IRAC 28", "ml", "Demo Kimya",
            R("Domates", "Domates güvesi (Tuta absoluta)", 15, 20, 1), R("Elma", "Elma içkurdu", 15, 25, 14), R("Mısır", "Mısır koçan kurdu", 10, 15, 14));
        var tebu = Ilac("Tebukonazol 250 EW", "Fungisit", "Tebukonazol", "FRAC 3", "ml", "Demo Agro",
            R("Buğday", "Sarı pas", 50, 75, 35), R("Elma", "Karaleke", 30, 40, 14));
        var azok = Ilac("Azoksistrobin 250 SC", "Fungisit", "Azoksistrobin", "FRAC 11", "ml", "Demo Kimya",
            R("Domates", "Domates mildiyösü", 60, 80, 7), R("Domates", "Erken yanıklık", 60, 80, 7), R("Nohut", "Nohut antraknozu", 80, 100, 21), R("Buğday", "Sarı pas", 80, 100, 35));
        var bakir = Ilac("Bakır hidroksit 50 WP", "Fungisit / Bakterisit", "Bakır hidroksit", "FRAC M01", "g", "Demo Agro",
            R("Domates", "Domates mildiyösü", 150, 250, 7), R("Ceviz", "Ceviz yaprak lekesi (Antraknoz)", 200, 300, 21), R("Elma", "Ateş yanıklığı", 150, 200, 21));
        var d24 = Ilac("2,4-D amin 500 SL", "Herbisit", "2,4-D amin tuzu", "HRAC 4 (O)", "ml", "Demo Kimya",
            R("Buğday", "Geniş yapraklı yabancı otlar", 100, 150, 0));
        var mankozeb = Ilac("Mankozeb 80 WP", "Fungisit", "Mankozeb", "FRAC M03", "g", "Demo Agro",
            R("Elma", "Karaleke", 150, 200, 28), R("Domates", "Erken yanıklık", 200, 250, 7));

        var ure = Gubre("Üre %46", "Azotlu", 46, 0, 0, R("Buğday", null, 15, 25), R("Mısır", null, 20, 35));
        var dap = Gubre("DAP 18-46-0", "Fosforlu", 18, 46, 0, R("Buğday", null, 15, 20), R("Nohut", null, 10, 15), R("Mısır", null, 20, 25));
        var g20 = Gubre("20-20-0 Kompoze", "Kompoze", 20, 20, 0, R("Buğday", null, 20, 30));
        var g15 = Gubre("15-15-15 Kompoze", "Kompoze", 15, 15, 15, R("Domates", null, 30, 50), R("Elma", null, 40, 60), R("Ceviz", null, 40, 60));
        var as21 = Gubre("Amonyum Sülfat %21", "Azotlu", 21, 0, 0, R("Buğday", null, 20, 30), R("Elma", null, 30, 50));
        var can26 = Gubre("CAN %26", "Azotlu", 26, 0, 0, R("Buğday", null, 15, 25), R("Mısır", null, 20, 30));

        var bezostaja = Tohum("Bezostaja-1 (Sertifikalı)", "Buğday", "Bezostaja-1", "Sertifikalı", "kg", 18, 22);
        var esperia = Tohum("Esperia (Sertifikalı)", "Buğday", "Esperia", "Sertifikalı", "kg", 18, 24);
        var misir = Tohum("Mısır Hibrit DM-650", "Mısır", "DM-650", "Hibrit", "kg", 2, 3);
        var azkan = Tohum("Nohut Azkan", "Nohut", "Azkan", "Sertifikalı", "kg", 10, 14);
        var fide = Tohum("Domates Fidesi H-2274", "Domates", "H-2274", "Hibrit fide", "adet", 2500, 3000);

        db.AddRange(delta, lambda, spine, klor, tebu, azok, bakir, d24, mankozeb, ure, dap, g20, g15, as21, can26, bezostaja, esperia, misir, azkan, fide);
        await db.SaveChangesAsync();

        var mehmet = U("mehmet@sonai.app"); var hasan = U("hasan@sonai.app"); var fatma = U("fatma@sonai.app"); var ali = U("ali@sonai.app"); var emine = U("emine@sonai.app");
        var f1 = F("Yassıhüyük Tarla"); var f3 = F("Oyaca Üst Tarla"); var f4 = F("Karaşar Seralar"); var f6 = F("Bayram Köyü Bahçe"); var f7 = F("Esenboğa Tarla");
        if (eng == null || mehmet == null || hasan == null || fatma == null || ali == null || emine == null || f1 == null || f3 == null || f4 == null || f6 == null || f7 == null) return;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var now = DateTime.UtcNow;
        StockItem S(User u, Product p, string batch, decimal q, int expiryDays) => new() { UserId = u.Id, ProductId = p.Id, BatchNo = batch, Quantity = q, ExpiryDate = today.AddDays(expiryDays) };
        db.AddRange(
            S(mehmet, d24, "24D-2401", 4000, 400), S(mehmet, delta, "DLT-2405", 1500, 300), S(mehmet, tebu, "TBK-2410", 7000, 500), S(mehmet, lambda, "LCY-2311", 2500, 200),
            S(mehmet, ure, "URE-25", 2000, 700), S(mehmet, delta, "DLT-2201", 400, -40),
            S(hasan, ure, "URE-25B", 1800, 700), S(hasan, tebu, "TBK-2402", 3000, 25),
            S(fatma, azok, "AZK-2406", 600, 365), S(fatma, azok, "AZK-2203", 500, -90), S(fatma, bakir, "BKR-2205", 1500, -15), S(fatma, g15, "NPK-25", 300, 900),
            S(ali, mankozeb, "MNK-2404", 1000, 250), S(ali, g15, "NPK-25C", 500, 900),
            S(emine, azok, "AZK-2408", 2000, 400), S(emine, dap, "DAP-25", 500, 800));

        PrescriptionTemplate T(string name, string crop, string? target, int days, string note, params (Product p, decimal d)[] items) => new()
        { Name = name, Crop = crop, Target = target, ValidDays = days, Note = note, CreatedById = eng.Id, Items = items.Select(i => new PrescriptionTemplateItem { ProductId = i.p.Id, DosePerDecare = i.d }).ToList() };
        db.AddRange(
            T("Buğday sarı pas – triazol", "Buğday", "Sarı pas", 10, "Bayrak yaprak döneminde, ilk püstüller görülünce.", (tebu, 60)),
            T("Buğday süne – ergin dönemi", "Buğday", "Süne", 7, "Ekonomik zarar eşiği aşıldığında. Rotasyon için piretroit dışı seçenekleri değerlendirin.", (delta, 40)),
            T("Domates mildiyö – koruyucu", "Domates", "Domates mildiyösü", 14, "Nemli dönemde 7-10 gün arayla.", (bakir, 200)),
            T("Buğday üst gübre (kardeşlenme)", "Buğday", null, 21, "Yağış öncesi, kardeşlenme döneminde.", (ure, 20)));

        PrescriptionItem I(Product p, decimal dose, decimal area, decimal applied = 0) => new() { ProductId = p.Id, DosePerDecare = dose, TotalQuantity = dose * area, AppliedQuantity = applied };
        Prescription P(Field f, string? target, decimal area, PrescriptionStatus st, int fromDays, int validDays, string note, params PrescriptionItem[] items) => new()
        {
            FieldId = f.Id, Crop = f.Crop, Target = target, AreaDecare = area, Status = st, ValidFrom = today.AddDays(fromDays), ValidUntil = today.AddDays(fromDays + validDays),
            Note = note, CreatedById = eng.Id, ApprovedById = st == PrescriptionStatus.Taslak ? null : eng.Id, ApprovedAt = st == PrescriptionStatus.Taslak ? null : now.AddDays(fromDays),
            CreatedAt = now.AddDays(fromDays - 1), Items = items.ToList()
        };
        PrescriptionApplication A(User by, int daysAgo, decimal area, double lat, double lon, double dist, double wind, double temp, double rain, bool risk, string flags, string? note, params (Product p, decimal q, decimal presc)[] items) => new()
        {
            AppliedById = by.Id, AppliedAt = now.AddDays(-daysAgo).Date.AddHours(6), AreaDecare = area, Latitude = lat, Longitude = lon, DistanceToFieldM = dist, GpsInsideField = true,
            WindKmh = wind, TempC = temp, RainMm = rain, WeatherRisk = risk, FlagsJson = flags, Note = note, CreatedAt = now.AddDays(-daysAgo),
            Items = items.Select(i => { var dose = Math.Round(i.q / area, 3); return new ApplicationItem { ProductId = i.p.Id, Quantity = i.q, DosePerDecare = dose, PrescribedDosePerDecare = i.presc, DeviationPercent = Math.Round((dose - i.presc) / i.presc * 100, 1) }; }).ToList()
        };

        // Mehmet – buğday: herbisit (tamamlandı), süne (tamamlandı, piretroit), sarı pas (onaylı, uygulanmayı bekliyor)
        var p1 = P(f1, "Geniş yapraklı yabancı otlar", 85, PrescriptionStatus.Tamamlandi, -50, 10, "Kardeşlenme sonu, sapa kalkmadan önce.", I(d24, 120, 85, 10200));
        p1.AppliedAreaDecare = 85;
        p1.Applications.Add(A(mehmet, 46, 85, 39.6265, 32.0590, 85, 8, 14, 0, false, "[]", "Sabah erken uygulandı.", (d24, 10200, 120)));
        var p2 = P(f1, "Süne", 85, PrescriptionStatus.Tamamlandi, -22, 7, "Ergin süne yoğunluğu eşiğin üstünde.", I(delta, 40, 85, 3910));
        p2.AppliedAreaDecare = 85;
        p2.Applications.Add(A(mehmet, 20, 85, 39.6259, 32.0575, 60, 11, 22, 0, false,
            "[{\"level\":\"Uyari\",\"code\":\"DOZ_SAPMA\",\"message\":\"Deltametrin 25 EC: uygulanan doz reçeteden %+15 farklı.\"}]", null, (delta, 3910, 40)));
        var p3 = P(f1, "Sarı pas", 85, PrescriptionStatus.Onaylandi, -1, 10, "Bayrak yaprakta ilk püstüller görüldü.", I(tebu, 60, 85));

        // Fatma – domates sera: mildiyö, kısmen uygulandı, son uygulama 2 gün önce (PHI 7 gün → hasat engelli)
        var p4 = P(f4, "Domates mildiyösü", 6, PrescriptionStatus.KismenUygulandi, -3, 10, "Sera havalandırmasını artırın.", I(azok, 70, 6, 290));
        p4.AppliedAreaDecare = 4;
        p4.Applications.Add(A(fatma, 2, 4, 40.1694, 31.9205, 40, 18, 27, 0, true,
            "[{\"level\":\"Uyari\",\"code\":\"HAVA_RISK\",\"message\":\"Uygulama riskli hava koşulunda yapıldı: rüzgar 18 km/sa.\"},{\"level\":\"Bilgi\",\"code\":\"FOTO_YOK\",\"message\":\"Uygulama fotoğrafı eklenmedi.\"}]",
            "1. tünel tamamlandı.", (azok, 290, 70)));

        // Hasan – buğday üst gübre (onaylı)
        var p5 = P(f3, null, 120, PrescriptionStatus.Onaylandi, -2, 21, "Yağış öncesine denk getirin.", I(ure, 15, 120));
        // Ali – elma karaleke (taslak, stok yetersiz uyarısı verir)
        var p6 = P(f6, "Karaleke", 18, PrescriptionStatus.Taslak, 0, 10, "Çiçek öncesi koruyucu.", I(mankozeb, 180, 18));
        // Emine – nohut antraknoz (süresi geçmiş, otomatik "Süresi Doldu" olur)
        var p7 = P(f7, "Nohut antraknozu", 40, PrescriptionStatus.Onaylandi, -25, 10, "Yağış sonrası koruyucu.", I(azok, 90, 40));

        db.AddRange(p1, p2, p3, p4, p5, p6, p7);
        await db.SaveChangesAsync();
    }
}
