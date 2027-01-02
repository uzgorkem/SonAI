using Microsoft.EntityFrameworkCore;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Business.Mapping;
using SonAI.Business.Planning;
using SonAI.Business.ValidationRules;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Concrete;

public class CalendarManager(CalendarBuilder builder, IReminderDal reminders, IFieldDal fields, IFieldActivityDal activities, ICurrentUser current,
    ReminderUpsertValidator validator) : ICalendarService
{
    private static ReminderDto Map(Reminder r) => new(r.Id, r.FieldId, r.Field?.Name, r.Type, r.Title, r.Date, r.RemindDaysBefore, r.Note, r.DoneAt);

    public async Task<IDataResult<List<CalendarEventDto>>> GetAsync(DateOnly? from, DateOnly? to)
    {
        var today = CalendarBuilder.Today();
        var f = from ?? today.AddDays(-30);
        var t = to ?? today.AddDays(180);
        if (t.DayNumber - f.DayNumber > 800) return new ErrorDataResult<List<CalendarEventDto>>("Tarih aralığı en fazla 2 yıl olabilir.");
        return new SuccessDataResult<List<CalendarEventDto>>(await builder.BuildAsync(current.Id, f, t));
    }

    public async Task<IDataResult<List<ReminderDto>>> GetRemindersAsync() =>
        new SuccessDataResult<List<ReminderDto>>((await reminders.Query().Include(r => r.Field).Where(r => r.UserId == current.Id)
            .OrderBy(r => r.Date).ToListAsync()).Select(Map).ToList());

    private async Task<IResult> Check(ReminderUpsertDto dto)
    {
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return v;
        if (dto.FieldId != null && !await fields.Query().AnyAsync(x => x.Id == dto.FieldId && x.UserId == current.Id))
            return new ErrorResult("Arazi bulunamadı.");
        return new SuccessResult();
    }

    private static void Apply(Reminder r, ReminderUpsertDto dto)
    {
        r.FieldId = dto.FieldId; r.Type = dto.Type; r.Date = dto.Date; r.RemindDaysBefore = dto.RemindDaysBefore;
        r.Title = string.IsNullOrWhiteSpace(dto.Title) ? CalendarBuilder.TaskLabel[dto.Type] : dto.Title.Trim();
        r.Note = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim();
    }

    private async Task<ReminderDto> Reload(int id) => Map(await reminders.Query().Include(r => r.Field).FirstAsync(r => r.Id == id));

    public async Task<IDataResult<ReminderDto>> AddReminderAsync(ReminderUpsertDto dto)
    {
        var c = await Check(dto);
        if (!c.Success) return new ErrorDataResult<ReminderDto>(c.Message);
        var r = new Reminder { UserId = current.Id };
        Apply(r, dto);
        await reminders.AddAsync(r);
        return new SuccessDataResult<ReminderDto>(await Reload(r.Id), "Hatırlatıcı eklendi.");
    }

    public async Task<IDataResult<ReminderDto>> UpdateReminderAsync(int id, ReminderUpsertDto dto)
    {
        var r = await reminders.GetAsync(x => x.Id == id);
        if (r == null || r.UserId != current.Id) return new ErrorDataResult<ReminderDto>(Messages.NotFound);
        var c = await Check(dto);
        if (!c.Success) return new ErrorDataResult<ReminderDto>(c.Message);
        Apply(r, dto);
        await reminders.UpdateAsync(r);
        return new SuccessDataResult<ReminderDto>(await Reload(r.Id), "Hatırlatıcı güncellendi.");
    }

    public async Task<IDataResult<ReminderDto>> SetDoneAsync(int id, bool done, bool logActivity = false)
    {
        var r = await reminders.GetAsync(x => x.Id == id);
        if (r == null || r.UserId != current.Id) return new ErrorDataResult<ReminderDto>(Messages.NotFound);
        var wasDone = r.DoneAt != null;
        r.DoneAt = done ? DateTime.UtcNow : null;
        await reminders.UpdateAsync(r);
        // Arazili bir iş yapıldıysa arazinin uygulama geçmişine aynı türle kayıt düşülür (mühendis de görür).
        if (done && !wasDone && logActivity && r.FieldId != null)
        {
            await activities.AddAsync(new FieldActivity { FieldId = r.FieldId.Value, Type = r.Type, Date = CalendarBuilder.Today(),
                Note = string.IsNullOrWhiteSpace(r.Note) ? $"Takvimden: {r.Title}" : $"Takvimden: {r.Title}. {r.Note}" });
            return new SuccessDataResult<ReminderDto>(await Reload(r.Id), "Yapıldı. Arazinin uygulama geçmişine de eklendi.");
        }
        return new SuccessDataResult<ReminderDto>(await Reload(r.Id), done ? "Yapıldı olarak işaretlendi." : "Yapılmadı olarak işaretlendi.");
    }

    public async Task<IResult> DeleteReminderAsync(int id)
    {
        var r = await reminders.GetAsync(x => x.Id == id);
        if (r == null || r.UserId != current.Id) return new ErrorResult(Messages.NotFound);
        await reminders.DeleteAsync(r);
        return new SuccessResult("Hatırlatıcı silindi.");
    }
}

public class SupportProgramManager(ISupportProgramDal programs, IUserDal users, IFieldDal fields, IFarmProfileDal profiles, ICurrentUser current,
    SupportProgramUpsertValidator validator) : ISupportProgramService
{
    private async Task<(User? U, FarmProfile? P, List<Field> F)> Me()
    {
        var u = await users.GetAsync(x => x.Id == current.Id);
        if (u == null || u.Role != UserRole.Farmer) return (null, null, new());
        return (u, await profiles.GetAsync(x => x.UserId == u.Id), await fields.GetListAsync(f => f.UserId == u.Id));
    }

    private static SupportProgramDto Map(SupportProgram p, User? u, FarmProfile? pr, List<Field> f, DateOnly today)
    {
        var (phase, left) = SupportEligibility.Phase(p, today);
        return new SupportProgramDto(p.Id, p.Kind, p.Title, p.Institution, p.Summary, p.Amount, p.ApplyStart, p.ApplyEnd, p.DateNote,
            SupportEligibility.Split(p.Crops), SupportEligibility.Split(p.Provinces), p.MinAge, p.MaxAge, p.RequiresCks, p.MinDecare,
            p.HowToApply, p.Url, p.Source, p.IsActive, p.UpdatedAt, phase, left, u == null ? null : SupportEligibility.Evaluate(p, u, pr, f, today));
    }

    public async Task<IDataResult<List<SupportProgramDto>>> GetListAsync(SupportKind? kind, bool includeInactive)
    {
        var (u, pr, f) = await Me();
        var today = CalendarBuilder.Today();
        var q = programs.Query().Where(p => (includeInactive && current.IsAdmin) || p.IsActive);
        if (kind != null) q = q.Where(p => p.Kind == kind);
        var list = (await q.ToListAsync()).Select(p => Map(p, u, pr, f, today))
            // Önce açık başvurular (bitişi yakın olan üstte), sonra yakında açılacaklar, belirsizler, en son kapananlar.
            .OrderBy(p => p.Phase switch { "Acik" => 0, "Yakinda" => 1, "Belirsiz" => 2, _ => 3 })
            .ThenBy(p => p.Eligibility?.Status == EligibilityStatus.UygunDegil ? 1 : 0)
            .ThenBy(p => p.ApplyEnd ?? DateOnly.MaxValue).ThenBy(p => p.Title).ToList();
        return new SuccessDataResult<List<SupportProgramDto>>(list);
    }

    public async Task<IDataResult<SupportProgramDto>> GetByIdAsync(int id)
    {
        var p = await programs.GetAsync(x => x.Id == id && (x.IsActive || current.IsAdmin));
        if (p == null) return new ErrorDataResult<SupportProgramDto>(Messages.NotFound);
        var (u, pr, f) = await Me();
        return new SuccessDataResult<SupportProgramDto>(Map(p, u, pr, f, CalendarBuilder.Today()));
    }

    private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
    private static string? CleanList(string? s) { var l = SupportEligibility.Split(s); return l.Count == 0 ? null : string.Join(", ", l); }

    private static void Apply(SupportProgram p, SupportProgramUpsertDto d)
    {
        p.Kind = d.Kind; p.Title = d.Title.Trim(); p.Institution = Clean(d.Institution) ?? ""; p.Summary = Clean(d.Summary) ?? "";
        p.Amount = Clean(d.Amount); p.ApplyStart = d.ApplyStart; p.ApplyEnd = d.ApplyEnd; p.DateNote = Clean(d.DateNote);
        p.Crops = CleanList(d.Crops); p.Provinces = CleanList(d.Provinces); p.MinAge = d.MinAge; p.MaxAge = d.MaxAge;
        p.RequiresCks = d.RequiresCks; p.MinDecare = d.MinDecare is > 0 ? d.MinDecare : null; p.HowToApply = Clean(d.HowToApply);
        p.Url = Clean(d.Url); p.Source = Clean(d.Source); p.IsActive = d.IsActive; p.UpdatedAt = DateTime.UtcNow;
    }

    public async Task<IDataResult<SupportProgramDto>> AddAsync(SupportProgramUpsertDto dto)
    {
        if (!current.IsAdmin) return new ErrorDataResult<SupportProgramDto>(Messages.Forbidden);
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<SupportProgramDto>(v.Message);
        var p = new SupportProgram();
        Apply(p, dto);
        await programs.AddAsync(p);
        return new SuccessDataResult<SupportProgramDto>(Map(p, null, null, new(), CalendarBuilder.Today()), "Program eklendi.");
    }

    public async Task<IDataResult<SupportProgramDto>> UpdateAsync(int id, SupportProgramUpsertDto dto)
    {
        if (!current.IsAdmin) return new ErrorDataResult<SupportProgramDto>(Messages.Forbidden);
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return new ErrorDataResult<SupportProgramDto>(v.Message);
        var p = await programs.GetAsync(x => x.Id == id);
        if (p == null) return new ErrorDataResult<SupportProgramDto>(Messages.NotFound);
        Apply(p, dto);
        await programs.UpdateAsync(p);
        return new SuccessDataResult<SupportProgramDto>(Map(p, null, null, new(), CalendarBuilder.Today()), "Program güncellendi.");
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        if (!current.IsAdmin) return new ErrorResult(Messages.Forbidden);
        var p = await programs.GetAsync(x => x.Id == id);
        if (p == null) return new ErrorResult(Messages.NotFound);
        await programs.DeleteAsync(p);
        return new SuccessResult("Program silindi.");
    }

    public async Task<IDataResult<FarmProfileDto>> GetFarmProfileAsync()
    {
        var pr = await profiles.GetAsync(x => x.UserId == current.Id);
        return new SuccessDataResult<FarmProfileDto>(new(pr?.BirthYear, pr?.CksRegistered));
    }

    public async Task<IDataResult<FarmProfileDto>> SetFarmProfileAsync(FarmProfileDto dto)
    {
        var year = CalendarBuilder.Today().Year;
        if (dto.BirthYear != null && (dto.BirthYear < year - 100 || dto.BirthYear > year - 16))
            return new ErrorDataResult<FarmProfileDto>("Doğum yılı geçersiz.");
        var pr = await profiles.GetAsync(x => x.UserId == current.Id);
        if (pr == null)
            await profiles.AddAsync(new FarmProfile { UserId = current.Id, BirthYear = dto.BirthYear, CksRegistered = dto.CksRegistered });
        else
        {
            pr.BirthYear = dto.BirthYear; pr.CksRegistered = dto.CksRegistered;
            await profiles.UpdateAsync(pr);
        }
        return new SuccessDataResult<FarmProfileDto>(new(dto.BirthYear, dto.CksRegistered), "Bilgileriniz kaydedildi.");
    }
}

public class InsuranceManager(IInsurancePolicyDal policies, IFieldDal fields, ICurrentUser current, InsurancePolicyUpsertValidator validator) : IInsuranceService
{
    private static InsurancePolicyDto Map(InsurancePolicy p, DateOnly today)
    {
        var left = p.EndDate.DayNumber - today.DayNumber;
        var status = p.StartDate > today ? "Baslamadi" : left < 0 ? "Bitti" : left <= 30 ? "Bitiyor" : "Aktif";
        return new(p.Id, p.FieldId, p.Field?.Name, p.PolicyNo, p.Company, p.Crop ?? p.Field?.Crop, p.Coverage, p.StartDate, p.EndDate, p.Note, status, left);
    }

    public async Task<IDataResult<InsuranceOverviewDto>> GetOverviewAsync()
    {
        var today = CalendarBuilder.Today();
        var list = await policies.Query().Include(p => p.Field).Where(p => p.UserId == current.Id).OrderByDescending(p => p.EndDate).ToListAsync();
        var mine = await fields.GetListAsync(f => f.UserId == current.Id);
        var covered = list.Where(p => p.EndDate >= today && p.FieldId != null).Select(p => p.FieldId!.Value).ToHashSet();
        var uninsured = mine.Where(f => !covered.Contains(f.Id)).OrderBy(f => f.Name).Select(f => new UninsuredFieldDto(f.Id, f.Name, f.Crop, f.AreaDecare)).ToList();
        return new SuccessDataResult<InsuranceOverviewDto>(new(list.Select(p => Map(p, today)).ToList(), uninsured));
    }

    private async Task<IResult> Check(InsurancePolicyUpsertDto dto)
    {
        if (current.IsEngineer || current.IsAdmin) return new ErrorResult(Messages.Forbidden);
        var v = ValidationTool.Validate(validator, dto);
        if (!v.Success) return v;
        if (dto.FieldId != null && !await fields.Query().AnyAsync(x => x.Id == dto.FieldId && x.UserId == current.Id)) return new ErrorResult("Arazi bulunamadı.");
        return new SuccessResult();
    }

    private static void Apply(InsurancePolicy p, InsurancePolicyUpsertDto d)
    {
        static string? C(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
        p.FieldId = d.FieldId; p.PolicyNo = C(d.PolicyNo); p.Company = C(d.Company); p.Crop = C(d.Crop); p.Coverage = C(d.Coverage);
        p.StartDate = d.StartDate; p.EndDate = d.EndDate; p.Note = C(d.Note);
    }

    private async Task<InsurancePolicyDto> Reload(int id) =>
        Map(await policies.Query().Include(p => p.Field).FirstAsync(p => p.Id == id), CalendarBuilder.Today());

    public async Task<IDataResult<InsurancePolicyDto>> AddAsync(InsurancePolicyUpsertDto dto)
    {
        var c = await Check(dto);
        if (!c.Success) return new ErrorDataResult<InsurancePolicyDto>(c.Message);
        var p = new InsurancePolicy { UserId = current.Id };
        Apply(p, dto);
        await policies.AddAsync(p);
        return new SuccessDataResult<InsurancePolicyDto>(await Reload(p.Id), "Poliçe kaydedildi. Bitişinden önce hatırlatacağız.");
    }

    public async Task<IDataResult<InsurancePolicyDto>> UpdateAsync(int id, InsurancePolicyUpsertDto dto)
    {
        var p = await policies.GetAsync(x => x.Id == id);
        if (p == null || p.UserId != current.Id) return new ErrorDataResult<InsurancePolicyDto>(Messages.NotFound);
        var c = await Check(dto);
        if (!c.Success) return new ErrorDataResult<InsurancePolicyDto>(c.Message);
        Apply(p, dto);
        await policies.UpdateAsync(p);
        return new SuccessDataResult<InsurancePolicyDto>(await Reload(p.Id), "Poliçe güncellendi.");
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        var p = await policies.GetAsync(x => x.Id == id);
        if (p == null || p.UserId != current.Id) return new ErrorResult(Messages.NotFound);
        await policies.DeleteAsync(p);
        return new SuccessResult("Poliçe silindi.");
    }
}

public class PushManager(WebPushSender sender, PushOptions options, IPushDeviceDal devices, ICurrentUser current) : IPushService
{
    public async Task<IDataResult<PushKeyDto>> GetKeyAsync() =>
        new SuccessDataResult<PushKeyDto>(new((await sender.KeysAsync()).PublicKey, options.Enabled));

    public async Task<IDataResult<PushStatusDto>> SubscribeAsync(PushSubscribeDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Endpoint) || !dto.Endpoint.StartsWith("https://") || string.IsNullOrWhiteSpace(dto.P256dh) || string.IsNullOrWhiteSpace(dto.Auth))
            return new ErrorDataResult<PushStatusDto>("Bildirim aboneliği geçersiz.");
        var d = await devices.GetAsync(x => x.Endpoint == dto.Endpoint);
        if (d == null) await devices.AddAsync(new PushDevice { UserId = current.Id, Endpoint = dto.Endpoint, P256dh = dto.P256dh, Auth = dto.Auth, UserAgent = dto.UserAgent?[..Math.Min(300, dto.UserAgent.Length)] });
        else { d.UserId = current.Id; d.P256dh = dto.P256dh; d.Auth = dto.Auth; await devices.UpdateAsync(d); }
        return new SuccessDataResult<PushStatusDto>(new(await devices.CountAsync(x => x.UserId == current.Id)), "Telefon bildirimleri açıldı.");
    }

    public async Task<IResult> UnsubscribeAsync(string endpoint)
    {
        var d = await devices.GetAsync(x => x.Endpoint == endpoint && x.UserId == current.Id);
        if (d != null) await devices.DeleteAsync(d);
        return new SuccessResult("Bu cihazda bildirimler kapatıldı.");
    }

    public async Task<IDataResult<PushStatusDto>> TestAsync()
    {
        var n = await sender.SendAsync(current.Id, new PushMessage("SonAI", "Bildirimler çalışıyor. Ekim, gübre, ilaç ve son başvuru günlerini buradan hatırlatacağız.", "/takvim", "sonai-test"));
        return n > 0 ? new SuccessDataResult<PushStatusDto>(new(n), "Deneme bildirimi gönderildi.")
            : new ErrorDataResult<PushStatusDto>("Bildirim gönderilemedi. Bu cihazda bildirimleri yeniden açmayı deneyin.");
    }
}
