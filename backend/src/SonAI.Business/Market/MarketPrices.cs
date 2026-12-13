using System.Globalization;
using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using SonAI.Core.Utilities.Results;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Market;

public class MarketOptions
{
    /// <summary>false ise dış kaynaklara gidilmez.</summary>
    public bool Enabled { get; set; } = true;
    /// <summary>Bülten önbellekte kaç dakika tutulur.</summary>
    public int CacheMinutes { get; set; } = 60;
}

/// <summary>
/// "Sök-tak" hal fiyatı kaynağı: bu arayüzü uygulayan her sınıf otomatik kaydedilir ve il listesine eklenir.
/// Yeni bir belediye ya da ücretli API eklemek için yalnızca yeni bir sağlayıcı sınıfı yazmak yeterli.
/// </summary>
public interface IMarketPriceProvider
{
    string CityCode { get; }
    string CityName { get; }
    string Source { get; }
    string SourceUrl { get; }
    /// <summary>En son yayımlanmış bülten; yoksa null.</summary>
    Task<(DateOnly Date, List<MarketPriceItemDto> Items)?> GetLatestAsync(CancellationToken ct = default);
}

/// <summary>İzmir Büyükşehir Belediyesi açık veri: günlük sebze-meyve hal bülteni (anahtarsız JSON). Hafta sonu/tatilde bülten çıkmaz.</summary>
public class IzmirHalProvider(IHttpClientFactory factory) : IMarketPriceProvider
{
    public string CityCode => "35";
    public string CityName => "İzmir";
    public string Source => "İzmir Büyükşehir Belediyesi Açık Veri";
    public string SourceUrl => "https://acikveri.bizizmir.com/tr/dataset/sebze-ve-meyve-hal-fiyatlari";
    private const string Url = "https://openapi.izmir.bel.tr/api/ibb/halfiyatlari/sebzemeyve/";

    public async Task<(DateOnly, List<MarketPriceItemDto>)?> GetLatestAsync(CancellationToken ct = default)
    {
        var http = factory.CreateClient("market");
        var day = DateOnly.FromDateTime(DateTime.Now);
        for (var i = 0; i < 10; i++, day = day.AddDays(-1)) // son iş gününü bul
        {
            using var res = await http.GetAsync(Url + day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), ct);
            if (res.StatusCode == System.Net.HttpStatusCode.NoContent || res.StatusCode == System.Net.HttpStatusCode.NotFound) continue;
            res.EnsureSuccessStatusCode();
            var body = await res.Content.ReadAsStringAsync(ct);
            if (string.IsNullOrWhiteSpace(body)) continue;
            var items = Parse(body);
            if (items.Count > 0) return (day, items);
        }
        return null;
    }

    /// <summary>Kök dizi ya da ilk dizi özelliği (ör. HalFiyatListesi) okunur; alan adları büyük/küçük harf duyarsız.</summary>
    internal static List<MarketPriceItemDto> Parse(string json)
    {
        using var doc = JsonDocument.Parse(json);
        var arr = doc.RootElement.ValueKind == JsonValueKind.Array ? doc.RootElement
            : doc.RootElement.EnumerateObject().Select(p => p.Value).FirstOrDefault(v => v.ValueKind == JsonValueKind.Array);
        if (arr.ValueKind != JsonValueKind.Array) return [];
        var list = new List<MarketPriceItemDto>();
        foreach (var e in arr.EnumerateArray())
        {
            if (e.ValueKind != JsonValueKind.Object) continue;
            var name = Str(e, "MalAdi");
            if (string.IsNullOrWhiteSpace(name)) continue;
            list.Add(new MarketPriceItemDto(Name(name), Type(Str(e, "MalTipAdi")), Unit(Str(e, "Birim")),
                Num(e, "AsgariUcret"), Num(e, "AzamiUcret"), Num(e, "OrtalamaUcret")));
        }
        return list;
    }

    private static JsonElement? Prop(JsonElement e, string name) =>
        e.EnumerateObject().Where(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase)).Select(p => (JsonElement?)p.Value).FirstOrDefault();
    private static string? Str(JsonElement e, string name) => Prop(e, name) is { ValueKind: JsonValueKind.String } v ? v.GetString() : null;
    private static decimal? Num(JsonElement e, string name) => Prop(e, name) switch
    {
        { ValueKind: JsonValueKind.Number } v => v.GetDecimal(),
        { ValueKind: JsonValueKind.String } v when decimal.TryParse(v.GetString()!.Replace(',', '.'), NumberStyles.Number, CultureInfo.InvariantCulture, out var d) => d,
        _ => null,
    };
    private static readonly CultureInfo Tr = new("tr-TR");
    private static string Title(string s) => Tr.TextInfo.ToTitleCase(s.Trim().ToLower(Tr));
    /// <summary>
    /// Ürün adı kaynaktaki gibi (büyük harf) bırakılır, yalnızca boşluklar sadeleşir: kaynak "I" harfini hem "ı" hem "i" için
    /// kullandığından ("DEVECI") küçük harfe çevirmek yanlış yazım üretir.
    /// </summary>
    private static string Name(string s) => System.Text.RegularExpressions.Regex.Replace(s.Trim(), @"\s+", " ");
    private static string Type(string? s) => s?.Trim().ToUpper(Tr) switch { "MEYVE" => "Meyve", "SEBZE" => "Sebze", "İTHAL" or "ITHAL" => "İthal", null or "" => "Diğer", var x => Title(x) };
    private static string Unit(string? s) => s?.Trim().ToUpper(Tr) switch { "KG" => "kg", "ADET" => "adet", "BAĞ" or "BAG" => "bağ", null or "" => "kg", var x => x.ToLower(Tr) };
}

public interface IMarketPriceService
{
    IDataResult<List<MarketSourceDto>> GetSources();
    Task<IDataResult<MarketPriceReportDto>> GetLatestAsync(string cityCode);
}

public class MarketPriceManager(IEnumerable<IMarketPriceProvider> providers, IMemoryCache cache, MarketOptions options, ILogger<MarketPriceManager> logger) : IMarketPriceService
{
    public IDataResult<List<MarketSourceDto>> GetSources() => new SuccessDataResult<List<MarketSourceDto>>(
        providers.OrderBy(p => p.CityName, StringComparer.Create(new CultureInfo("tr-TR"), false))
            .Select(p => new MarketSourceDto(p.CityCode, p.CityName, p.Source, p.SourceUrl)).ToList());

    public async Task<IDataResult<MarketPriceReportDto>> GetLatestAsync(string cityCode)
    {
        var p = providers.FirstOrDefault(x => x.CityCode == cityCode);
        if (p == null) return new ErrorDataResult<MarketPriceReportDto>("Bu il için hal fiyatı kaynağı yok.");
        if (!options.Enabled) return new ErrorDataResult<MarketPriceReportDto>("Hal fiyatları kapalı.");
        var key = $"market:{cityCode}";
        if (cache.TryGetValue(key, out MarketPriceReportDto? hit) && hit != null) return new SuccessDataResult<MarketPriceReportDto>(hit);
        try
        {
            var r = await p.GetLatestAsync();
            if (r == null) return new ErrorDataResult<MarketPriceReportDto>("Son günlerde yayımlanmış hal bülteni bulunamadı.");
            var dto = new MarketPriceReportDto(p.CityCode, p.CityName, r.Value.Date, p.Source, p.SourceUrl, DateTime.UtcNow,
                r.Value.Items.OrderBy(i => i.Name, StringComparer.Create(new CultureInfo("tr-TR"), false)).ToList());
            cache.Set(key, dto, TimeSpan.FromMinutes(Math.Max(5, options.CacheMinutes)));
            return new SuccessDataResult<MarketPriceReportDto>(dto);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            logger.LogWarning(ex, "Hal fiyatı alınamadı: {City}", p.CityName);
            return new ErrorDataResult<MarketPriceReportDto>($"{p.CityName} hal fiyatları şu an alınamadı. Daha sonra tekrar deneyin.");
        }
    }
}
