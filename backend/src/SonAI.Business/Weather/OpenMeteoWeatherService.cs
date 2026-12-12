using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using SonAI.Core.Utilities.Results;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Weather;

/// <summary>Modül 3: Open-Meteo'dan son 14 gün + gelecek 7 gün. 30 dk önbellek.
/// API'ye ulaşılamazsa (internet yok vb.) açıkça "demo" işaretli örnek veri döner.</summary>
public class OpenMeteoWeatherService(HttpClient http, IMemoryCache cache, ILogger<OpenMeteoWeatherService> logger) : IWeatherService
{
    public const int PastDays = 14, ForecastDays = 7;
    private static readonly TimeZoneInfo Tz = TryTz();

    public async Task<IDataResult<WeatherReportDto>> GetReportAsync(double lat, double lon)
    {
        lat = Math.Round(lat, 2); lon = Math.Round(lon, 2);
        var key = $"wx:{lat}:{lon}";
        if (cache.TryGetValue(key, out WeatherReportDto? cached) && cached != null)
            return new SuccessDataResult<WeatherReportDto>(cached);

        WeatherReportDto report;
        try
        {
            var url = string.Create(CultureInfo.InvariantCulture,
                $"v1/forecast?latitude={lat}&longitude={lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max" +
                $"&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&past_days={PastDays}&forecast_days={ForecastDays}&timezone=Europe%2FIstanbul");
            var raw = await http.GetFromJsonAsyncSafe<OpenMeteoResponse>(url);
            report = Map(raw, lat, lon);
            cache.Set(key, report, TimeSpan.FromMinutes(30));
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Open-Meteo'ya ulaşılamadı, demo hava verisi kullanılıyor.");
            report = DemoReport(lat, lon);
            cache.Set(key, report, TimeSpan.FromMinutes(5));
        }
        return new SuccessDataResult<WeatherReportDto>(report);
    }

    private static WeatherReportDto Map(OpenMeteoResponse r, double lat, double lon)
    {
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Tz));
        var hourly = r.Hourly.Time.Select((t, i) => new WeatherHourDto(
            DateTime.Parse(t, CultureInfo.InvariantCulture),
            r.Hourly.Temperature[i] ?? 0, r.Hourly.Humidity[i] ?? 0, r.Hourly.Precipitation[i] ?? 0, r.Hourly.Wind[i] ?? 0)).ToList();
        var humByDay = hourly.GroupBy(h => DateOnly.FromDateTime(h.Time)).ToDictionary(g => g.Key, g => Math.Round(g.Average(h => h.Humidity), 0));

        var days = r.Daily.Time.Select((t, i) =>
        {
            var d = DateOnly.Parse(t, CultureInfo.InvariantCulture);
            return new WeatherDayDto(d, r.Daily.TempMax[i] ?? 0, r.Daily.TempMin[i] ?? 0, r.Daily.Precipitation[i] ?? 0,
                humByDay.GetValueOrDefault(d), r.Daily.WindMax[i] ?? 0, d >= today);
        }).ToList();

        var nowLocal = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Tz);
        var next = hourly.Where(h => h.Time >= nowLocal.AddHours(-1)).Take(48).ToList();
        return Build(lat, lon, "Open-Meteo", false, days, next);
    }

    private static WeatherReportDto Build(double lat, double lon, string source, bool demo, List<WeatherDayDto> days, List<WeatherHourDto> next)
    {
        var forecast = days.Where(d => d.IsForecast).ToList();
        return new WeatherReportDto(lat, lon, source, demo, DateTime.UtcNow,
            days.Where(d => !d.IsForecast).ToList(), forecast, next, WeatherRules.Evaluate(forecast, next));
    }

    /// <summary>İnternet erişimi olmayan ortamlar için tutarlı (koordinata göre) örnek veri.</summary>
    private static WeatherReportDto DemoReport(double lat, double lon)
    {
        var rnd = new Random(HashCode.Combine(lat, lon, DateTime.UtcNow.DayOfYear));
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var days = new List<WeatherDayDto>();
        for (var i = -PastDays; i < ForecastDays; i++)
        {
            var max = Math.Round(6 + 4 * Math.Sin(i / 3.0) + rnd.NextDouble() * 3, 1);
            var min = Math.Round(max - 7 - rnd.NextDouble() * 4, 1);
            var rain = rnd.NextDouble() < 0.3 ? Math.Round(rnd.NextDouble() * 14, 1) : 0;
            days.Add(new WeatherDayDto(today.AddDays(i), max, min, rain, Math.Round(55 + rnd.NextDouble() * 30), Math.Round(8 + rnd.NextDouble() * 22, 1), i >= 0));
        }
        var start = DateTime.UtcNow.Date.AddHours(DateTime.UtcNow.Hour);
        var hours = Enumerable.Range(0, 48).Select(h => new WeatherHourDto(start.AddHours(h),
            Math.Round(2 + 6 * Math.Sin((start.AddHours(h).Hour - 9) / 24.0 * 2 * Math.PI) + rnd.NextDouble(), 1),
            Math.Round(60 + rnd.NextDouble() * 30), 0, Math.Round(6 + rnd.NextDouble() * 18, 1))).ToList();
        return Build(lat, lon, "Demo (Open-Meteo'ya ulaşılamadı)", true, days, hours);
    }

    private static TimeZoneInfo TryTz()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Europe/Istanbul"); }
        catch { return TimeZoneInfo.CreateCustomTimeZone("TR", TimeSpan.FromHours(3), "TR", "TR"); }
    }

    private class OpenMeteoResponse
    {
        [JsonPropertyName("daily")] public DailyBlock Daily { get; set; } = new();
        [JsonPropertyName("hourly")] public HourlyBlock Hourly { get; set; } = new();
    }
    private class DailyBlock
    {
        [JsonPropertyName("time")] public List<string> Time { get; set; } = new();
        [JsonPropertyName("temperature_2m_max")] public List<double?> TempMax { get; set; } = new();
        [JsonPropertyName("temperature_2m_min")] public List<double?> TempMin { get; set; } = new();
        [JsonPropertyName("precipitation_sum")] public List<double?> Precipitation { get; set; } = new();
        [JsonPropertyName("wind_speed_10m_max")] public List<double?> WindMax { get; set; } = new();
    }
    private class HourlyBlock
    {
        [JsonPropertyName("time")] public List<string> Time { get; set; } = new();
        [JsonPropertyName("temperature_2m")] public List<double?> Temperature { get; set; } = new();
        [JsonPropertyName("relative_humidity_2m")] public List<double?> Humidity { get; set; } = new();
        [JsonPropertyName("precipitation")] public List<double?> Precipitation { get; set; } = new();
        [JsonPropertyName("wind_speed_10m")] public List<double?> Wind { get; set; } = new();
    }
}

internal static class HttpExtensions
{
    public static async Task<T> GetFromJsonAsyncSafe<T>(this HttpClient http, string url)
    {
        using var res = await http.GetAsync(url);
        res.EnsureSuccessStatusCode();
        await using var s = await res.Content.ReadAsStreamAsync();
        return (await JsonSerializer.DeserializeAsync<T>(s))!;
    }
}
