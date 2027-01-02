using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Business.Weather;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

/// <summary>
/// Reçete ve uygulama takibi: reçete yazma + ruhsat/doz/stok/rotasyon kontrolü, onay akışı,
/// sahadan uygulama bildirimi (GPS, zaman, foto, hava), doz sapması, PHI ve parsel karnesi.
/// </summary>
public class PrescriptionManager(
    IPrescriptionDal prescriptionDal,
    IPrescriptionApplicationDal applicationDal,
    IProductDal productDal,
    IStockItemDal stockDal,
    IFieldDal fieldDal,
    IFieldActivityDal activityDal,
    IWeatherService weather,
    ICurrentUser current,
    IFarmerAccessService access) : IPrescriptionService
{
    // Kurallar (prototip eşikleri)
    public const decimal DoseWarnPercent = 10m;
    public const decimal DoseErrorPercent = 25m;
    public const int RotationLookbackDays = 120;
    public const double GpsToleranceM = 75;
    public const double SprayMaxWindKmh = 15, SprayMinTempC = 5, SprayMaxTempC = 28, SprayMaxRainMm = 0.1;

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow);

    // ---------- sorgular ----------

    private IQueryable<Prescription> Full() => prescriptionDal.Query()
        .Include(p => p.Field).ThenInclude(f => f!.User)
        .Include(p => p.CreatedBy).Include(p => p.ApprovedBy)
        .Include(p => p.Items).ThenInclude(i => i.Product).ThenInclude(pr => pr!.Registrations)
        .Include(p => p.Applications).ThenInclude(a => a.Items).ThenInclude(i => i.Product)
        .Include(p => p.Applications).ThenInclude(a => a.AppliedBy)
        .AsSplitQuery();

    private IQueryable<Prescription> Visible() => current.IsEngineer
        ? Full().Where(p => access.LinkedFarmerIds().Contains(p.Field!.UserId))
        : Full().Where(p => p.Field!.UserId == current.Id && p.Status != PrescriptionStatus.Taslak);

    private async Task ExpireAsync(IEnumerable<Prescription> list)
    {
        var changed = false;
        foreach (var p in list.Where(p => p.Status is PrescriptionStatus.Onaylandi or PrescriptionStatus.KismenUygulandi && p.ValidUntil < Today))
        {
            p.Status = PrescriptionStatus.SuresiDoldu;
            changed = true;
        }
        if (changed) await prescriptionDal.UpdateAsync(list.First());
    }

    // ---------- eşleme ----------

    private static ProductRegistration? FindRegistration(Product p, string crop, string? target) =>
        p.Registrations.FirstOrDefault(r => Same(r.Crop, crop) && (p.Type != ProductType.Ilac || Same(r.Target, target)))
        ?? (p.Type == ProductType.Ilac ? null : p.Registrations.FirstOrDefault(r => Same(r.Crop, crop)));

    private static bool Same(string? a, string? b) => string.Equals(a?.Trim(), b?.Trim(), StringComparison.CurrentCultureIgnoreCase);

    private static List<IssueDto> Flags(string json)
    {
        try { return JsonSerializer.Deserialize<List<IssueDto>>(json, Json) ?? new(); } catch { return new(); }
    }

    private static ApplicationDto MapApp(PrescriptionApplication a) => new(a.Id, a.PrescriptionId, a.AppliedBy?.FullName ?? "", a.AppliedAt, a.AreaDecare,
        a.Latitude, a.Longitude, a.DistanceToFieldM, a.GpsInsideField, a.PhotoUrl, a.WindKmh, a.TempC, a.RainMm, a.WeatherRisk, a.Note, Flags(a.FlagsJson),
        a.Items.Select(i => new ApplicationItemDto(i.ProductId, i.Product?.Name ?? "", i.Product?.Unit ?? "", i.Quantity, i.DosePerDecare, i.PrescribedDosePerDecare, i.DeviationPercent)).ToList());

    private static DateOnly? SafeHarvest(Prescription p)
    {
        DateOnly? max = null;
        foreach (var a in p.Applications)
        foreach (var i in a.Items)
        {
            var item = p.Items.FirstOrDefault(x => x.ProductId == i.ProductId);
            var reg = item?.Product == null ? null : FindRegistration(item.Product, p.Crop, p.Target);
            if (reg == null || reg.PhiDays <= 0) continue;
            var d = DateOnly.FromDateTime(a.AppliedAt).AddDays(reg.PhiDays);
            if (max == null || d > max) max = d;
        }
        return max;
    }

    private static PrescriptionDto Map(Prescription p, List<IssueDto>? issues = null) => new(p.Id, p.FieldId, p.Field?.Name ?? "", p.Field?.User?.FullName ?? "",
        p.Field?.UserId ?? 0, p.Crop, p.Target, p.AreaDecare, p.AppliedAreaDecare, Math.Max(0, p.AreaDecare - p.AppliedAreaDecare), p.Status, p.ValidFrom, p.ValidUntil, p.Note,
        p.CreatedBy?.FullName ?? "", p.ApprovedBy?.FullName, p.ApprovedAt, p.CreatedAt, SafeHarvest(p),
        p.Items.Select(i => new PrescriptionItemDto(i.Id, i.ProductId, i.Product?.Name ?? "", i.Product?.Type ?? ProductType.Ilac, i.Product?.ActiveIngredient,
            i.Product?.ModeOfActionGroup, i.Product?.Unit ?? "", i.DosePerDecare, i.TotalQuantity, i.AppliedQuantity, Math.Max(0, i.TotalQuantity - i.AppliedQuantity),
            i.Product == null ? null : FindRegistration(i.Product, p.Crop, p.Target)?.PhiDays)).ToList(),
        p.Applications.OrderByDescending(a => a.AppliedAt).Select(MapApp).ToList(), issues ?? new());

    // ---------- okuma ----------

    public async Task<IDataResult<List<PrescriptionDto>>> GetListAsync(PrescriptionStatus? status, int? fieldId)
    {
        var q = Visible();
        if (fieldId is int f) q = q.Where(p => p.FieldId == f);
        var list = await q.OrderByDescending(p => p.CreatedAt).ToListAsync();
        await ExpireAsync(list);
        if (status is PrescriptionStatus s) list = list.Where(p => p.Status == s).ToList();
        return new SuccessDataResult<List<PrescriptionDto>>(list.Select(p => Map(p)).ToList());
    }

    public async Task<IDataResult<PrescriptionDto>> GetByIdAsync(int id)
    {
        var p = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        if (p == null) return new ErrorDataResult<PrescriptionDto>(Messages.NotFound);
        await ExpireAsync(new[] { p });
        List<IssueDto>? issues = null;
        if (p.Status == PrescriptionStatus.Taslak)
            issues = await Validate(p.Field!, p.Target, p.AreaDecare, p.Items.Select(i => new PrescriptionItemInput(i.ProductId, i.DosePerDecare)).ToList());
        return new SuccessDataResult<PrescriptionDto>(Map(p, issues));
    }

    // ---------- reçete doğrulama ----------

    public async Task<IDataResult<PrescriptionCheckResult>> CheckAsync(PrescriptionCreateDto dto)
    {
        if (!current.IsEngineer) return new ErrorDataResult<PrescriptionCheckResult>(Messages.Forbidden);
        var field = await fieldDal.GetAsync(f => f.Id == dto.FieldId);
        if (field == null || !await access.CanSeeAsync(field.UserId)) return new ErrorDataResult<PrescriptionCheckResult>("Parsel bulunamadı veya çiftçiyle onaylı bağlantınız yok.");
        var issues = await Validate(field, dto.Target, dto.AreaDecare, dto.Items ?? new());
        if (dto.ValidUntil < dto.ValidFrom) issues.Add(new(IssueLevel.Hata, "TARIH", "Geçerlilik bitişi başlangıçtan önce olamaz."));
        return new SuccessDataResult<PrescriptionCheckResult>(new(issues, issues.All(i => i.Level != IssueLevel.Hata)));
    }

    private async Task<List<IssueDto>> Validate(Field field, string? target, decimal area, List<PrescriptionItemInput> items)
    {
        var issues = new List<IssueDto>();
        void Add(IssueLevel l, string c, string m) => issues.Add(new(l, c, m));

        if (area <= 0) Add(IssueLevel.Hata, "ALAN", "Uygulama alanı 0'dan büyük olmalıdır.");
        else if (area > field.AreaDecare) Add(IssueLevel.Hata, "ALAN", $"Uygulama alanı ({area:0.##} da) parsel alanını ({field.AreaDecare:0.##} da) aşıyor.");
        if (items.Count == 0) Add(IssueLevel.Hata, "URUN_YOK", "Reçetede en az bir ürün olmalıdır.");
        foreach (var dup in items.GroupBy(i => i.ProductId).Where(g => g.Count() > 1))
            Add(IssueLevel.Hata, "TEKRAR", "Aynı ürün reçetede birden fazla kez yer alıyor.");

        var ids = items.Select(i => i.ProductId).Distinct().ToList();
        var products = await productDal.Query().Include(p => p.Registrations).Where(p => ids.Contains(p.Id)).ToListAsync();
        var stocks = await stockDal.Query().Where(s => s.UserId == field.UserId && ids.Contains(s.ProductId)).ToListAsync();

        foreach (var it in items)
        {
            var p = products.FirstOrDefault(x => x.Id == it.ProductId);
            if (p == null) { Add(IssueLevel.Hata, "URUN", "Ürün katalogda bulunamadı."); continue; }
            if (!p.IsActive) Add(IssueLevel.Hata, "PASIF", $"{p.Name} katalogda pasif durumda.");
            if (it.DosePerDecare <= 0) { Add(IssueLevel.Hata, "DOZ", $"{p.Name}: doz 0'dan büyük olmalıdır."); continue; }

            if (p.Type == ProductType.Ilac && string.IsNullOrWhiteSpace(target))
                Add(IssueLevel.Hata, "HEDEF", $"{p.Name} bir bitki koruma ürünü; reçetede hedef zararlı/hastalık/ot belirtilmelidir.");
            if (p.Type == ProductType.Tohum && !Same(p.Crop, field.Crop))
                Add(IssueLevel.Hata, "TOHUM_BITKI", $"{p.Name} tohumu {p.Crop} içindir, parseldeki ürün {field.Crop}.");

            var reg = FindRegistration(p, field.Crop, target);
            if (reg == null)
            {
                if (p.Type == ProductType.Ilac)
                {
                    var forCrop = p.Registrations.Any(r => Same(r.Crop, field.Crop));
                    Add(IssueLevel.Hata, forCrop ? "RUHSAT_HEDEF" : "RUHSAT_YOK", forCrop
                        ? $"{p.Name}, {field.Crop} için ruhsatlı ama \"{target}\" hedefi için ruhsatı yok."
                        : $"{p.Name}, {field.Crop} bitkisinde ruhsatlı değil.");
                }
                else if (p.Type == ProductType.Gubre && p.Registrations.Count > 0)
                    Add(IssueLevel.Uyari, "ONERI_DISI", $"{p.Name} için {field.Crop} önerilen bitkiler arasında değil.");
            }
            else
            {
                if (it.DosePerDecare > reg.MaxDosePerDecare)
                    Add(IssueLevel.Hata, "DOZ_FAZLA", $"{p.Name}: {it.DosePerDecare:0.##} {p.Unit}/da, izinli üst sınırı ({reg.MaxDosePerDecare:0.##}) aşıyor.");
                else if (it.DosePerDecare < reg.MinDosePerDecare)
                    Add(IssueLevel.Uyari, "DOZ_AZ", $"{p.Name}: {it.DosePerDecare:0.##} {p.Unit}/da, önerilen alt sınırın ({reg.MinDosePerDecare:0.##}) altında. Etkinlik düşebilir, direnç riski artar.");
                if (reg.PhiDays > 0)
                    Add(IssueLevel.Bilgi, "PHI", $"{p.Name}: hasat öncesi bekleme süresi {reg.PhiDays} gün.");
            }

            if (area > 0)
            {
                var need = it.DosePerDecare * area;
                var valid = stocks.Where(s => s.ProductId == p.Id && s.ExpiryDate >= Today).Sum(s => s.Quantity);
                var expired = stocks.Where(s => s.ProductId == p.Id && s.ExpiryDate < Today).Sum(s => s.Quantity);
                if (valid < need)
                    Add(IssueLevel.Uyari, expired > 0 && valid == 0 ? "SKT" : "STOK_YETERSIZ", expired > 0 && valid == 0
                        ? $"{p.Name}: çiftçinin deposundaki {expired:0.##} {p.Unit} ürünün son kullanma tarihi geçmiş."
                        : $"{p.Name}: gereken {need:0.##} {p.Unit}, çiftçi deposunda geçerli {valid:0.##} {p.Unit} var.");
            }
        }

        // Direnç yönetimi: aynı etki mekanizması grubunun art arda kullanımı (çok etken maddeli ilaçlarda her grup ayrı kontrol edilir)
        static HashSet<string> Groups(string? g) => (g ?? "").Split('+', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToHashSet();
        var groups = products.Where(p => p.Type == ProductType.Ilac && !string.IsNullOrWhiteSpace(p.ModeOfActionGroup)).ToList();
        if (groups.Count > 0)
        {
            var since = DateTime.UtcNow.AddDays(-RotationLookbackDays);
            var last = await applicationDal.Query()
                .Where(a => a.Prescription!.FieldId == field.Id && a.AppliedAt >= since)
                .SelectMany(a => a.Items.Where(i => i.Product!.Type == ProductType.Ilac && i.Product.ModeOfActionGroup != null)
                    .Select(i => new { a.AppliedAt, i.Product!.Name, i.Product.ModeOfActionGroup }))
                .ToListAsync();
            if (last.Count > 0)
            {
                var lastDate = last.Max(x => x.AppliedAt);
                var recent = last.Where(x => x.AppliedAt == lastDate).ToList();
                foreach (var g in groups)
                foreach (var hit in recent)
                {
                    var common = Groups(g.ModeOfActionGroup).Intersect(Groups(hit.ModeOfActionGroup)).ToList();
                    if (common.Count > 0)
                        Add(IssueLevel.Uyari, "ROTASYON", $"{g.Name} ile son uygulamadaki {hit.Name} aynı etki grubunda ({string.Join(", ", common)}; {hit.AppliedAt:dd.MM.yyyy}). Direnç riski: farklı gruba geçin.");
                }
            }
        }
        return issues;
    }

    // ---------- reçete yaşam döngüsü ----------

    public async Task<IDataResult<PrescriptionDto>> CreateAsync(PrescriptionCreateDto dto)
    {
        var check = await CheckAsync(dto);
        if (!check.Success) return new ErrorDataResult<PrescriptionDto>(check.Message);
        var errors = check.Data!.Issues.Where(i => i.Level == IssueLevel.Hata).ToList();
        if (dto.Items == null || dto.Items.Count == 0 || dto.Items.Any(i => i.DosePerDecare <= 0) || dto.AreaDecare <= 0 || dto.ValidUntil < dto.ValidFrom)
            return new ErrorDataResult<PrescriptionDto>(errors.FirstOrDefault()?.Message ?? "Reçete eksik.");
        if (dto.Approve && errors.Count > 0)
            return new ErrorDataResult<PrescriptionDto>("Onaylanamaz: " + errors[0].Message);

        var field = (await fieldDal.GetAsync(f => f.Id == dto.FieldId))!;
        var p = new Prescription
        {
            FieldId = field.Id, Crop = field.Crop, Target = string.IsNullOrWhiteSpace(dto.Target) ? null : dto.Target.Trim(), AreaDecare = dto.AreaDecare,
            ValidFrom = dto.ValidFrom, ValidUntil = dto.ValidUntil, Note = dto.Note, CreatedById = current.Id, TemplateId = dto.TemplateId,
            Status = dto.Approve ? PrescriptionStatus.Onaylandi : PrescriptionStatus.Taslak,
            ApprovedById = dto.Approve ? current.Id : null, ApprovedAt = dto.Approve ? DateTime.UtcNow : null,
            Items = dto.Items.Select(i => new PrescriptionItem { ProductId = i.ProductId, DosePerDecare = i.DosePerDecare, TotalQuantity = Math.Round(i.DosePerDecare * dto.AreaDecare, 3) }).ToList()
        };
        await prescriptionDal.AddAsync(p);
        return await Reload(p.Id, dto.Approve ? "Reçete onaylandı." : "Reçete taslak olarak kaydedildi.");
    }

    private async Task<IDataResult<PrescriptionDto>> Reload(int id, string message)
    {
        var r = await GetByIdAsync(id);
        return r.Success ? new SuccessDataResult<PrescriptionDto>(r.Data!, message) : r;
    }

    public async Task<IDataResult<PrescriptionDto>> ApproveAsync(int id)
    {
        if (!current.IsEngineer) return new ErrorDataResult<PrescriptionDto>(Messages.Forbidden);
        var p = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        if (p == null) return new ErrorDataResult<PrescriptionDto>(Messages.NotFound);
        if (p.Status != PrescriptionStatus.Taslak) return new ErrorDataResult<PrescriptionDto>("Sadece taslak reçeteler onaylanabilir.");
        var issues = await Validate(p.Field!, p.Target, p.AreaDecare, p.Items.Select(i => new PrescriptionItemInput(i.ProductId, i.DosePerDecare)).ToList());
        var err = issues.FirstOrDefault(i => i.Level == IssueLevel.Hata);
        if (err != null) return new ErrorDataResult<PrescriptionDto>("Onaylanamaz: " + err.Message);
        if (p.ValidUntil < Today) return new ErrorDataResult<PrescriptionDto>("Geçerlilik süresi geçmiş reçete onaylanamaz.");
        p.Status = PrescriptionStatus.Onaylandi;
        p.ApprovedById = current.Id;
        p.ApprovedAt = DateTime.UtcNow;
        await prescriptionDal.UpdateAsync(p);
        return await Reload(id, "Reçete onaylandı.");
    }

    public async Task<IDataResult<PrescriptionDto>> CancelAsync(int id)
    {
        if (!current.IsEngineer) return new ErrorDataResult<PrescriptionDto>(Messages.Forbidden);
        var p = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        if (p == null) return new ErrorDataResult<PrescriptionDto>(Messages.NotFound);
        if (p.Status is PrescriptionStatus.Tamamlandi or PrescriptionStatus.IptalEdildi)
            return new ErrorDataResult<PrescriptionDto>("Tamamlanmış veya iptal edilmiş reçete iptal edilemez.");
        p.Status = PrescriptionStatus.IptalEdildi;
        await prescriptionDal.UpdateAsync(p);
        return await Reload(id, "Reçete iptal edildi.");
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        if (!current.IsEngineer) return new ErrorResult(Messages.Forbidden);
        var p = await Visible().FirstOrDefaultAsync(x => x.Id == id);
        if (p == null) return new ErrorResult(Messages.NotFound);
        if (p.Status != PrescriptionStatus.Taslak) return new ErrorResult("Sadece taslak reçete silinebilir; diğerleri iptal edilir (denetim izi korunur).");
        await prescriptionDal.DeleteAsync(p);
        return new SuccessResult("Taslak silindi.");
    }

    // ---------- uygulama bildirimi ----------

    public async Task<IDataResult<ApplicationResultDto>> AddApplicationAsync(int id, ApplicationCreateDto dto)
    {
        var p = await Full().FirstOrDefaultAsync(x => x.Id == id);
        if (p == null || !await access.CanSeeAsync(p.Field!.UserId)) return new ErrorDataResult<ApplicationResultDto>(Messages.NotFound);
        await ExpireAsync(new[] { p });
        if (p.Status == PrescriptionStatus.SuresiDoldu) return new ErrorDataResult<ApplicationResultDto>("Reçetenin geçerlilik süresi dolmuş. Mühendisten yeni reçete isteyin.");
        if (p.Status is not (PrescriptionStatus.Onaylandi or PrescriptionStatus.KismenUygulandi))
            return new ErrorDataResult<ApplicationResultDto>("Sadece onaylı reçeteye uygulama girilebilir.");

        var appliedAt = (dto.AppliedAt ?? DateTime.UtcNow).ToUniversalTime();
        if (appliedAt > DateTime.UtcNow.AddMinutes(10)) return new ErrorDataResult<ApplicationResultDto>("Uygulama zamanı ileri bir tarih olamaz.");
        if (DateOnly.FromDateTime(appliedAt) < p.ValidFrom) return new ErrorDataResult<ApplicationResultDto>("Uygulama tarihi reçete geçerlilik başlangıcından önce.");
        var remainingArea = p.AreaDecare - p.AppliedAreaDecare;
        if (dto.AreaDecare <= 0) return new ErrorDataResult<ApplicationResultDto>("Uygulanan alan 0'dan büyük olmalıdır.");
        if (dto.AreaDecare > remainingArea + 0.001m) return new ErrorDataResult<ApplicationResultDto>($"Uygulanan alan kalan alanı ({remainingArea:0.##} da) aşıyor.");
        if (dto.Items == null || dto.Items.Count == 0) return new ErrorDataResult<ApplicationResultDto>("Kullanılan ürün miktarlarını girin.");
        if (dto.Items.Any(i => p.Items.All(x => x.ProductId != i.ProductId))) return new ErrorDataResult<ApplicationResultDto>("Reçetede olmayan ürün bildirilemez.");
        if (dto.Items.Any(i => i.Quantity < 0)) return new ErrorDataResult<ApplicationResultDto>("Miktar negatif olamaz.");

        var flags = new List<IssueDto>();
        void Flag(IssueLevel l, string c, string m) => flags.Add(new(l, c, m));
        var field = p.Field!;

        // Doz sapması
        var appItems = new List<ApplicationItem>();
        foreach (var inp in dto.Items)
        {
            var it = p.Items.First(x => x.ProductId == inp.ProductId);
            var dose = Math.Round(inp.Quantity / dto.AreaDecare, 3);
            var dev = it.DosePerDecare == 0 ? 0 : Math.Round((dose - it.DosePerDecare) / it.DosePerDecare * 100m, 1);
            if (Math.Abs(dev) > DoseErrorPercent)
                Flag(IssueLevel.Hata, "DOZ_SAPMA", $"{it.Product!.Name}: uygulanan {dose:0.##} {it.Product.Unit}/da, reçete {it.DosePerDecare:0.##} (%{dev:+0.#;-0.#}).");
            else if (Math.Abs(dev) > DoseWarnPercent)
                Flag(IssueLevel.Uyari, "DOZ_SAPMA", $"{it.Product!.Name}: uygulanan doz reçeteden %{dev:+0.#;-0.#} farklı.");
            var reg = FindRegistration(it.Product!, p.Crop, p.Target);
            if (reg != null && dose > reg.MaxDosePerDecare)
                Flag(IssueLevel.Hata, "RUHSAT_DOZ", $"{it.Product!.Name}: uygulanan doz ruhsatlı üst sınırı ({reg.MaxDosePerDecare:0.##}) aşıyor.");
            appItems.Add(new ApplicationItem { ProductId = it.ProductId, Quantity = inp.Quantity, DosePerDecare = dose, PrescribedDosePerDecare = it.DosePerDecare, DeviationPercent = dev });
        }
        foreach (var missing in p.Items.Where(x => dto.Items.All(i => i.ProductId != x.ProductId)))
            Flag(IssueLevel.Uyari, "URUN_EKSIK", $"{missing.Product!.Name} bu uygulamada bildirilmedi.");

        // GPS kanıtı: parsel sınırı çizilmişse poligon içi testi (+ tolerans), yoksa merkez + alan yarıçapı yaklaşımı
        double? distance = null; bool? inside = null;
        var ring = SonAI.Core.Utilities.Geo.GeoUtil.Parse(field.BoundaryJson);
        if (dto.Latitude is double lat && dto.Longitude is double lon)
        {
            if (ring is { Count: >= 3 })
            {
                var within = SonAI.Core.Utilities.Geo.GeoUtil.Contains(ring, lat, lon);
                distance = within ? 0 : Math.Round(SonAI.Core.Utilities.Geo.GeoUtil.DistanceToRingM(ring, lat, lon));
                inside = within || distance <= GpsToleranceM;
                if (inside == false) Flag(IssueLevel.Uyari, "GPS_DISI", $"Konum parsel sınırının yaklaşık {distance:0} m dışında.");
            }
            else
            {
                distance = Math.Round(Haversine(lat, lon, field.Latitude, field.Longitude));
                var radius = Math.Sqrt((double)field.AreaDecare * 1000 / Math.PI) + GpsToleranceM;
                inside = distance <= radius;
                if (inside == false) Flag(IssueLevel.Uyari, "GPS_DISI", $"Konum parselden yaklaşık {distance:0} m uzakta (izin verilen ~{radius:0} m).");
            }
        }
        else Flag(IssueLevel.Uyari, "GPS_YOK", "Uygulama konumu alınmadı.");
        if (string.IsNullOrWhiteSpace(dto.PhotoUrl)) Flag(IssueLevel.Bilgi, "FOTO_YOK", "Uygulama fotoğrafı eklenmedi.");

        // Hava uygunluğu
        double? wind = dto.WindKmh, temp = dto.TempC, rain = dto.RainMm;
        if (wind == null || temp == null || rain == null)
        {
            try
            {
                var w = await weather.GetReportAsync(field.Latitude, field.Longitude);
                var hour = w.Data?.NextHours.OrderBy(h => Math.Abs((h.Time - appliedAt).TotalMinutes)).FirstOrDefault();
                if (hour != null) { wind ??= hour.Wind; temp ??= hour.Temp; rain ??= hour.Precipitation; }
            }
            catch { /* hava servisi yoksa kayıt yine alınır */ }
        }
        var risks = new List<string>();
        var hasSpray = p.Items.Any(i => i.Product!.Type == ProductType.Ilac);
        if (wind >= SprayMaxWindKmh) risks.Add($"rüzgar {wind:0} km/sa");
        if (rain > SprayMaxRainMm) risks.Add($"yağış {rain:0.#} mm");
        if (temp < SprayMinTempC || temp > SprayMaxTempC) risks.Add($"sıcaklık {temp:0.#} °C");
        var weatherRisk = hasSpray && risks.Count > 0;
        if (weatherRisk) Flag(IssueLevel.Uyari, "HAVA_RISK", "Uygulama riskli hava koşulunda yapıldı: " + string.Join(", ", risks) + ".");
        if (wind == null && temp == null) Flag(IssueLevel.Bilgi, "HAVA_YOK", "Uygulama anı hava verisi alınamadı.");

        // Stoktan düşüm (son kullanma tarihine göre FIFO, süresi geçenler kullanılmaz)
        var ids = appItems.Select(i => i.ProductId).ToList();
        var stocks = await stockDal.Query().Where(s => s.UserId == field.UserId && ids.Contains(s.ProductId)).OrderBy(s => s.ExpiryDate).ToListAsync();
        var appDate = DateOnly.FromDateTime(appliedAt);
        foreach (var ai in appItems)
        {
            var left = ai.Quantity;
            foreach (var s in stocks.Where(s => s.ProductId == ai.ProductId && s.ExpiryDate >= appDate && s.Quantity > 0))
            {
                var take = Math.Min(left, s.Quantity);
                s.Quantity -= take; left -= take;
                if (left <= 0) break;
            }
            var name = p.Items.First(x => x.ProductId == ai.ProductId).Product!.Name;
            if (left > 0)
            {
                var expired = stocks.Any(s => s.ProductId == ai.ProductId && s.ExpiryDate < appDate && s.Quantity > 0);
                Flag(expired ? IssueLevel.Hata : IssueLevel.Uyari, expired ? "SKT" : "STOK_DISI", expired
                    ? $"{name}: geçerli stok yetmedi, depoda yalnızca son kullanma tarihi geçmiş parti var. Süresi geçmiş ürün kullanılmış olabilir."
                    : $"{name}: {left:0.##} birim depo kaydı dışında kullanıldı.");
            }
            var item = p.Items.First(x => x.ProductId == ai.ProductId);
            item.AppliedQuantity += ai.Quantity;
        }

        var app = new PrescriptionApplication
        {
            AppliedById = current.Id, AppliedAt = appliedAt, AreaDecare = dto.AreaDecare, Latitude = dto.Latitude, Longitude = dto.Longitude,
            DistanceToFieldM = distance, GpsInsideField = inside, PhotoUrl = dto.PhotoUrl, WindKmh = wind, TempC = temp, RainMm = rain,
            WeatherRisk = weatherRisk, Note = dto.Note, FlagsJson = JsonSerializer.Serialize(flags, Json), Items = appItems
        };
        p.Applications.Add(app);
        p.AppliedAreaDecare += dto.AreaDecare;
        p.Status = p.AppliedAreaDecare >= p.AreaDecare - 0.001m ? PrescriptionStatus.Tamamlandi : PrescriptionStatus.KismenUygulandi;

        // Tarla günlüğüne otomatik kayıt
        var type = p.Items.Any(i => i.Product!.Type == ProductType.Ilac) ? ActivityType.Ilaclama
            : p.Items.All(i => i.Product!.Type == ProductType.Tohum) ? ActivityType.Ekim : ActivityType.Gubreleme;
        await activityDal.AddAsync(new FieldActivity
        {
            FieldId = field.Id, Type = type, Date = appDate, PhotoUrl = dto.PhotoUrl,
            Product = string.Join(", ", p.Items.Select(i => i.Product!.Name)),
            Dose = string.Join(", ", appItems.Select(a => $"{a.DosePerDecare:0.##} {p.Items.First(i => i.ProductId == a.ProductId).Product!.Unit}/da")),
            Note = $"Reçete #{p.Id} kapsamında {dto.AreaDecare:0.##} da uygulama." + (string.IsNullOrWhiteSpace(dto.Note) ? "" : " " + dto.Note)
        });
        await prescriptionDal.UpdateAsync(p);

        var fresh = (await GetByIdAsync(id)).Data!;
        var msg = flags.Any(f => f.Level == IssueLevel.Hata) ? "Uygulama kaydedildi; kritik uyarılar var." : flags.Any(f => f.Level == IssueLevel.Uyari) ? "Uygulama kaydedildi; uyarılar var." : "Uygulama kaydedildi.";
        return new SuccessDataResult<ApplicationResultDto>(new(MapApp(app), fresh), msg);
    }

    private static double Haversine(double lat1, double lon1, double lat2, double lon2)
    {
        const double R = 6371000;
        double dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) + Math.Cos(lat1 * Math.PI / 180) * Math.Cos(lat2 * Math.PI / 180) * Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        return 2 * R * Math.Asin(Math.Sqrt(a));
    }

    // ---------- PHI ve karne ----------

    public async Task<IDataResult<PhiStatusDto>> GetPhiStatusAsync(int fieldId)
    {
        var field = await fieldDal.GetAsync(f => f.Id == fieldId);
        if (field == null || !await access.CanSeeAsync(field.UserId)) return new ErrorDataResult<PhiStatusDto>(Messages.NotFound);
        var list = await Full().Where(p => p.FieldId == fieldId && p.Applications.Any()).ToListAsync();
        DateOnly? safe = null; string? reason = null;
        foreach (var p in list)
        {
            var d = SafeHarvest(p);
            if (d != null && (safe == null || d > safe))
            {
                safe = d;
                var names = p.Items.Where(i => i.Product?.Type == ProductType.Ilac).Select(i => i.Product!.Name);
                reason = $"Reçete #{p.Id}: {string.Join(", ", names)}";
            }
        }
        var days = safe == null ? 0 : Math.Max(0, safe.Value.DayNumber - Today.DayNumber);
        return new SuccessDataResult<PhiStatusDto>(new(fieldId, safe, days, days > 0 ? reason : null));
    }

    public async Task<IDataResult<ScorecardDto>> GetScorecardAsync(int fieldId)
    {
        var field = await fieldDal.GetAsync(f => f.Id == fieldId, f => f.User);
        if (field == null || !await access.CanSeeAsync(field.UserId)) return new ErrorDataResult<ScorecardDto>(Messages.NotFound);
        var from = Today.AddDays(-365);
        var list = await Visible().Where(p => p.FieldId == fieldId && p.ValidFrom >= from).OrderBy(p => p.ValidFrom).ToListAsync();
        var apps = list.SelectMany(p => p.Applications).ToList();
        var totals = apps.SelectMany(a => a.Items)
            .GroupBy(i => $"{(string.IsNullOrWhiteSpace(i.Product?.ActiveIngredient) ? i.Product?.Name : i.Product!.ActiveIngredient)} ({i.Product?.Unit})")
            .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));
        var phi = (await GetPhiStatusAsync(fieldId)).Data!;
        return new SuccessDataResult<ScorecardDto>(new(field.ToDto(), $"{from:dd.MM.yyyy} – {Today:dd.MM.yyyy}", phi, list.Select(p => Map(p)).ToList(),
            apps.Count, apps.Count(a => Flags(a.FlagsJson).Any(f => f.Level != IssueLevel.Bilgi)), totals));
    }
}
