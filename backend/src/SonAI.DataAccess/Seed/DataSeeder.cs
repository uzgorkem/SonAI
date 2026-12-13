using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SonAI.DataAccess.Concrete.EntityFramework;
using SonAI.Entities.Concrete;
using SonAI.Entities.Enums;

namespace SonAI.DataAccess.Seed;

/// <summary>Uygulama ilk açıldığında boş görünmemesi için Ankara / İç Anadolu demo verisi.</summary>
public static class DataSeeder
{
    public const string DemoPassword = "Demo123!";

    public static async Task SeedAsync(SonAIContext db)
    {
        if (await db.Set<User>().AnyAsync()) return;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var hash = BCrypt.Net.BCrypt.HashPassword(DemoPassword);
        User U(string name, string email, UserRole role, string district, string village, string phone) => new()
        { FullName = name, Email = email, PasswordHash = hash, Role = role, District = district, Village = village, Phone = SonAI.Core.Utilities.Validation.PhoneNumber.Normalize(phone) };

        var engineer = U("Zir. Müh. Ayşe Demir", "muhendis@sonai.app", UserRole.Engineer, "Polatlı", "Merkez", "0532 000 00 01");
        var mehmet = U("Mehmet Yılmaz", "mehmet@sonai.app", UserRole.Farmer, "Polatlı", "Yassıhüyük", "0532 111 11 11");
        var hasan = U("Hasan Kaya", "hasan@sonai.app", UserRole.Farmer, "Haymana", "Oyaca", "0533 222 22 22");
        var fatma = U("Fatma Arslan", "fatma@sonai.app", UserRole.Farmer, "Beypazarı", "Karaşar", "0534 333 33 33");
        var ali = U("Ali Çelik", "ali@sonai.app", UserRole.Farmer, "Ayaş", "Bayram", "0535 444 44 44");
        var emine = U("Emine Şahin", "emine@sonai.app", UserRole.Farmer, "Çubuk", "Esenboğa", "0536 555 55 55");
        db.AddRange(engineer, mehmet, hasan, fatma, ali, emine);

        Field F(User u, string name, string village, string crop, int daysAgo, decimal da, IrrigationType irr, double lat, double lon, string? note = null) => new()
        { User = u, Name = name, Village = village, Crop = crop, PlantingDate = today.AddDays(-daysAgo), AreaDecare = da, IrrigationType = irr, Latitude = lat, Longitude = lon, Note = note };

        var f1 = F(mehmet, "Yassıhüyük Tarla", "Yassıhüyük", "Buğday", 70, 85, IrrigationType.Kuru, 39.6262, 32.0581, "Kıraç arazi, geçen yıl nohut ekiliydi.");
        var f2 = F(mehmet, "Dere Kenarı", "Polatlı", "Mısır", 200, 32, IrrigationType.Pivot, 39.5845, 32.1612);
        var f3 = F(hasan, "Oyaca Üst Tarla", "Oyaca", "Buğday", 65, 120, IrrigationType.Kuru, 39.4610, 32.4950);
        var f4 = F(fatma, "Karaşar Seralar", "Karaşar", "Domates", 40, 6, IrrigationType.Damla, 40.1692, 31.9201, "Örtüaltı, 2 tünel sera.");
        var f5 = F(fatma, "Ceviz Bahçesi", "Beypazarı", "Ceviz", 2200, 14, IrrigationType.Damla, 40.1601, 31.9480);
        var f6 = F(ali, "Bayram Köyü Bahçe", "Bayram", "Elma", 1800, 18, IrrigationType.Damla, 40.0201, 32.3459, "Granny Smith ve Starking.");
        var f7 = F(emine, "Esenboğa Tarla", "Esenboğa", "Nohut", 60, 40, IrrigationType.Kuru, 40.1150, 32.9950);
        db.AddRange(f1, f2, f3, f4, f5, f6, f7);

        FieldActivity A(Field f, ActivityType t, int daysAgo, string? product, string? dose, string? note) => new()
        { Field = f, Type = t, Date = today.AddDays(-daysAgo), Product = product, Dose = dose, Note = note };
        db.AddRange(
            A(f1, ActivityType.Ekim, 70, "Bezostaja-1 tohum", "22 kg/da", "Mibzerle ekildi."),
            A(f1, ActivityType.Gubreleme, 70, "DAP (18-46-0)", "15 kg/da", "Taban gübresi ekimle birlikte."),
            A(f1, ActivityType.Gubreleme, 10, "Üre (%46)", "10 kg/da", "Kardeşlenme öncesi üst gübre."),
            A(f2, ActivityType.Hasat, 25, null, null, "Dekara 1.350 kg verim."),
            A(f3, ActivityType.Ekim, 65, "Esperia tohum", "20 kg/da", null),
            A(f3, ActivityType.Ilaclama, 14, "Herbisit (2,4-D)", "100 ml/da", "Geniş yapraklı yabancı ot."),
            A(f4, ActivityType.Ekim, 40, "Domates fidesi", "2.200 adet/da", "Fide dikimi."),
            A(f4, ActivityType.Sulama, 3, null, "Damla 45 dk", null),
            A(f4, ActivityType.Ilaclama, 7, "Bakırlı preparat", "Etiket dozunda", "Mildiyöye karşı koruyucu."),
            A(f5, ActivityType.Budama, 20, null, null, "Kuru dallar alındı."),
            A(f6, ActivityType.Budama, 12, null, null, "Kış budaması başladı."),
            A(f6, ActivityType.Hasat, 50, null, null, "Dekara 3,2 ton."),
            A(f7, ActivityType.Capalama, 30, null, null, null));

        db.AddRange(
            new Alert { CreatedBy = engineer, Title = "Süne erken uyarısı", Message = "Kışlaklardan ova inişine hazırlık dönemi. Buğday ekili arazilerde mart başından itibaren kontrol yapınız, yoğunluk eşiği aşılırsa mühendise bildiriniz.", Crop = "Buğday", Severity = AlertSeverity.Uyari, ValidUntil = today.AddDays(30) },
            new Alert { CreatedBy = engineer, Title = "Don riski: gece sıcaklıkları -6°C", Message = "Önümüzdeki günlerde gece sıcaklıkları sıfırın altına inecek. Sera havalandırmalarını kapatın, damla sulama hatlarını boşaltın.", Severity = AlertSeverity.Kritik, ValidUntil = today.AddDays(7) },
            new Alert { CreatedBy = engineer, Title = "Domates mildiyösü riski", Message = "Seralarda yüksek nem ve 15-22°C sıcaklık mildiyöyü artırır. Havalandırmayı artırın, alt yaprakları kontrol edin.", Crop = "Domates", District = "Beypazarı", Severity = AlertSeverity.Uyari, ValidUntil = today.AddDays(14) });

        db.AddRange(GuideSeed());

        var ai = new AiAnalysis
        {
            User = fatma, Field = f4, Crop = "Domates", Symptoms = "Yapraklarda kahverengi, iç içe halkalı lekeler var. Alt yapraklardan başladı.",
            TopDiagnosis = "Erken yanıklık (Alternaria solani)", Confidence = 0.78, Provider = "demo",
            ResultJson = JsonSerializer.Serialize(new object[]
            {
                new { name = "Erken yanıklık (Alternaria solani)", kind = "Hastalık", confidence = 0.78, description = "Alt yapraklarda iç içe halkalı kahverengi lekeler.", firstSteps = new[] { "Hastalıklı alt yaprakları toplayıp imha edin.", "Yaprak ıslanmasını azaltın, sulamayı sabah yapın.", "Mühendis önerisiyle ruhsatlı fungisit uygulayın." } },
                new { name = "Domates mildiyösü (Phytophthora infestans)", kind = "Hastalık", confidence = 0.15, description = "Yağlı görünümlü, hızla büyüyen lekeler.", firstSteps = new[] { "Sera havalandırmasını artırın." } },
                new { name = "Besin eksikliği (Magnezyum)", kind = "Fizyolojik", confidence = 0.07, description = "Damar arası sararma.", firstSteps = new[] { "Toprak/yaprak analizi yaptırın." } }
            })
        };
        db.Add(ai);

        db.AddRange(
            new Question { User = fatma, Field = f4, AiAnalysis = ai, Title = "Domates yapraklarında halkalı leke", Body = "Yapay zeka erken yanıklık dedi. Hangi ilacı kullanmalıyım, hasada 3 hafta var.", Status = QuestionStatus.Bekliyor, CreatedAt = DateTime.UtcNow.AddHours(-5) },
            new Question { User = mehmet, Field = f1, Title = "Üst gübre zamanı", Body = "Buğday 3-4 yapraklı. Üreyi şimdi mi atayım yoksa şubatı mı bekleyeyim?", Status = QuestionStatus.Yanitlandi,
                Answer = "Kardeşlenme başlangıcında (şubat sonu - mart başı) toprak tavdayken dekara 8-10 kg üre atın. Şu an don riski var, bekleyin.", AnsweredBy = engineer, AnsweredAt = DateTime.UtcNow.AddDays(-1), CreatedAt = DateTime.UtcNow.AddDays(-2) },
            new Question { User = ali, Field = f6, Title = "Elmada kış budaması", Body = "Kış budamasına başladım, budama yaralarına macun sürmem gerekiyor mu?", Status = QuestionStatus.Bekliyor, CreatedAt = DateTime.UtcNow.AddHours(-20) });

        var p1 = new CommunityPost { User = hasan, Crop = "Buğday", District = "Haymana", Content = "Bu yıl ekimden sonra yağış az oldu, çıkış düzensiz. Sizde durum nasıl?", CreatedAt = DateTime.UtcNow.AddDays(-1) };
        p1.Replies.Add(new CommunityReply { User = mehmet, Content = "Polatlı'da da aynı, geç ekilenler daha kötü.", CreatedAt = DateTime.UtcNow.AddHours(-20) });
        p1.Replies.Add(new CommunityReply { User = engineer, IsEngineerApproved = true, Content = "Düzensiz çıkışta ilkbaharda üst gübreyi 2'ye bölün. Kardeşlenme döneminde azot eksikliği verimi doğrudan düşürür.", CreatedAt = DateTime.UtcNow.AddHours(-10) });
        var p2 = new CommunityPost { User = fatma, Crop = "Domates", District = "Beypazarı", Content = "Serada gece ısıtma için ne kullanıyorsunuz? Soba mı, sıcak hava üfleyici mi?", CreatedAt = DateTime.UtcNow.AddHours(-8) };
        p2.Replies.Add(new CommunityReply { User = ali, Content = "Biz küçük serada soba kullanıyoruz, baca gazına dikkat.", CreatedAt = DateTime.UtcNow.AddHours(-6) });
        var p3 = new CommunityPost { User = emine, Crop = "Nohut", District = "Çubuk", Content = "Nohutta antraknoz için dayanıklı çeşit önerisi olan var mı?", CreatedAt = DateTime.UtcNow.AddHours(-3) };
        db.AddRange(p1, p2, p3);

        await db.SaveChangesAsync();
    }

    private static IEnumerable<DiseaseGuide> GuideSeed()
    {
        DiseaseGuide G(string crop, string name, ThreatKind kind, string symptoms, string risk, string control) =>
            new() { Crop = crop, Name = name, Kind = kind, Symptoms = symptoms, RiskPeriod = risk, Control = control };
        return new[]
        {
            G("Buğday", "Süne", ThreatKind.Zararli, "Emgi yapılan başaklarda beyazlaşma, danede buruşma ve kalite kaybı.", "Mart-Haziran (kışlaktan iniş, ergin ve nimf dönemi)", "Eşik değer aşılırsa mücadele; doğal düşmanları (yumurta parazitoitleri) koruyun. Hasadı geciktirmeyin."),
            G("Buğday", "Sarı pas", ThreatKind.Hastalik, "Yapraklarda damarlar boyunca sıra halinde sarı püstüller.", "Nisan-Mayıs, serin ve nemli havalar", "Dayanıklı çeşit kullanın, aşırı azottan kaçının, ilk belirtide mühendise danışın."),
            G("Buğday", "Kök ve kökboğazı çürüklüğü", ThreatKind.Hastalik, "Ocaklarda sararma, kökboğazında kahverengileşme, akbaşak.", "Kardeşlenme - başaklanma", "Ekim nöbeti uygulayın, tohum ilaçlaması yapın, sık ekimden kaçının."),
            G("Mısır", "Mısır koçan kurdu", ThreatKind.Zararli, "Koçanda ve gövdede delikler, tepe püskülünde kırılma.", "Haziran-Ağustos", "Feromon tuzaklarla takip, hasat artıklarını toprağa gömün."),
            G("Elma", "Elma içkurdu", ThreatKind.Zararli, "Meyvede giriş deliği ve talaş benzeri pislik, erken meyve dökümü.", "Mayıs-Eylül (çiçek sonrası)", "Feromon tuzakla uçuş takibi, kurtlu meyveleri toplayın, tahmin-uyarı sistemine göre uygulama."),
            G("Elma", "Karaleke", ThreatKind.Hastalik, "Yaprak ve meyvede zeytin yeşili-siyah kadifemsi lekeler, meyvede çatlama.", "Nisan-Haziran yağışlı dönemler", "Dökülen yaprakları toplayın, budama ile havalanmayı artırın, yağış sonrası koruyucu uygulama."),
            G("Elma", "Ateş yanıklığı", ThreatKind.Hastalik, "Çiçek ve sürgünlerde yanmış görünüm, sürgün ucunda çoban değneği kıvrımı.", "Çiçeklenme, ılık ve nemli havalar", "Hastalıklı dalları 30 cm sağlamdan kesin, aletleri dezenfekte edin, bakırlı preparat."),
            G("Domates", "Domates mildiyösü", ThreatKind.Hastalik, "Yaprakta yağlı görünümlü lekeler, alt yüzde beyaz küf, meyvede kahverengi sert lekeler.", "Serin-nemli dönemler, sera içi yüksek nem", "Havalandırma, damla sulama, hastalıklı bitkileri uzaklaştırma, koruyucu bakırlı uygulama."),
            G("Domates", "Erken yanıklık", ThreatKind.Hastalik, "Alt yapraklarda iç içe halkalı kahverengi lekeler.", "Sıcak ve nemli dönemler", "Ekim nöbeti, alt yaprakların temizlenmesi, dengeli gübreleme."),
            G("Domates", "Domates güvesi (Tuta absoluta)", ThreatKind.Zararli, "Yaprakta galeriler, meyvede delikler.", "Tüm sezon, özellikle seralarda", "Feromon ve ışık tuzakları, böcek tülü, hasat sonu bitki artıklarını imha."),
            G("Ceviz", "Ceviz yaprak lekesi (Antraknoz)", ThreatKind.Hastalik, "Yaprakta yuvarlak kahverengi lekeler, erken yaprak dökümü.", "İlkbahar yağışlı dönem", "Dökülen yaprakları toplayın, koruyucu bakırlı uygulama."),
            G("Ceviz", "Ceviz içkurdu", ThreatKind.Zararli, "Meyvede delik, içte kurt pisliği, erken döküm.", "Mayıs-Ağustos", "Feromon tuzakla takip, dökülen meyveleri toplayın."),
            G("Nohut", "Nohut antraknozu", ThreatKind.Hastalik, "Gövde ve yapraklarda koyu kenarlı lekeler, bitkide kuruma.", "Nisan-Haziran, serin yağışlı", "Dayanıklı çeşit, sertifikalı ve ilaçlı tohum, ekim nöbeti."),
        };
    }
}
