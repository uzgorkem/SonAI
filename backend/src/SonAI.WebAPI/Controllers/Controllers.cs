using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Abstract;
using SonAI.Business.Weather;
using SonAI.Core.Utilities.Results;
using SonAI.Entities.DTOs;

namespace SonAI.WebAPI.Controllers;

public class AuthController(IAuthService auth, IConfiguration config) : ApiControllerBase
{
    [HttpPost("login")] public async Task<IActionResult> Login(LoginDto dto) => FromResult(await auth.LoginAsync(dto));
    /// <summary>Rol bazlı kayıt (multipart/form-data). Mühendis için "diploma" dosyası zorunlu (PDF/JPG/PNG, en çok 5 MB).</summary>
    [HttpPost("register"), Consumes("multipart/form-data"), RequestSizeLimit(6_000_000)]
    public async Task<IActionResult> Register([FromForm] RegisterDto dto, IFormFile? diploma) =>
        FromResult(await auth.RegisterAsync(dto, diploma == null ? null
            : new SonAI.Core.Utilities.Storage.UploadedFile(diploma.FileName, diploma.ContentType, diploma.Length, diploma.OpenReadStream)));

    /// <summary>Tek tıkla rol geçişi (sadece Demo:Enabled=true iken).</summary>
    [HttpPost("demo-login")]
    public async Task<IActionResult> DemoLogin(DemoLoginDto dto) =>
        config.GetValue<bool>("Demo:Enabled") ? FromResult(await auth.DemoLoginAsync(dto)) : NotFound();

    [HttpGet("demo-users")]
    public async Task<IActionResult> DemoUsers() =>
        config.GetValue<bool>("Demo:Enabled") ? FromResult(await auth.GetDemoUsersAsync()) : NotFound();
}

[Authorize]
public class UsersController(IUserService users, IAuthService auth) : ApiControllerBase
{
    [HttpGet("me")] public async Task<IActionResult> Me() => FromResult(await users.GetMeAsync());
    [HttpPut("me/language")] public async Task<IActionResult> Language(SonAI.Entities.DTOs.LanguageDto dto) => FromResult(await users.SetLanguageAsync(dto.Language));

    /// <summary>Mühendisin kendi diploma dosyası. Dosyalar wwwroot dışında tutulur, doğrudan URL ile erişilemez.</summary>
    [HttpGet("me/diploma")]
    public async Task<IActionResult> MyDiploma([FromServices] SonAI.Core.Utilities.ICurrentUser current)
    {
        var r = await auth.GetDiplomaAsync(current.Id);
        return r.Success ? File(r.Data.Content, r.Data.ContentType, r.Data.FileName) : FromResult(r);
    }
    [HttpGet("farmers"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Farmers() => FromResult(await users.GetFarmersAsync());
}

/// <summary>Modül 1 ve 2: Araziler ve uygulama kayıtları.</summary>
[Authorize]
public class FieldsController(IFieldService fields, IFieldActivityService activities) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList() => FromResult(await fields.GetListAsync());
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => FromResult(await fields.GetByIdAsync(id));
    [HttpPost, Authorize(Roles = "Farmer")] public async Task<IActionResult> Add(FieldUpsertDto dto) => FromResult(await fields.AddAsync(dto));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, FieldUpsertDto dto) => FromResult(await fields.UpdateAsync(id, dto));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) => FromResult(await fields.DeleteAsync(id));
    [HttpPost("{id:int}/notes")] public async Task<IActionResult> AppendNote(int id, FieldNoteAppendDto dto) => FromResult(await fields.AppendNoteAsync(id, dto.Text));

    [HttpGet("{id:int}/activities")] public async Task<IActionResult> Activities(int id) => FromResult(await activities.GetByFieldAsync(id));
    [HttpPost("{id:int}/activities")] public async Task<IActionResult> AddActivity(int id, ActivityCreateDto dto) => FromResult(await activities.AddAsync(id, dto));
    [HttpDelete("activities/{activityId:int}")] public async Task<IActionResult> DeleteActivity(int activityId) => FromResult(await activities.DeleteAsync(activityId));
    [HttpPut("activities/{activityId:int}")] public async Task<IActionResult> UpdateActivity(int activityId, ActivityCreateDto dto) => FromResult(await activities.UpdateAsync(activityId, dto));
    [HttpPost("activities/{activityId:int}/review"), Authorize(Roles = "Engineer")] public async Task<IActionResult> ReviewActivity(int activityId, ActivityReviewDto dto) => FromResult(await activities.ReviewAsync(activityId, dto));
}

/// <summary>Modül 3: Hava durumu (koordinat ya da arazi üzerinden).</summary>
[Authorize]
public class WeatherController(IWeatherService weather, IFieldService fields) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> ByCoords([FromQuery] double lat, [FromQuery] double lon) => FromResult(await weather.GetReportAsync(lat, lon));

    [HttpGet("field/{fieldId:int}")]
    public async Task<IActionResult> ByField(int fieldId)
    {
        var f = await fields.GetByIdAsync(fieldId);
        return f.Success ? FromResult(await weather.GetReportAsync(f.Data!.Latitude, f.Data.Longitude)) : FromResult(f);
    }
}

/// <summary>Tarla sağlığı: uydu (Sentinel-2) ile bitki gelişimi, klorofil ve nem takibi. Yalnızca durum tespiti.</summary>
[Authorize]
public class SatelliteController(SonAI.Business.Satellite.ISatelliteService satellite, SonAI.Business.Satellite.SatelliteOptions options) : ApiControllerBase
{
    /// <summary>Açma/kapama düğmesi: arayüz Tarla Sağlığı bağlantılarını buna göre gösterir.</summary>
    [HttpGet("status")] public IActionResult Status() => Ok(new SuccessDataResult<object>(new { enabled = options.Enabled }));
    [HttpGet("field/{fieldId:int}")] public async Task<IActionResult> ByField(int fieldId) => FromResult(await satellite.GetFieldReportAsync(fieldId));
    [HttpGet("problems")] public async Task<IActionResult> Problems() => FromResult(await satellite.GetProblemsAsync());
    [HttpGet("overview")] public async Task<IActionResult> Overview() => FromResult(await satellite.GetOverviewAsync());
}

/// <summary>Modül 4: Uyarılar ve hastalık rehberi.</summary>
[Authorize]
public class AlertsController(IAlertService alerts) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> Active() => FromResult(await alerts.GetActiveAsync());
    [HttpPost, Authorize(Roles = "Engineer")] public async Task<IActionResult> Create(AlertCreateDto dto) => FromResult(await alerts.CreateAsync(dto));
    [HttpDelete("{id:int}"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Delete(int id) => FromResult(await alerts.DeleteAsync(id));
}

[Authorize]
public class DiseaseGuideController(IDiseaseGuideService guide) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList([FromQuery] string? crop) => FromResult(await guide.GetListAsync(crop));
}

/// <summary>Modül 5 ve 6: Hesaplayıcılar.</summary>
[Authorize]
public class CalculatorsController(ICalculatorService calc) : ApiControllerBase
{
    [HttpPost("seedlings")] public async Task<IActionResult> Seedlings(SeedlingCalcRequest r) => FromResult(await calc.SeedlingsAsync(r));
    [HttpPost("fertilizer/area")] public IActionResult ByArea(FertilizerAreaRequest r) => FromResult(calc.FertilizerByArea(r));
    [HttpPost("fertilizer/nutrient")] public IActionResult ByNutrient(FertilizerNutrientRequest r) => FromResult(calc.FertilizerByNutrient(r));
}

/// <summary>Modül 7: Yapay zeka hastalık analizi.</summary>
[Authorize]
public class AiAnalysesController(IAiAnalysisService ai) : ApiControllerBase
{
    [HttpPost, Authorize(Roles = "Farmer")] public async Task<IActionResult> Analyze(AiAnalyzeDto dto) => FromResult(await ai.AnalyzeAsync(dto));
    [HttpGet] public async Task<IActionResult> GetList() => FromResult(await ai.GetListAsync());
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => FromResult(await ai.GetByIdAsync(id));
}

/// <summary>Modül 8: Mühendise soru ve topluluk akışı.</summary>
[Authorize]
public class QuestionsController(IQuestionService questions) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList() => FromResult(await questions.GetListAsync());
    [HttpPost, Authorize(Roles = "Farmer")] public async Task<IActionResult> Create(QuestionCreateDto dto) => FromResult(await questions.CreateAsync(dto));
    [HttpPost("{id:int}/answer"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Answer(int id, QuestionAnswerDto dto) => FromResult(await questions.AnswerAsync(id, dto));
}

[Authorize]
public class CommunityController(ICommunityService community) : ApiControllerBase
{
    [HttpGet("posts")] public async Task<IActionResult> Feed([FromQuery] string? crop, [FromQuery] string? district) => FromResult(await community.GetFeedAsync(crop, district));
    [HttpPost("posts")] public async Task<IActionResult> Create(PostCreateDto dto) => FromResult(await community.CreatePostAsync(dto));
    [HttpPost("posts/{id:int}/replies")] public async Task<IActionResult> Reply(int id, ReplyCreateDto dto) => FromResult(await community.ReplyAsync(id, dto));
}

/// <summary>Özet ekranı: rol bazlı istatistikler.</summary>
[Authorize]
public class DashboardController(IDashboardService dashboard) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> Get() => FromResult(await dashboard.GetDashboardAsync());
}

/// <summary>Fotoğraf yükleme. Prototipte diske (wwwroot/uploads) kaydeder; ileride S3/Supabase Storage ile değiştirilebilir.</summary>
[Authorize]
public class UploadsController(IWebHostEnvironment env) : ApiControllerBase
{
    private static readonly string[] Allowed = { ".jpg", ".jpeg", ".png", ".webp", ".heic" };

    [HttpPost, RequestSizeLimit(10_000_000)]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length == 0 || !Allowed.Contains(ext)) return BadRequest(new ErrorResult("Sadece fotoğraf (jpg, png, webp) yüklenebilir."));
        var name = $"{Guid.NewGuid():N}{ext}";
        var dir = Path.Combine(env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot"), "uploads");
        Directory.CreateDirectory(dir);
        await using (var fs = System.IO.File.Create(Path.Combine(dir, name))) await file.CopyToAsync(fs);
        return Ok(new SuccessDataResult<string>($"/uploads/{name}"));
    }
}
