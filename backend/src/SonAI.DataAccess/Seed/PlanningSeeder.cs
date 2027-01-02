using Microsoft.EntityFrameworkCore;
using SonAI.DataAccess.Concrete.EntityFramework;
using SonAI.Entities.Concrete;
using SonAI.Entities.Enums;

namespace SonAI.DataAccess.Seed;

/// <summary>Takvim, destek/hibe ve TARSİM başlangıç verisi. İdempotent.</summary>
public static class PlanningSeeder
{
    private const string Ministry = "Tarım ve Orman Bakanlığı";
    private const string Fruits = "Elma, Armut, Ayva, Kayısı, Şeftali, Nektarin, Erik, Kiraz, Vişne, Ceviz, Badem, Fındık, Nar, İncir, Kivi, Trabzon hurması, Kestane, Muşmula, Kızılcık, Kuşburnu, Alıç, Keçiboynuzu, Muz, Üzüm";

    /// <summary>Program tablosu boşsa başlangıç kayıtları. Kaynaklar Aralık 2026 duyurularıdır; tarihler il ve ürüne göre
    /// değişebildiği için yönetici panelinden güncellenmeli. Kesin olmayan tarihler boş bırakılıp açıklamaya yazılmıştır.</summary>
    public static async Task SeedProgramsAsync(SonAIContext db)
    {
        if (await db.Set<SupportProgram>().AnyAsync()) return;
        var stamp = "Aralık 2026 itibarıyla derlendi. Başvurmadan önce il/ilçe tarım müdürlüğünden ya da TARSİM acentesinden doğrulayın.";
        db.Set<SupportProgram>().AddRange(
            new SupportProgram
            {
                Kind = SupportKind.Destek, Title = "ÇKS kaydı ve 2026 üretim yılı destek başvurusu", Institution = Ministry + " (il/ilçe müdürlükleri)",
                Summary = "Alan bazlı destekler (mazot, gübre, toprak analizi) ve ürün desteklerinin çoğu Çiftçi Kayıt Sistemi (ÇKS) kaydıyla alınır. Kaydınızı ve ürün beyanınızı son günden önce güncelleyin.",
                ApplyEnd = new DateOnly(2026, 12, 31),
                DateNote = "Birçok il müdürlüğü 31 Aralık 2026'yı son gün olarak duyurdu; bazı ürünlerde tarih farklı olabilir.",
                HowToApply = "Kimlik ile il/ilçe tarım müdürlüğüne gidin.\nTapu ya da kira sözleşmesini götürün.\nEktiğiniz ürünleri arazi arazi beyan edin.",
                Url = "https://www.tarimorman.gov.tr", Source = "İl tarım ve orman müdürlüğü duyuruları. " + stamp,
            },
            new SupportProgram
            {
                Kind = SupportKind.Destek, Title = "Fark ödemesi desteği (hububat, baklagil, yağlı tohum)", Institution = Ministry,
                Summary = "Belirli ürünleri üretip satan çiftçiye kilogram başına ek ödeme. Ödeme ÇKS kaydı ve ürün beyanı üzerinden yapılır.",
                Amount = "Ürüne göre kg başına; tutarlar her yıl tebliğle açıklanır",
                DateNote = "Başvuru ve belge teslim tarihleri yıllık tebliğle açıklanır.",
                Crops = "Buğday, Arpa, Çavdar, Yulaf, Tritikale, Çeltik, Nohut, Mercimek, Kuru fasulye, Ayçiçeği, Kanola, Soya, Aspir, Mısır",
                RequiresCks = true, HowToApply = "ÇKS kaydınızın güncel olduğundan emin olun.\nÜrün satış belgesini (fatura/müstahsil makbuzu) saklayın.",
                Url = "https://www.tarimorman.gov.tr", Source = stamp,
            },
            new SupportProgram
            {
                Kind = SupportKind.Hibe, Title = "Genç Çiftçi Projelerinin Desteklenmesi", Institution = Ministry,
                Summary = "Kırsalda tarım yapmak isteyen gençlere hayvancılık ya da bitkisel üretim projesi için geri ödemesiz hibe.",
                Amount = "Proje başına hibe; tutar başvuru döneminde açıklanır", MinAge = 18, MaxAge = 40,
                DateNote = "2027 başvuru dönemi henüz açıklanmadı. Açıklanınca tarih buraya girilecek.",
                HowToApply = "İl müdürlüğüne proje başvurusu yapın.\nBaşvuru döneminde istenen belgeleri hazırlayın.",
                Url = "https://www.tarimorman.gov.tr", Source = stamp,
            },
            new SupportProgram
            {
                Kind = SupportKind.Hibe, Title = "Kırsal Kalkınma Yatırımları (makine ve ekipman hibesi)", Institution = Ministry,
                Summary = "Tarım makinesi, sulama ekipmanı gibi yatırımlarda maliyetin bir kısmı hibe olarak karşılanır.",
                Amount = "Yatırım tutarının yaklaşık %50'si (programa göre değişir)", RequiresCks = true,
                DateNote = "2027 başvuru dönemi henüz açıklanmadı. Açıklanınca tarih buraya girilecek.",
                HowToApply = "Proforma fatura alın.\nİl müdürlüğüne başvuru dosyası verin.",
                Url = "https://www.tarimorman.gov.tr", Source = stamp,
            },
            new SupportProgram
            {
                Kind = SupportKind.Sigorta, Title = "TARSİM don teminatı (meyve ve sebze)", Institution = "TARSİM",
                Summary = "Kış ve ilkbahar donuna karşı ürün sigortası. Primin büyük kısmını devlet öder; destek size değil doğrudan TARSİM'e gider.",
                Amount = "%70 devlet prim desteği (10.000 TL primin 7.000 TL'sini devlet öder)", ApplyStart = new DateOnly(2027, 1, 1),
                DateNote = "2027 oranları 1 Ocak 2027'den geçerli. Son poliçe kabul tarihi ürün, il ve ilçeye göre değişir; don dönemi başlamadan yaptırın.",
                Crops = Fruits + ", Domates, Biber, Patlıcan, Patates, Karpuz, Kavun, Kabak, Enginar, Şeker pancarı", RequiresCks = true,
                HowToApply = "Bir sigorta acentesine ya da bankanıza gidin.\nÇKS kaydınızın güncel olması gerekir.\nPoliçe tarihlerini SonAI'ye girin, bitmeden hatırlatalım.",
                Url = "https://www.tarsim.gov.tr", Source = "Resmî Gazete, 10 Aralık 2026 tarihli 2027 tarım sigortaları kararı. " + stamp,
            },
            new SupportProgram
            {
                Kind = SupportKind.Sigorta, Title = "TARSİM bitkisel ürün sigortası (dolu, fırtına, sel, yangın)", Institution = "TARSİM",
                Summary = "Dolu, fırtına, hortum, yangın, sel ve benzeri risklere karşı tüm bitkisel ürünler için sigorta.",
                Amount = "%50 devlet prim desteği", ApplyStart = new DateOnly(2027, 1, 1), RequiresCks = true,
                DateNote = "Ekimden sonra ve hasattan önce yaptırılabilir; ürün bazında son tarihler için acentenize sorun.",
                HowToApply = "Bir sigorta acentesine ya da bankanıza gidin.\nÇKS kaydınızın güncel olması gerekir.",
                Url = "https://www.tarsim.gov.tr", Source = stamp,
            },
            new SupportProgram
            {
                Kind = SupportKind.Sigorta, Title = "Köy bazlı kuraklık verim sigortası (kuru tarım)", Institution = "TARSİM",
                Summary = "Kuru tarımda kuraklık ve iklim kaynaklı verim kaybına karşı köy ortalamasına göre sigorta.",
                Amount = "%70 devlet prim desteği", ApplyStart = new DateOnly(2027, 1, 1), RequiresCks = true,
                Crops = "Buğday, Arpa, Çavdar, Yulaf, Tritikale, Nohut, Kırmızı mercimek, Yeşil mercimek, Ayçiçeği",
                Provinces = "Tekirdağ, Kayseri, Şanlıurfa",
                DateNote = "Pilot uygulama: Tekirdağ, Kayseri ve Şanlıurfa'nın tamamı ile başka illerde seçili ilçeler. İlçeniz için acentenize sorun.",
                Url = "https://www.tarsim.gov.tr", Source = stamp,
            });
        await db.SaveChangesAsync();
    }

    /// <summary>Demo: örnek hatırlatıcılar, poliçe ve çiftçi beyanı. Hatırlatıcı varsa çalışmaz.</summary>
    public static async Task SeedDemoAsync(SonAIContext db)
    {
        if (await db.Set<Reminder>().AnyAsync()) return;
        var mehmet = await db.Set<User>().FirstOrDefaultAsync(u => u.Email == "mehmet@sonai.app");
        if (mehmet == null) return;
        var fields = await db.Set<Field>().Where(f => f.UserId == mehmet.Id).OrderBy(f => f.Id).ToListAsync();
        var wheat = fields.FirstOrDefault(f => f.Crop == "Buğday") ?? fields.FirstOrDefault();
        var corn = fields.FirstOrDefault(f => f.Crop == "Mısır") ?? wheat;
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));
        if (!await db.Set<FarmProfile>().AnyAsync(x => x.UserId == mehmet.Id))
            db.Set<FarmProfile>().Add(new FarmProfile { UserId = mehmet.Id, BirthYear = 1988, CksRegistered = true });
        Reminder R(Field? f, ActivityType t, string title, int days, int before, string? note = null, bool done = false) => new()
        { UserId = mehmet.Id, FieldId = f?.Id, Type = t, Title = title, Date = today.AddDays(days), RemindDaysBefore = before, Note = note, DoneAt = done ? DateTime.UtcNow.AddDays(days) : null };
        db.Set<Reminder>().AddRange(
            R(wheat, ActivityType.Ilaclama, "Yabancı ot kontrolü", -4, 1, "Geniş yapraklılar için tarlayı gez.", done: true),
            R(wheat, ActivityType.Gubreleme, "Üst gübre (üre)", 3, 1, "Yağıştan hemen önce atılırsa iyi olur. 10 kg/da."),
            R(wheat, ActivityType.Ilaclama, "Süne kontrolü", 80, 3, "Ova inişinde tarlayı gez, eşik aşılırsa mühendise yaz."),
            R(corn, ActivityType.ToprakIsleme, "Mısır tarlası sürümü", 95, 3),
            R(corn, ActivityType.Ekim, "Mısır ekimi", 125, 7, "Toprak sıcaklığı 10°C'yi geçince."));
        if (wheat != null)
            db.Set<InsurancePolicy>().Add(new InsurancePolicy
            {
                UserId = mehmet.Id, FieldId = wheat.Id, PolicyNo = "TRS-2026-0048213", Company = "Örnek Sigorta A.Ş.", Crop = wheat.Crop,
                Coverage = "Dolu, fırtına, sel, yangın", StartDate = today.AddDays(-340), EndDate = today.AddDays(25), Note = "Örnek poliçe (demo)."
            });
        await db.SaveChangesAsync();
    }
}
