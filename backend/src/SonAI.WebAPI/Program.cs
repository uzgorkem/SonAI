using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using SonAI.Business;
using SonAI.Business.Security;
using SonAI.Core.Utilities;
using SonAI.DataAccess;
using SonAI.DataAccess.Concrete.EntityFramework;
using SonAI.DataAccess.Seed;
using SonAI.WebAPI.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
// Yerel gizli ayarlar (ör. Copernicus bilgileri). Bu dosya git'e girmez (.gitignore); örnek: appsettings.Local.example.json
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: false);
builder.Configuration.AddEnvironmentVariables();

// Render vb. barındırma: PORT ve DATABASE_URL (postgres://kullanici:sifre@host:port/db) ortam değişkenleri desteklenir.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrEmpty(port)) builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
var dbUrl = Environment.GetEnvironmentVariable("DATABASE_URL");
if (string.IsNullOrWhiteSpace(dbUrl) && Environment.GetEnvironmentVariable("RENDER") == "true")
    throw new InvalidOperationException(
        "DATABASE_URL ayarlı değil. Render panelinde sonai-api > Environment altında DATABASE_URL'e veritabanının Internal Database URL'ini (postgresql://...) girin. Ayrıntı: docs/RENDER.md");
if (!string.IsNullOrEmpty(dbUrl) && dbUrl.StartsWith("postgres"))
{
    var u = new Uri(dbUrl);
    var userInfo = u.UserInfo.Split(':', 2);
    builder.Configuration["ConnectionStrings:Postgres"] =
        $"Host={u.Host};Port={(u.Port > 0 ? u.Port : 5432)};Database={u.AbsolutePath.TrimStart('/')};Username={Uri.UnescapeDataString(userInfo[0])};Password={Uri.UnescapeDataString(userInfo.ElementAtOrDefault(1) ?? "")};SSL Mode=Prefer;Trust Server Certificate=true";
}
// CORS_ORIGINS: virgülle ayrılmış adresler; "https://" yazılmamışsa eklenir (Render servis adı verilebilir).
var corsEnv = Environment.GetEnvironmentVariable("CORS_ORIGINS");
var corsOrigins = string.IsNullOrWhiteSpace(corsEnv) ? null
    : corsEnv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(o => o.StartsWith("http") ? o : $"https://{(o.Contains('.') ? o : o + ".onrender.com")}").ToArray();

var tokenOptions = builder.Configuration.GetSection("TokenOptions").Get<TokenOptions>() ?? new TokenOptions();

// Katmanların DI kayıtları
builder.Services.AddDataAccessServices(builder.Configuration.GetConnectionString("Postgres")!);
builder.Services.AddBusinessServices(tokenOptions, builder.Configuration.GetSection("Geo").Get<SonAI.Business.Geo.GeoOptions>(),
    builder.Configuration.GetSection("Market").Get<SonAI.Business.Market.MarketOptions>(),
    builder.Configuration.GetSection("Satellite").Get<SonAI.Business.Satellite.SatelliteOptions>(),
    builder.Configuration.GetSection("Push").Get<SonAI.Business.Planning.PushOptions>());
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, HttpCurrentUser>();
builder.Services.AddSingleton<SonAI.Core.Utilities.Storage.IFileStorage, LocalFileStorage>();
builder.Services.AddSignalR().AddJsonProtocol(o => o.PayloadSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddScoped<SonAI.Business.Abstract.IChatNotifier, SignalRChatNotifier>();
// Tarla sağlığı: haftalık uydu güncellemesi (arka plan işi) ve ilk açılışta hemen çekme kuyruğu.
builder.Services.AddSingleton<SatelliteWorker>();
builder.Services.AddSingleton<SonAI.Business.Satellite.ISatelliteRefreshQueue>(sp => sp.GetRequiredService<SatelliteWorker>());
builder.Services.AddHostedService(sp => sp.GetRequiredService<SatelliteWorker>());

// Takvim hatırlatmaları: zamanı gelenleri telefona bildirim olarak gönderir.
builder.Services.AddHostedService<ReminderWorker>();

builder.Services.AddControllers().AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = tokenOptions.Issuer,
        ValidateAudience = true, ValidAudience = tokenOptions.Audience,
        ValidateLifetime = true, ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(tokenOptions.SecurityKey))
    };
    // WebSocket bağlantısı başlık taşıyamaz; SignalR token'ı yalnızca /hubs altında sorgu dizesinden okunur.
    o.Events = new JwtBearerEvents
    {
        OnMessageReceived = ctx =>
        {
            var token = ctx.Request.Query["access_token"];
            if (!string.IsNullOrEmpty(token) && ctx.HttpContext.Request.Path.StartsWithSegments("/hubs")) ctx.Token = token;
            return Task.CompletedTask;
        }
    };
});
builder.Services.AddAuthorization();

builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(corsOrigins ?? builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? new[] { "http://localhost:5173" })
    .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "SonAI API", Version = "v1", Description = "Akıllı Tarım ve Saha Danışmanlığı API" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    { Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT", In = ParameterLocation.Header, Description = "JWT token" });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    { { new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } }, Array.Empty<string>() } });
});

var app = builder.Build();

// Migration + demo verisi
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<SonAIContext>();
    var dbSchema = Environment.GetEnvironmentVariable("DB_SCHEMA");
    if (!string.IsNullOrWhiteSpace(dbSchema))
        await db.Database.ExecuteSqlRawAsync($"CREATE SCHEMA IF NOT EXISTS \"{dbSchema.Replace("\"", "")}\"");
    await db.Database.MigrateAsync();
    if (app.Configuration.GetValue<bool>("Demo:Seed"))
    {
        await DataSeeder.SeedAsync(db);
        await PrescriptionSeeder.SeedAsync(db);
        await UpgradeSeeder.SeedAsync(db);
        await PlanningSeeder.SeedDemoAsync(db);
    }
    // Destek, hibe ve TARSİM programları başvuru tarihleri: tablo boşsa başlangıç kayıtları (yönetici düzenler).
    await PlanningSeeder.SeedProgramsAsync(db);
}

app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<ChatHub>("/hubs/chat");
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.Run();
