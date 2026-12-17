using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Abstract;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.WebAPI.Controllers;

/// <summary>Takvim: hatırlatıcılar + reçete son günleri + destek/sigorta tarihleri tek listede.</summary>
[Authorize]
public class CalendarController(ICalendarService calendar) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> Get(DateOnly? from, DateOnly? to) => FromResult(await calendar.GetAsync(from, to));
    [HttpGet("reminders")] public async Task<IActionResult> Reminders() => FromResult(await calendar.GetRemindersAsync());
    [HttpPost("reminders")] public async Task<IActionResult> Add(ReminderUpsertDto dto) => FromResult(await calendar.AddReminderAsync(dto));
    [HttpPut("reminders/{id:int}")] public async Task<IActionResult> Update(int id, ReminderUpsertDto dto) => FromResult(await calendar.UpdateReminderAsync(id, dto));
    [HttpPost("reminders/{id:int}/done")] public async Task<IActionResult> Done(int id, bool log = false) => FromResult(await calendar.SetDoneAsync(id, true, log));
    [HttpDelete("reminders/{id:int}/done")] public async Task<IActionResult> Undone(int id) => FromResult(await calendar.SetDoneAsync(id, false));
    [HttpDelete("reminders/{id:int}")] public async Task<IActionResult> Delete(int id) => FromResult(await calendar.DeleteReminderAsync(id));
}

/// <summary>Destek, hibe ve tarım sigortası programları. Listeleme herkese, düzenleme sistem yöneticisine açık.</summary>
[Authorize]
public class SupportProgramsController(ISupportProgramService programs) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> List(SupportKind? kind, bool all = false) => FromResult(await programs.GetListAsync(kind, all));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => FromResult(await programs.GetByIdAsync(id));
    [HttpPost, Authorize(Roles = "Admin")] public async Task<IActionResult> Add(SupportProgramUpsertDto dto) => FromResult(await programs.AddAsync(dto));
    [HttpPut("{id:int}"), Authorize(Roles = "Admin")] public async Task<IActionResult> Update(int id, SupportProgramUpsertDto dto) => FromResult(await programs.UpdateAsync(id, dto));
    [HttpDelete("{id:int}"), Authorize(Roles = "Admin")] public async Task<IActionResult> Delete(int id) => FromResult(await programs.DeleteAsync(id));
    /// <summary>Uygunluk kontrolü için çiftçinin beyanı (doğum yılı, ÇKS kaydı).</summary>
    [HttpGet("profile")] public async Task<IActionResult> GetProfile() => FromResult(await programs.GetFarmProfileAsync());
    [HttpPut("profile")] public async Task<IActionResult> Profile(FarmProfileDto dto) => FromResult(await programs.SetFarmProfileAsync(dto));
}

/// <summary>Tarım sigortası (TARSİM) poliçeleri.</summary>
[Authorize(Roles = "Farmer")]
public class InsuranceController(IInsuranceService insurance) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> Overview() => FromResult(await insurance.GetOverviewAsync());
    [HttpPost("policies")] public async Task<IActionResult> Add(InsurancePolicyUpsertDto dto) => FromResult(await insurance.AddAsync(dto));
    [HttpPut("policies/{id:int}")] public async Task<IActionResult> Update(int id, InsurancePolicyUpsertDto dto) => FromResult(await insurance.UpdateAsync(id, dto));
    [HttpDelete("policies/{id:int}")] public async Task<IActionResult> Delete(int id) => FromResult(await insurance.DeleteAsync(id));
}

/// <summary>Telefon bildirimleri (Web Push).</summary>
[Authorize]
public class PushController(IPushService push) : ApiControllerBase
{
    [HttpGet("key")] public async Task<IActionResult> Key() => FromResult(await push.GetKeyAsync());
    [HttpPost("subscribe")] public async Task<IActionResult> Subscribe(PushSubscribeDto dto) => FromResult(await push.SubscribeAsync(dto));
    [HttpPost("unsubscribe")] public async Task<IActionResult> Unsubscribe(PushSubscribeDto dto) => FromResult(await push.UnsubscribeAsync(dto.Endpoint));
    [HttpPost("test")] public async Task<IActionResult> Test() => FromResult(await push.TestAsync());
}
