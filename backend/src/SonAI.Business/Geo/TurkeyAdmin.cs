using System.IO.Compression;
using System.Text.Json;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Geo;

/// <summary>Türkiye il / ilçe / mahalle-köy adları (kaynak: turkey-neighbourhoods, MIT; 81 il, 973 ilçe, ~73 bin mahalle/köy).
/// Gömülü kaynaktan bir kez yüklenir, bellekte tutulur. İl merkezlerinin koordinatları sabittir.</summary>
public sealed class TurkeyAdmin
{
    private sealed record Raw(List<CityDto> Cities, Dictionary<string, Dictionary<string, List<string>>> N);

    private static readonly Lazy<TurkeyAdmin> Lazy = new(Load);
    public static TurkeyAdmin Instance => Lazy.Value;

    public IReadOnlyList<CityDto> Cities { get; }
    private readonly Dictionary<string, Dictionary<string, List<string>>> _n;

    private TurkeyAdmin(Raw raw)
    {
        var tr = System.Globalization.CultureInfo.GetCultureInfo("tr-TR");
        Cities = raw.Cities.OrderBy(c => c.Name, StringComparer.Create(tr, false)).ToList();
        _n = raw.N;
    }

    private static TurkeyAdmin Load()
    {
        using var s = typeof(TurkeyAdmin).Assembly.GetManifestResourceStream("SonAI.turkey-admin.json.gz")
            ?? throw new InvalidOperationException("turkey-admin.json.gz gömülü kaynağı bulunamadı.");
        using var gz = new GZipStream(s, CompressionMode.Decompress);
        var raw = JsonSerializer.Deserialize<Raw>(gz, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
        return new TurkeyAdmin(raw);
    }

    public CityDto? City(string code) => Cities.FirstOrDefault(c => c.Code == code);

    public IReadOnlyList<string>? Districts(string code)
    {
        if (!_n.TryGetValue(code, out var d)) return null;
        var tr = StringComparer.Create(System.Globalization.CultureInfo.GetCultureInfo("tr-TR"), false);
        return d.Keys.OrderBy(x => x, tr).ToList();
    }

    public IReadOnlyList<string>? Neighbourhoods(string code, string district) =>
        _n.TryGetValue(code, out var d) && d.TryGetValue(district, out var list) ? list : null;

    public static (double Lat, double Lng)? CityCenter(string code) => Centers.TryGetValue(code, out var c) ? c : null;

    // İl merkezleri (valilik çevresi, yaklaşık).
    private static readonly Dictionary<string, (double, double)> Centers = new()
    {
        ["01"] = (37.000, 35.321), ["02"] = (37.765, 38.279), ["03"] = (38.751, 30.557), ["04"] = (39.719, 43.050), ["05"] = (40.650, 35.835),
        ["06"] = (39.933, 32.860), ["07"] = (36.897, 30.713), ["08"] = (41.183, 41.818), ["09"] = (37.856, 27.842), ["10"] = (39.648, 27.883),
        ["11"] = (40.145, 29.980), ["12"] = (38.885, 40.494), ["13"] = (38.401, 42.110), ["14"] = (40.735, 31.606), ["15"] = (37.720, 30.291),
        ["16"] = (40.189, 29.061), ["17"] = (40.155, 26.414), ["18"] = (40.601, 33.613), ["19"] = (40.551, 34.956), ["20"] = (37.777, 29.086),
        ["21"] = (37.914, 40.231), ["22"] = (41.682, 26.562), ["23"] = (38.681, 39.226), ["24"] = (39.750, 39.500), ["25"] = (39.905, 41.270),
        ["26"] = (39.777, 30.521), ["27"] = (37.066, 37.383), ["28"] = (40.913, 38.390), ["29"] = (40.439, 39.509), ["30"] = (37.583, 43.733),
        ["31"] = (36.202, 36.160), ["32"] = (37.765, 30.557), ["33"] = (36.800, 34.633), ["34"] = (41.008, 28.978), ["35"] = (38.424, 27.143),
        ["36"] = (40.601, 43.098), ["37"] = (41.389, 33.783), ["38"] = (38.731, 35.479), ["39"] = (41.733, 27.217), ["40"] = (39.143, 34.171),
        ["41"] = (40.853, 29.882), ["42"] = (37.867, 32.483), ["43"] = (39.417, 29.983), ["44"] = (38.355, 38.310), ["45"] = (38.619, 27.429),
        ["46"] = (37.586, 36.937), ["47"] = (37.321, 40.725), ["48"] = (37.215, 28.364), ["49"] = (38.946, 41.754), ["50"] = (38.694, 34.686),
        ["51"] = (37.967, 34.683), ["52"] = (40.984, 37.876), ["53"] = (41.020, 40.523), ["54"] = (40.757, 30.378), ["55"] = (41.293, 36.331),
        ["56"] = (37.933, 41.950), ["57"] = (42.023, 35.153), ["58"] = (39.748, 37.018), ["59"] = (40.983, 27.517), ["60"] = (40.317, 36.550),
        ["61"] = (41.002, 39.718), ["62"] = (39.108, 39.540), ["63"] = (37.159, 38.797), ["64"] = (38.682, 29.408), ["65"] = (38.489, 43.409),
        ["66"] = (39.818, 34.815), ["67"] = (41.456, 31.799), ["68"] = (38.369, 34.037), ["69"] = (40.255, 40.225), ["70"] = (37.176, 33.229),
        ["71"] = (39.847, 33.515), ["72"] = (37.881, 41.135), ["73"] = (37.516, 42.461), ["74"] = (41.634, 32.338), ["75"] = (41.111, 42.702),
        ["76"] = (39.924, 44.045), ["77"] = (40.650, 29.267), ["78"] = (41.206, 32.620), ["79"] = (36.718, 37.121), ["80"] = (37.074, 36.248),
        ["81"] = (40.844, 31.157),
    };
}
