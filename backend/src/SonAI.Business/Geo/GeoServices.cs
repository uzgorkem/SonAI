using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Geo;

public class GeoOptions
{
    /// <summary>false ise dış servise gidilmez; yalnızca il merkezleri ve önbellek kullanılır.</summary>
    public bool Enabled { get; set; } = true;
    public string NominatimUrl { get; set; } = "https://nominatim.openstreetmap.org/";
    /// <summary>Nominatim kullanım koşulları uygulamayı tanımlayan bir User-Agent ister.</summary>
    public string UserAgent { get; set; } = "SonAI/1.0 (tarim danismanlik prototipi)";
}

public interface IGeocoder
{
    Task<(double Lat, double Lng)?> SearchAsync(string query, CancellationToken ct = default);
}

/// <summary>OpenStreetMap Nominatim. Kullanım koşulu gereği saniyede en çok bir istek gönderilir; sonuçlar veritabanında önbelleklenir.</summary>
public class NominatimGeocoder(HttpClient http, ILogger<NominatimGeocoder> logger) : IGeocoder
{
    private static readonly SemaphoreSlim Gate = new(1, 1);
    private static DateTime _last = DateTime.MinValue;

    private sealed record Hit([property: JsonPropertyName("lat")] string Lat, [property: JsonPropertyName("lon")] string Lon);

    public async Task<(double, double)?> SearchAsync(string query, CancellationToken ct = default)
    {
        await Gate.WaitAsync(ct);
        try
        {
            var wait = _last.AddMilliseconds(1100) - DateTime.UtcNow;
            if (wait > TimeSpan.Zero) await Task.Delay(wait, ct);
            _last = DateTime.UtcNow;
            var url = $"search?format=jsonv2&limit=1&countrycodes=tr&accept-language=tr&q={Uri.EscapeDataString(query)}";
            var hits = await http.GetFromJsonAsync<List<Hit>>(url, ct);
            var h = hits?.FirstOrDefault();
            if (h == null) return null;
            return (double.Parse(h.Lat, CultureInfo.InvariantCulture), double.Parse(h.Lon, CultureInfo.InvariantCulture));
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or System.Text.Json.JsonException)
        {
            logger.LogWarning("Nominatim'e ulaşılamadı: {Message}", ex.Message);
            throw new GeocoderUnavailableException();
        }
        finally { Gate.Release(); }
    }
}

public class GeocoderUnavailableException : Exception;

public interface IGeoService
{
    IDataResult<List<CityDto>> GetCities();
    IDataResult<List<string>> GetDistricts(string cityCode);
    IDataResult<List<string>> GetNeighbourhoods(string cityCode, string district);
    Task<IDataResult<GeoPointDto>> LocateAsync(string cityCode, string? district, string? neighbourhood);
}

/// <summary>İl → ilçe → mahalle/köy seçimi ve haritanın gideceği nokta.
/// Koordinat sırası: önbellek → Nominatim → bir üst düzey (ilçe, sonra il merkezi).</summary>
public class GeoManager(IGeoPlaceDal places, IGeocoder geocoder, GeoOptions options) : IGeoService
{
    private static TurkeyAdmin Admin => TurkeyAdmin.Instance;

    public IDataResult<List<CityDto>> GetCities() => new SuccessDataResult<List<CityDto>>(Admin.Cities.ToList());

    public IDataResult<List<string>> GetDistricts(string cityCode) => Admin.Districts(cityCode) is { } d
        ? new SuccessDataResult<List<string>>(d.ToList()) : new ErrorDataResult<List<string>>("İl bulunamadı.");

    public IDataResult<List<string>> GetNeighbourhoods(string cityCode, string district) => Admin.Neighbourhoods(cityCode, district) is { } n
        ? new SuccessDataResult<List<string>>(n.ToList()) : new ErrorDataResult<List<string>>("İlçe bulunamadı.");

    public async Task<IDataResult<GeoPointDto>> LocateAsync(string cityCode, string? district, string? neighbourhood)
    {
        var city = Admin.City(cityCode);
        if (city == null) return new ErrorDataResult<GeoPointDto>("İl bulunamadı.");
        if (district != null && Admin.Neighbourhoods(cityCode, district) is not { } nList) return new ErrorDataResult<GeoPointDto>("İlçe bulunamadı.");
        if (neighbourhood != null && (district == null || !Admin.Neighbourhoods(cityCode, district)!.Contains(neighbourhood)))
            return new ErrorDataResult<GeoPointDto>("Mahalle / köy bulunamadı.");

        var cc = TurkeyAdmin.CityCenter(cityCode)!.Value;
        var best = new GeoPointDto(cc.Lat, cc.Lng, 9, "il", district == null);
        if (district == null) return new SuccessDataResult<GeoPointDto>(best);

        var dp = await Find($"{cityCode}|{district}", $"{district}, {city.Name}, Türkiye");
        // Bulunan nokta ilin çok dışındaysa (aynı adlı başka yer) kabul edilmez.
        if (dp is { } d && Km(d, cc) < 250) best = new GeoPointDto(d.Lat, d.Lng, 12, "ilce", neighbourhood == null);
        else return new SuccessDataResult<GeoPointDto>(best with { Exact = false });
        if (neighbourhood == null) return new SuccessDataResult<GeoPointDto>(best);

        // Nominatim "X Mahallesi" yazımını çoğu zaman bulamaz, "X" ile bulur: önce eksiz, sonra tam adla dene.
        foreach (var name in SearchNames(neighbourhood))
        {
            var np = await Find($"{cityCode}|{district}|{name}", $"{name}, {district}, {city.Name}, Türkiye");
            if (np is { } n && Km(n, (best.Latitude, best.Longitude)) < 60)
                return new SuccessDataResult<GeoPointDto>(new GeoPointDto(n.Lat, n.Lng, 15, "mahalle", true));
        }
        return new SuccessDataResult<GeoPointDto>(best with { Exact = false });
    }

    /// <summary>
    /// Aranacak ad adayları: "Merkez Mahallesi (Cihangazi Köyü)" → ["Cihangazi"];
    /// "Avşar Mahallesi" → ["Avşar", "Avşar Mahallesi"]; "Yassıhüyük Köyü" → ["Yassıhüyük"].
    /// </summary>
    internal static IEnumerable<string> SearchNames(string n)
    {
        var m = Regex.Match(n, @"\(([^)]+?)\s+(Köyü|Beldesi)\)");
        if (m.Success) { yield return m.Groups[1].Value.Trim(); yield break; }
        var bare = Regex.Replace(n, @"\s+(Mahallesi|Mah\.|Köyü|Beldesi)$", "", RegexOptions.IgnoreCase).Trim();
        if (bare.Length > 0) yield return bare;
        if (!string.Equals(bare, n.Trim(), StringComparison.Ordinal)) yield return n.Trim();
    }

    private async Task<(double Lat, double Lng)?> Find(string key, string query)
    {
        var cached = await places.GetAsync(p => p.Key == key);
        if (cached != null) return cached.Latitude is double la && cached.Longitude is double lo ? (la, lo) : null;
        if (!options.Enabled) return null;
        (double, double)? r;
        try { r = await geocoder.SearchAsync(query); }
        catch (GeocoderUnavailableException) { return null; } // geçici hata önbelleğe yazılmaz
        try { await places.AddAsync(new GeoPlace { Key = key, Latitude = r?.Item1, Longitude = r?.Item2, Source = r == null ? "bulunamadi" : "nominatim" }); }
        catch (Microsoft.EntityFrameworkCore.DbUpdateException) { /* aynı anda eklenmiş */ }
        return r;
    }

    private static double Km((double Lat, double Lng) a, (double Lat, double Lng) b)
    {
        const double R = 6371;
        double dLat = (b.Lat - a.Lat) * Math.PI / 180, dLng = (b.Lng - a.Lng) * Math.PI / 180;
        var h = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) + Math.Cos(a.Lat * Math.PI / 180) * Math.Cos(b.Lat * Math.PI / 180) * Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
        return 2 * R * Math.Asin(Math.Sqrt(h));
    }
}
