using System.Globalization;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace SonAI.Business.Satellite;

/// <summary>Bir günün arazi ortalamaları. ValidPixels: bulutsuz ve arazi içindeki piksel sayısı.</summary>
public record SatelliteStat(DateOnly Date, double Ndvi, double Ndre, double Ndmi, long ValidPixels);

/// <summary>Copernicus Data Space Ecosystem üzerindeki Sentinel Hub API'si (ücretsiz katman).
/// Statistical API: günlük indeks ortalamaları; Process API: arazi sınırına kırpılmış renkli harita.</summary>
public class SentinelHubClient(HttpClient http, SatelliteOptions options)
{
    /// <summary>İstatistik çözünürlüğü (derece). ~11 m; Sentinel-2'nin 10 m'lik bantlarına yakın.</summary>
    public const double ResDeg = 0.0001;
    private const string Crs84 = "http://www.opengis.net/def/crs/OGC/1.3/CRS84";

    private static readonly SemaphoreSlim TokenLock = new(1, 1);
    private static string? _token;
    private static DateTime _tokenExpires;

    // SCL sınıfları: 0 veri yok, 1 bozuk, 3 bulut gölgesi, 8-9 bulut, 10 ince bulut, 11 kar.
    private const string StatsScript = """
        //VERSION=3
        function setup() {
          return { input: [{ bands: ["B04", "B05", "B08", "B11", "SCL", "dataMask"] }],
                   output: [{ id: "idx", bands: 3, sampleType: "FLOAT32" }, { id: "dataMask", bands: 1 }] };
        }
        function evaluatePixel(s) {
          var bad = [0, 1, 3, 8, 9, 10, 11].indexOf(s.SCL) >= 0;
          var e = 1e-6;
          return { idx: [(s.B08 - s.B04) / (s.B08 + s.B04 + e), (s.B08 - s.B05) / (s.B08 + s.B05 + e), (s.B08 - s.B11) / (s.B08 + s.B11 + e)],
                   dataMask: [s.dataMask == 1 && !bad ? 1 : 0] };
        }
        """;

    public async Task<List<SatelliteStat>> GetDailyStatsAsync(IReadOnlyList<double[]> ring, DateTime fromUtc, DateTime toUtc, CancellationToken ct)
    {
        // Günlük aralıklar gece yarısından başlamalı; yoksa her aralık iki günü böler ve Sentinel Hub "veri yok" döner.
        fromUtc = DateTime.SpecifyKind(fromUtc.ToUniversalTime().Date, DateTimeKind.Utc);
        toUtc = DateTime.SpecifyKind(toUtc.ToUniversalTime().Date.AddDays(1), DateTimeKind.Utc);
        var body = new JsonObject
        {
            ["input"] = new JsonObject
            {
                ["bounds"] = Bounds(ring),
                ["data"] = new JsonArray(new JsonObject
                {
                    ["type"] = "sentinel-2-l2a",
                    ["dataFilter"] = new JsonObject { ["maxCloudCoverage"] = 80 }
                })
            },
            ["aggregation"] = new JsonObject
            {
                ["timeRange"] = new JsonObject { ["from"] = Iso(fromUtc), ["to"] = Iso(toUtc) },
                ["aggregationInterval"] = new JsonObject { ["of"] = "P1D" },
                ["resx"] = ResDeg,
                ["resy"] = ResDeg,
                ["evalscript"] = StatsScript
            },
            ["calculations"] = new JsonObject { ["default"] = new JsonObject() }
        };
        using var res = await SendAsync("api/v1/statistics", body, "application/json", ct);
        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));

        var list = new List<SatelliteStat>();
        if (!doc.RootElement.TryGetProperty("data", out var data)) return list;
        foreach (var item in data.EnumerateArray())
        {
            if (item.TryGetProperty("error", out _)) continue;
            var date = DateOnly.FromDateTime(DateTime.Parse(item.GetProperty("interval").GetProperty("from").GetString()!, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal));
            if (!item.TryGetProperty("outputs", out var outputs) || !outputs.TryGetProperty("idx", out var idx)) continue;
            // Bantlar sırayla gelir (B0 = NDVI, B1 = NDRE, B2 = NDMI); adlarına değil sırasına bakılır.
            var bands = idx.GetProperty("bands").EnumerateObject().Select(b => b.Value.GetProperty("stats")).ToList();
            if (bands.Count < 3) continue;
            var valid = Num(bands[0], "sampleCount") - Num(bands[0], "noDataCount");
            double ndvi = Num(bands[0], "mean"), ndre = Num(bands[1], "mean"), ndmi = Num(bands[2], "mean");
            if (valid <= 0 || double.IsNaN(ndvi) || double.IsNaN(ndre) || double.IsNaN(ndmi)) continue;
            list.Add(new SatelliteStat(date, ndvi, ndre, ndmi, (long)valid));
        }
        return list;
    }

    /// <summary>Tek bir indeksin renkli haritası (PNG). Renkler tarla ortalamasının ±0,12 çevresine yayılır,
    /// böylece tarla içindeki zayıf ve güçlü bölgeler görünür.</summary>
    public async Task<byte[]> GetIndexPngAsync(IReadOnlyList<double[]> ring, DateOnly date, string index, double mean, CancellationToken ct)
    {
        var (formula, colors) = index switch
        {
            "ndre" => ("(s.B08 - s.B05) / (s.B08 + s.B05 + 1e-6)", RedToGreen),
            "ndmi" => ("(s.B08 - s.B11) / (s.B08 + s.B11 + 1e-6)", DryToWet),
            _ => ("(s.B08 - s.B04) / (s.B08 + s.B04 + 1e-6)", RedToGreen),
        };
        double lo = mean - 0.12, hi = mean + 0.12;
        var stops = string.Join(",", colors.Select((c, i) => $"[{(lo + (hi - lo) * i / (colors.Length - 1)).ToString("0.####", CultureInfo.InvariantCulture)},{c}]"));
        var script = $$"""
            //VERSION=3
            function setup() { return { input: [{ bands: ["B04", "B05", "B08", "B11", "dataMask"] }], output: { bands: 4 } }; }
            var viz = new ColorRampVisualizer([{{stops}}]);
            function evaluatePixel(s) { var c = viz.process({{formula}}); return [c[0], c[1], c[2], s.dataMask]; }
            """;

        var (w, h) = ImageSize(ring);
        var day = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var body = new JsonObject
        {
            ["input"] = new JsonObject
            {
                ["bounds"] = Bounds(ring),
                ["data"] = new JsonArray(new JsonObject
                {
                    ["type"] = "sentinel-2-l2a",
                    ["dataFilter"] = new JsonObject
                    {
                        ["timeRange"] = new JsonObject { ["from"] = Iso(day), ["to"] = Iso(day.AddDays(1).AddSeconds(-1)) },
                        ["mosaickingOrder"] = "leastCC"
                    },
                    ["processing"] = new JsonObject { ["upsampling"] = "BICUBIC" }
                })
            },
            ["output"] = new JsonObject
            {
                ["width"] = w,
                ["height"] = h,
                ["responses"] = new JsonArray(new JsonObject { ["identifier"] = "default", ["format"] = new JsonObject { ["type"] = "image/png" } })
            },
            ["evalscript"] = script
        };
        using var res = await SendAsync("api/v1/process", body, "image/png", ct);
        return await res.Content.ReadAsByteArrayAsync(ct);
    }

    // Değer kodlaması SceneRaster ile aynı olmalı: 0 veri yok / arazi dışı, 1 bulut, diğerleri (indeks + 1) × 10000 + 10.
    private const string SceneScript = """
        //VERSION=3
        function setup() {
          return { input: [{ bands: ["B04", "B05", "B08", "B11", "SCL", "dataMask"] }], output: { bands: 3, sampleType: "UINT16" } };
        }
        function enc(a, b) { return Math.round((Math.max(-1, Math.min(1, (a - b) / (a + b + 1e-6))) + 1) * 10000 + 10); }
        function evaluatePixel(s) {
          if (s.dataMask != 1) return [0, 0, 0];
          if ([0, 1, 3, 8, 9, 10, 11].indexOf(s.SCL) >= 0) return [1, 1, 1];
          return [enc(s.B08, s.B04), enc(s.B08, s.B05), enc(s.B08, s.B11)];
        }
        """;

    /// <summary>Bir çekimin piksel değerleri (16 bit RGB PNG, ~10 m piksel).</summary>
    public async Task<byte[]> GetSceneRasterAsync(IReadOnlyList<double[]> ring, DateOnly date, CancellationToken ct)
    {
        var (w, h) = RasterSize(ring);
        var day = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var body = new JsonObject
        {
            ["input"] = new JsonObject
            {
                ["bounds"] = Bounds(ring),
                ["data"] = new JsonArray(new JsonObject
                {
                    ["type"] = "sentinel-2-l2a",
                    ["dataFilter"] = new JsonObject
                    {
                        ["timeRange"] = new JsonObject { ["from"] = Iso(day), ["to"] = Iso(day.AddDays(1).AddSeconds(-1)) },
                        ["mosaickingOrder"] = "leastCC"
                    }
                })
            },
            ["output"] = new JsonObject
            {
                ["width"] = w,
                ["height"] = h,
                ["responses"] = new JsonArray(new JsonObject { ["identifier"] = "default", ["format"] = new JsonObject { ["type"] = "image/png" } })
            },
            ["evalscript"] = SceneScript
        };
        using var res = await SendAsync("api/v1/process", body, "image/png", ct);
        return await res.Content.ReadAsByteArrayAsync(ct);
    }

    // Kırmızı (zayıf) → turuncu → sarı → açık yeşil → koyu yeşil (iyi)
    private static readonly string[] RedToGreen = { "0xd7301f", "0xfc8d59", "0xfee08b", "0x91cf60", "0x1a9850" };
    // Kahverengi (kuru) → bej → açık mavi → mavi (nemli)
    private static readonly string[] DryToWet = { "0xa6611a", "0xdfc27d", "0xf5f5f5", "0x80cdc1", "0x2166ac" };

    private async Task<HttpResponseMessage> SendAsync(string path, JsonObject body, string accept, CancellationToken ct)
    {
        var token = await GetTokenAsync(ct);
        var req = new HttpRequestMessage(HttpMethod.Post, path) { Content = new StringContent(body.ToJsonString(), System.Text.Encoding.UTF8, "application/json") };
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        req.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue(accept));
        var res = await http.SendAsync(req, ct);
        if (res.IsSuccessStatusCode) return res;
        var text = await res.Content.ReadAsStringAsync(ct);
        res.Dispose();
        throw new SatelliteApiException((int)res.StatusCode, text.Length > 300 ? text[..300] : text);
    }

    private async Task<string> GetTokenAsync(CancellationToken ct)
    {
        if (_token != null && DateTime.UtcNow < _tokenExpires) return _token;
        await TokenLock.WaitAsync(ct);
        try
        {
            if (_token != null && DateTime.UtcNow < _tokenExpires) return _token;
            using var res = await http.PostAsync(options.TokenUrl, new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "client_credentials",
                ["client_id"] = options.ClientId ?? "",
                ["client_secret"] = options.ClientSecret ?? ""
            }), ct);
            if (!res.IsSuccessStatusCode)
                throw new SatelliteApiException((int)res.StatusCode, "Copernicus girişi başarısız. Client ID / Client secret'ı kontrol edin.");
            using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
            _token = doc.RootElement.GetProperty("access_token").GetString();
            var expires = doc.RootElement.TryGetProperty("expires_in", out var e) ? e.GetInt32() : 300;
            _tokenExpires = DateTime.UtcNow.AddSeconds(Math.Max(30, expires - 60));
            return _token!;
        }
        finally { TokenLock.Release(); }
    }

    /// <summary>Arazi sınırı GeoJSON'a çevrilir ([enlem, boylam] → [boylam, enlem], halka kapatılır).</summary>
    private static JsonObject Bounds(IReadOnlyList<double[]> ring)
    {
        var coords = new JsonArray();
        foreach (var p in ring.Append(ring[0])) coords.Add(new JsonArray(p[1], p[0]));
        return new JsonObject
        {
            ["geometry"] = new JsonObject { ["type"] = "Polygon", ["coordinates"] = new JsonArray(coords) },
            ["properties"] = new JsonObject { ["crs"] = Crs84 }
        };
    }

    /// <summary>Görüntü boyutu: uzun kenar 512 px, en-boy oranı metre cinsinden korunur.</summary>
    public static (int W, int H) ImageSize(IReadOnlyList<double[]> ring)
    {
        var (s, w, n, e) = Bbox(ring);
        var lat = (s + n) / 2 * Math.PI / 180;
        double wm = (e - w) * 111320 * Math.Cos(lat), hm = (n - s) * 110574;
        var scale = 512 / Math.Max(1, Math.Max(wm, hm));
        return (Math.Clamp((int)Math.Round(wm * scale), 16, 512), Math.Clamp((int)Math.Round(hm * scale), 16, 512));
    }

    /// <summary>Piksel değerlerinin boyutu: ~10 m piksel (Sentinel-2), uzun kenar en fazla 256.</summary>
    public static (int W, int H) RasterSize(IReadOnlyList<double[]> ring)
    {
        var (s, w, n, e) = Bbox(ring);
        double wm = (e - w) * 111320 * Math.Cos((s + n) / 2 * Math.PI / 180), hm = (n - s) * 110574;
        var pixel = Math.Max(10, Math.Max(wm, hm) / 256);
        return (Math.Clamp((int)Math.Round(wm / pixel), 1, 256), Math.Clamp((int)Math.Round(hm / pixel), 1, 256));
    }

    public static (double South, double West, double North, double East) Bbox(IReadOnlyList<double[]> ring) =>
        (ring.Min(p => p[0]), ring.Min(p => p[1]), ring.Max(p => p[0]), ring.Max(p => p[1]));

    /// <summary>Poligon alanına göre beklenen piksel sayısı (bulut oranını hesaplamak için).</summary>
    public static double ExpectedPixels(IReadOnlyList<double[]> ring, double areaM2)
    {
        var lat = ring.Average(p => p[0]) * Math.PI / 180;
        var pixelM2 = ResDeg * 111320 * Math.Cos(lat) * ResDeg * 110574;
        return Math.Max(1, areaM2 / pixelM2);
    }

    private static string Iso(DateTime d) => d.ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss'Z'", CultureInfo.InvariantCulture);

    private static double Num(JsonElement e, string name)
    {
        if (!e.TryGetProperty(name, out var v)) return double.NaN;
        return v.ValueKind switch
        {
            JsonValueKind.Number => v.GetDouble(),
            JsonValueKind.String when double.TryParse(v.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out var d) => d,
            _ => double.NaN
        };
    }
}

public class SatelliteApiException(int status, string detail) : Exception($"Sentinel Hub {status}: {detail}")
{
    public int Status { get; } = status;
}
