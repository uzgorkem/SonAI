using Microsoft.EntityFrameworkCore;
using SonAI.Core.Utilities.Geo;
using SonAI.Core.Utilities.Validation;
using SonAI.DataAccess.Concrete.EntityFramework;
using SonAI.Entities.Concrete;
using SonAI.Entities.Enums;

namespace SonAI.DataAccess.Seed;

/// <summary>
/// Kayıt/poligon/kütüphane sürümüne geçiş verisi. Her adım idempotent: hem yeni hem mevcut veritabanlarında güvenle çalışır.
/// Demo değerleri gösterim amaçlıdır.
/// </summary>
public static class UpgradeSeeder
{
    public static async Task SeedAsync(SonAIContext db)
    {
        await Users(db);
        await Ingredients(db);
        await Fertilizers(db);
        await Crops(db);
        await Boundaries(db);
        await Follows(db);
        await AdminAndForum(db);
        await Chat(db);
    }

    private static async Task Users(SonAIContext db)
    {
        var users = await db.Set<User>().Where(u => u.FirstName == "").ToListAsync();
        foreach (var u in users)
        {
            var parts = u.FullName.Replace("Zir. Müh.", "").Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            u.FirstName = parts.Length > 1 ? string.Join(' ', parts[..^1]) : parts.FirstOrDefault() ?? "-";
            u.LastName = parts.Length > 1 ? parts[^1] : "-";
            u.Phone = PhoneNumber.Normalize(u.Phone) ?? u.Phone;
            if (u.Role == UserRole.Engineer && u.CompanyName == null)
            {
                u.CompanyName = "Demo Tarım Danışmanlık";
                u.NationalId = "10000000146"; // algoritmaya uyan örnek numara (gerçek kişiye ait değildir)
            }
        }
        if (users.Count > 0) await db.SaveChangesAsync();
    }

    private static async Task Ingredients(SonAIContext db)
    {
        if (await db.Set<ActiveIngredient>().AnyAsync()) return;
        ActiveIngredient A(string name, string moa, string chem) => new() { Name = name, ModeOfActionGroup = moa, ChemicalGroup = chem };
        var lib = new[]
        {
            A("Deltametrin", "IRAC 3A", "Piretroit"), A("Lambda-cyhalothrin", "IRAC 3A", "Piretroit"), A("Spinetoram", "IRAC 5", "Spinosin"),
            A("Klorantraniliprol", "IRAC 28", "Diamid"), A("Tebukonazol", "FRAC 3", "Triazol"), A("Azoksistrobin", "FRAC 11", "Strobilurin"),
            A("Difenokonazol", "FRAC 3", "Triazol"), A("Bakır hidroksit", "FRAC M01", "İnorganik bakır"), A("2,4-D amin tuzu", "HRAC 4 (O)", "Fenoksi karboksilik asit"),
            A("Mankozeb", "FRAC M03", "Ditiyokarbamat"), A("Abamektin", "IRAC 6", "Avermektin"),
        };
        db.AddRange(lib);
        await db.SaveChangesAsync();
        ActiveIngredient L(string n) => lib.First(x => x.Name == n);

        // Mevcut ilaçları kütüphaneye bağla (ürün adı → etken madde, oran)
        var map = new Dictionary<string, (string Ing, decimal Amount, string Unit)>
        {
            ["Deltametrin 25 EC"] = ("Deltametrin", 25, "g/L"), ["Lambda-cyhalothrin 5 EC"] = ("Lambda-cyhalothrin", 50, "g/L"),
            ["Spinetoram 25 WG"] = ("Spinetoram", 250, "g/kg"), ["Klorantraniliprol 200 SC"] = ("Klorantraniliprol", 200, "g/L"),
            ["Tebukonazol 250 EW"] = ("Tebukonazol", 250, "g/L"), ["Azoksistrobin 250 SC"] = ("Azoksistrobin", 250, "g/L"),
            ["Bakır hidroksit 50 WP"] = ("Bakır hidroksit", 50, "%"), ["2,4-D amin 500 SL"] = ("2,4-D amin tuzu", 500, "g/L"),
            ["Mankozeb 80 WP"] = ("Mankozeb", 80, "%"),
        };
        var products = await db.Set<Product>().Include(p => p.Ingredients).Where(p => p.Type == ProductType.Ilac).ToListAsync();
        foreach (var p in products)
        {
            if (p.Ingredients.Count > 0 || !map.TryGetValue(p.Name, out var m)) continue;
            var ing = L(m.Ing);
            p.Ingredients.Add(new ProductIngredient { ActiveIngredientId = ing.Id, Amount = m.Amount, Unit = m.Unit });
            p.ActiveIngredient = ing.Name; p.ModeOfActionGroup = ing.ModeOfActionGroup;
        }
        // Çok etken maddeli örnek ilaç
        if (!products.Any(p => p.Name.StartsWith("Azoksistrobin + Difenokonazol")))
            db.Add(new Product
            {
                Name = "Azoksistrobin + Difenokonazol 325 SC", Type = ProductType.Ilac, Category = "Fungisit", Unit = "ml", Manufacturer = "Demo Kimya",
                ActiveIngredient = "Azoksistrobin + Difenokonazol", ModeOfActionGroup = "FRAC 11 + FRAC 3",
                Ingredients = { new() { ActiveIngredientId = L("Azoksistrobin").Id, Amount = 200, Unit = "g/L" }, new() { ActiveIngredientId = L("Difenokonazol").Id, Amount = 125, Unit = "g/L" } },
                Registrations = { new() { Crop = "Domates", Target = "Erken yanıklık", MinDosePerDecare = 50, MaxDosePerDecare = 75, PhiDays = 7 },
                                  new() { Crop = "Domates", Target = "Domates mildiyösü", MinDosePerDecare = 50, MaxDosePerDecare = 75, PhiDays = 7 } }
            });
        await db.SaveChangesAsync();
    }

    private static async Task Fertilizers(SonAIContext db)
    {
        var list = await db.Set<Product>().Where(p => p.Type == ProductType.Gubre && p.Origin == null).ToListAsync();
        var notes = new Dictionary<string, string>
        {
            ["Üre %46"] = "Üst gübre olarak kardeşlenme ve sapa kalkma döneminde, yağış öncesi uygulayın. Toprağa karıştırılmazsa azot kaybı artar.",
            ["DAP 18-46-0"] = "Taban gübresi olarak ekimle birlikte, tohumun 5 cm yanına/altına verin.",
            ["20-20-0 Kompoze"] = "Taban gübresi. Toprak analizine göre fosfor ihtiyacı yüksekse tercih edin.",
            ["15-15-15 Kompoze"] = "Bahçe ve sebzede dengeli taban gübresi; meyve ağaçlarında taç izdüşümüne serpin.",
            ["Amonyum Sülfat %21"] = "Kireçli topraklarda azot kaynağı; kükürt de sağlar.",
            ["CAN %26"] = "Hızlı etkili nitrat azotu; soğuk dönemde üst gübre olarak uygundur.",
        };
        foreach (var p in list)
        {
            p.Origin = "Kimyasal"; p.PhysicalForm = "Katı";
            p.DosageNotes ??= notes.GetValueOrDefault(p.Name);
        }
        if (list.Count > 0 && !await db.Set<Product>().AnyAsync(p => p.Name == "Sıvı Organik Gübre (Leonardit)"))
            db.Add(new Product
            {
                Name = "Sıvı Organik Gübre (Leonardit)", Type = ProductType.Gubre, Category = "Organik", Origin = "Organik", PhysicalForm = "Sıvı",
                NitrogenPercent = 2, PhosphorusPercent = 0, PotassiumPercent = 3, Unit = "L", Manufacturer = "Demo Gübre A.Ş.",
                DosageNotes = "Damla sulama ile 10-15 gün arayla. Toprak yapısını ve besin alımını iyileştirir.",
                Registrations = { new() { Crop = "Domates", MinDosePerDecare = 1, MaxDosePerDecare = 2 }, new() { Crop = "Elma", MinDosePerDecare = 2, MaxDosePerDecare = 3 } }
            });
        await db.SaveChangesAsync();
    }

    private static readonly Dictionary<string, (string? Variety, int Days)> CropDefaults = new()
    {
        ["Buğday"] = ("Bezostaja-1", 270), ["Mısır"] = ("DM-650", 150), ["Domates"] = ("H-2274", 110), ["Ceviz"] = ("Chandler", 0),
        ["Elma"] = ("Granny Smith / Starking", 0), ["Nohut"] = ("Azkan", 120),
    };

    private static async Task Crops(SonAIContext db)
    {
        var fields = await db.Set<Field>().Where(f => !f.Crops.Any()).ToListAsync();
        foreach (var f in fields)
        {
            var planted = f.PlantingDate ?? DateOnly.FromDateTime(DateTime.UtcNow);
            var (variety, days) = CropDefaults.GetValueOrDefault(f.Crop);
            // Çok yıllıklarda (ceviz, elma) sonraki hasat sezonu
            DateOnly? harvest = days > 0 ? planted.AddDays(days)
                : new DateOnly(DateTime.UtcNow.Month > 9 ? DateTime.UtcNow.Year + 1 : DateTime.UtcNow.Year, 9, 15);
            db.Add(new FieldCrop { FieldId = f.Id, Name = f.Crop, Variety = variety, PlantingDate = planted, ExpectedHarvestDate = harvest });
        }
        if (fields.Count > 0) await db.SaveChangesAsync();
    }

    /// <summary>Sınırı olmayan demo arazilere, alanı kayıtlı dekarla aynı olan (hafif döndürülmüş) dikdörtgen sınır çizer.</summary>
    private static async Task Boundaries(SonAIContext db)
    {
        var fields = await db.Set<Field>().Where(f => f.BoundaryJson == null).ToListAsync();
        foreach (var f in fields)
        {
            var m2 = (double)f.AreaDecare * 1000;
            double w = Math.Sqrt(m2 * 1.6), h = m2 / w; // 1.6:1 en-boy oranı
            var angle = (f.Id * 23 % 60 - 30) * Math.PI / 180;
            double kx = 111320 * Math.Cos(f.Latitude * Math.PI / 180), ky = 110540;
            var ring = new[] { (-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2) }
                .Select(p => (x: p.Item1 * Math.Cos(angle) - p.Item2 * Math.Sin(angle), y: p.Item1 * Math.Sin(angle) + p.Item2 * Math.Cos(angle)))
                .Select(p => new[] { f.Latitude + p.y / ky, f.Longitude + p.x / kx }).ToList();
            f.BoundaryJson = GeoUtil.Serialize(ring);
        }
        if (fields.Count > 0) await db.SaveChangesAsync();
    }

    /// <summary>Demo: ilk çiftçi ile mühendis arasında örnek bir sohbet (yalnızca hiç sohbet yoksa).</summary>
    private static async Task Chat(SonAIContext db)
    {
        if (await db.Set<Conversation>().AnyAsync()) return;
        var eng = await db.Set<User>().Where(u => u.Role == UserRole.Engineer && u.Email != null && u.Email.EndsWith("@sonai.app")).OrderBy(u => u.Id).FirstOrDefaultAsync();
        var farmer = await db.Set<User>().Where(u => u.Role == UserRole.Farmer && u.Email != null && u.Email.EndsWith("@sonai.app")).OrderBy(u => u.Id).FirstOrDefaultAsync();
        if (eng == null || farmer == null) return;
        var field = await db.Set<Field>().Where(f => f.UserId == farmer.Id).OrderBy(f => f.Id).FirstOrDefaultAsync();
        var t = DateTime.UtcNow.AddHours(-26);
        var c = new Conversation { FarmerId = farmer.Id, EngineerId = eng.Id };
        void Add(int sender, string? text, int minutes, bool read, ChatRefType? rt = null, int? rid = null) =>
            c.Messages.Add(new ChatMessage { SenderId = sender, Text = text, RefType = rt, RefId = rid, CreatedAt = t.AddMinutes(minutes), ReadAt = read ? t.AddMinutes(minutes + 3) : null });
        if (field != null) Add(farmer.Id, null, 0, true, ChatRefType.Arazi, field.Id);
        Add(farmer.Id, "Hocam merhaba, bu tarlada yapraklarda sararma başladı. Gelip bakabilir misiniz?", 1, true);
        Add(eng.Id, "Merhaba, yarın sabah bölgedeyim, uğrarım. Sararma alt yapraklardan mı başladı?", 20, true);
        Add(farmer.Id, "Evet, alt yapraklardan. Son sulamadan sonra arttı.", 25, true);
        Add(eng.Id, "Azot eksikliği olabilir. Yarın toprak numunesi alalım, sonra reçeteyi yazarım.", 1500, false);
        var last = c.Messages[^1];
        c.LastMessageAt = last.CreatedAt; c.LastMessagePreview = last.Text;
        db.Add(c);
        await db.SaveChangesAsync();
    }

    /// <summary>Takip sistemi geçişi: takip kaydı hiç yoksa, mevcut demo çiftçiler demo mühendise bağlanır
    /// (önceki sürümde mühendis herkesi görüyordu). Bir çiftçinin isteği örnek olarak onay bekler.</summary>
    private static async Task Follows(SonAIContext db)
    {
        if (await db.Set<FarmerFollow>().AnyAsync()) return;
        var eng = await db.Set<User>().Where(u => u.Role == UserRole.Engineer && u.Email != null && u.Email.EndsWith("@sonai.app")).OrderBy(u => u.Id).FirstOrDefaultAsync();
        if (eng == null) return;
        var farmers = await db.Set<User>().Where(u => u.Role == UserRole.Farmer && u.Email != null && u.Email.EndsWith("@sonai.app")).OrderBy(u => u.Id).ToListAsync();
        for (var i = 0; i < farmers.Count; i++)
        {
            var pending = i == farmers.Count - 1 && farmers.Count > 1;
            db.Add(new FarmerFollow
            {
                FarmerId = farmers[i].Id, EngineerId = eng.Id, Status = pending ? FollowStatus.Bekliyor : FollowStatus.Onaylandi,
                Note = pending ? "Merhaba, arazilerim için danışmanlık almak istiyorum." : null,
                CreatedAt = DateTime.UtcNow.AddDays(pending ? 0 : -30), RespondedAt = pending ? null : DateTime.UtcNow.AddDays(-29)
            });
        }
        await db.SaveChangesAsync();
    }

    /// <summary>Sistem Yöneticisi demo hesabı ve forum kategorileri. Eski topluluk paylaşımları "Genel Sohbet" kategorisine konu olarak taşınır.</summary>
    private static async Task AdminAndForum(SonAIContext db)
    {
        if (!await db.Set<User>().AnyAsync(u => u.Role == UserRole.Admin))
        {
            db.Add(new User
            {
                FirstName = "Sistem", LastName = "Yöneticisi", FullName = "Sistem Yöneticisi", Email = "yonetici@sonai.app",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo123!"), Role = UserRole.Admin, City = "Ankara"
            });
            await db.SaveChangesAsync();
        }
        if (await db.Set<ForumCategory>().AnyAsync()) return;
        var cats = new[]
        {
            new ForumCategory { Name = "Hastalık ve Zararlılar", Description = "Belirti, teşhis ve mücadele yöntemleri", Icon = "bug", SortOrder = 1 },
            new ForumCategory { Name = "Gübreleme ve Toprak", Description = "Toprak analizi, gübre seçimi ve dozlar", Icon = "sprout", SortOrder = 2 },
            new ForumCategory { Name = "Sulama", Description = "Damla, yağmurlama ve su yönetimi", Icon = "droplets", SortOrder = 3 },
            new ForumCategory { Name = "Tohum ve Çeşit", Description = "Çeşit önerileri, ekim zamanı ve sıklığı", Icon = "wheat", SortOrder = 4 },
            new ForumCategory { Name = "Makine ve Ekipman", Description = "Traktör, pülverizatör ve bakım", Icon = "tractor", SortOrder = 5 },
            new ForumCategory { Name = "Pazar ve Fiyatlar", Description = "Ürün fiyatları, satış ve destekler", Icon = "store", SortOrder = 6 },
            new ForumCategory { Name = "Genel Sohbet", Description = "Diğer her şey", Icon = "message", SortOrder = 7 },
        };
        db.AddRange(cats);
        await db.SaveChangesAsync();
        var general = cats[^1];
        var posts = await db.Set<CommunityPost>().Include(p => p.Replies).OrderBy(p => p.Id).ToListAsync();
        foreach (var p in posts)
        {
            var first = p.Content.Split('\n')[0].Trim();
            var title = first.Length > 80 ? first[..77] + "…" : first;
            if (title.Length < 5) title = "Paylaşım";
            var t = new ForumTopic
            {
                CategoryId = p.Crop != null ? cats[0].Id : general.Id, UserId = p.UserId, Title = title, Body = p.Content, PhotoUrl = p.PhotoUrl, Crop = p.Crop,
                CreatedAt = p.CreatedAt, LastActivityAt = p.Replies.Count > 0 ? p.Replies.Max(r => r.CreatedAt) : p.CreatedAt,
                Replies = p.Replies.Select(r => new ForumReply { UserId = r.UserId, Body = r.Content, CreatedAt = r.CreatedAt }).ToList()
            };
            db.Add(t);
        }
        await db.SaveChangesAsync();
    }
}
