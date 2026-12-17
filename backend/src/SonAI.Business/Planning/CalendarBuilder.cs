using Microsoft.EntityFrameworkCore;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Planning;

/// <summary>Takvimi tek yerde kurar: çiftçinin hatırlatıcıları, reçete son günleri, destek/hibe son başvuru günleri
/// ve sigorta poliçe bitişleri. Hem API (takvim ekranı) hem bildirim işi (telefon bildirimi) aynı listeyi kullanır.</summary>
public class CalendarBuilder(IUserDal users, IFieldDal fieldsDal, IReminderDal reminders, IPrescriptionDal prescriptions,
    ISupportProgramDal programs, IInsurancePolicyDal policies, IFarmerFollowDal follows, IFarmProfileDal profiles)
{
    /// <summary>Türkiye saati (UTC+3, yaz saati uygulaması yok).</summary>
    public static DateOnly Today() => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3));

    public static readonly Dictionary<ActivityType, string> TaskLabel = new()
    {
        [ActivityType.Ekim] = "Ekim / dikim", [ActivityType.Gubreleme] = "Gübreleme", [ActivityType.Ilaclama] = "İlaçlama",
        [ActivityType.Sulama] = "Sulama", [ActivityType.Hasat] = "Hasat", [ActivityType.Capalama] = "Çapalama",
        [ActivityType.Budama] = "Budama", [ActivityType.ToprakIsleme] = "Toprak işleme", [ActivityType.Diger] = "Diğer iş",
    };

    public static readonly Dictionary<SupportKind, string> KindLabel = new()
    { [SupportKind.Destek] = "Destek", [SupportKind.Hibe] = "Hibe", [SupportKind.Sigorta] = "Sigorta" };

    public async Task<List<CalendarEventDto>> BuildAsync(int userId, DateOnly from, DateOnly to)
    {
        var today = Today();
        var u = await users.GetAsync(x => x.Id == userId);
        if (u == null) return new();
        var profile = await profiles.GetAsync(x => x.UserId == userId);
        var isEngineer = u.Role == UserRole.Engineer;
        var linked = follows.Query().Where(f => f.EngineerId == userId && f.Status == FollowStatus.Onaylandi).Select(f => f.FarmerId);
        var fields = await fieldsDal.Query().Include(f => f.User)
            .Where(f => isEngineer ? linked.Contains(f.UserId) : f.UserId == userId).ToListAsync();
        var fieldIds = fields.Select(f => f.Id).ToList();
        var list = new List<CalendarEventDto>();

        // 1) Çiftçinin kendi hatırlatıcıları
        foreach (var r in await reminders.Query().Include(r => r.Field).Where(r => r.UserId == userId && r.Date >= from && r.Date <= to).ToListAsync())
        {
            var late = r.DoneAt == null && r.Date < today;
            list.Add(new CalendarEventDto($"g{r.Id}", "Gorev", r.Date, r.Title, late ? "Tarihi geçti, yapıldıysa işaretleyin." : r.Note,
                r.FieldId, r.Field?.Name, r.FieldId != null ? $"/arazi/{r.FieldId}" : null, late ? "danger" : "info", r.DoneAt != null,
                r.RemindDaysBefore > 0 ? new() { r.RemindDaysBefore, 0 } : new() { 0 }, r.Id, r.Type));
        }

        // 2) Reçete son uygulama günleri
        var active = new[] { PrescriptionStatus.Onaylandi, PrescriptionStatus.KismenUygulandi };
        foreach (var p in await prescriptions.Query().Include(p => p.Field).ThenInclude(f => f!.User)
                     .Where(p => fieldIds.Contains(p.FieldId) && active.Contains(p.Status) && p.ValidUntil >= from && p.ValidUntil <= to).ToListAsync())
        {
            var left = p.ValidUntil.DayNumber - today.DayNumber;
            var who = isEngineer ? $"{p.Field?.User?.FullName} · " : "";
            list.Add(new CalendarEventDto($"r{p.Id}", "Recete", p.ValidUntil, $"Reçete son günü: {p.Field?.Name}",
                $"{who}{p.Target ?? p.Crop} için {p.AreaDecare - p.AppliedAreaDecare:0.#} dönüm uygulanmadı.", p.FieldId, p.Field?.Name,
                $"/receteler/{p.Id}", left <= 3 ? "danger" : "warning", false, new() { 3, 0 }));
        }

        if (isEngineer) return Sort(list);

        // 3) Destek, hibe ve sigorta programları: uygun olmayanlar takvime girmez.
        foreach (var p in await programs.Query().Where(p => p.IsActive && ((p.ApplyEnd >= from && p.ApplyEnd <= to) || (p.ApplyStart >= from && p.ApplyStart <= to))).ToListAsync())
        {
            var e = SupportEligibility.Evaluate(p, u, profile, fields, today);
            if (e.Status == EligibilityStatus.UygunDegil) continue;
            var label = KindLabel[p.Kind];
            var text = e.Status == EligibilityStatus.BilgiEksik ? "Uygunluk için bilgi eksik; kontrol edin." : "Uygun görünüyorsunuz.";
            if (p.ApplyStart is { } s && s >= from && s <= to && s > today)
                list.Add(new CalendarEventDto($"s{p.Id}a", p.Kind.ToString(), s, $"{label} başvurusu açılıyor: {p.Title}", text, null, null,
                    $"/destekler/{p.Id}", "info", false, new() { 0 }));
            if (p.ApplyEnd is { } end && end >= from && end <= to)
            {
                var left = end.DayNumber - today.DayNumber;
                list.Add(new CalendarEventDto($"s{p.Id}", p.Kind.ToString(), end, $"Son başvuru günü: {p.Title}", text, null, null,
                    $"/destekler/{p.Id}", left <= 7 ? "danger" : "warning", false, new() { 7, 1 }));
            }
        }

        // 4) Sigorta poliçesi bitişleri
        foreach (var p in await policies.Query().Include(p => p.Field).Where(p => p.UserId == userId && p.EndDate >= from && p.EndDate <= to).ToListAsync())
        {
            var left = p.EndDate.DayNumber - today.DayNumber;
            list.Add(new CalendarEventDto($"p{p.Id}", "Police", p.EndDate, $"Sigorta poliçesi bitiyor: {p.Field?.Name ?? p.Crop ?? p.PolicyNo ?? "poliçe"}",
                "Yenilemezseniz don, dolu ve fırtına zararı karşılanmaz.", p.FieldId, p.Field?.Name, "/sigorta",
                left <= 7 ? "danger" : "warning", false, new() { 30, 7, 1 }));
        }
        return Sort(list);
    }

    private static List<CalendarEventDto> Sort(List<CalendarEventDto> l) => l.OrderBy(x => x.Date).ThenBy(x => x.Done).ThenBy(x => x.Kind).ToList();
}
