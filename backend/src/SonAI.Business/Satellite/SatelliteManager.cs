using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SonAI.Business.Abstract;
using SonAI.Business.Constants;
using SonAI.Core.Utilities;
using SonAI.Core.Utilities.Geo;
using SonAI.Core.Utilities.Results;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Satellite;

public interface ISatelliteService
{
    Task<IDataResult<SatelliteReportDto>> GetFieldReportAsync(int fieldId);
    /// <summary>Mühendis özeti: düşüş görülen araziler.</summary>
    Task<IDataResult<SatelliteProblemsDto>> GetProblemsAsync();
    /// <summary>Görülebilen tüm araziler: son değerler ve en önemli tespit (mühendis genel bakışı).</summary>
    Task<IDataResult<SatelliteOverviewDto>> GetOverviewAsync();
}

/// <summary>Sıradaki güncellemeyi beklemeden ilk kez açılan bir arazinin verisini çekmek için kuyruk (arka plan işi okur).</summary>
public interface ISatelliteRefreshQueue
{
    void Enqueue(int fieldId);
}

public class SatelliteManager(IFieldDal fieldDal, IFieldSatelliteObservationDal observations, IFieldSatelliteSceneDal scenes, IFieldSatelliteStateDal states,
    ICurrentUser current, IFarmerAccessService access, SatelliteOptions options, ISatelliteRefreshQueue queue, IConfiguration config) : ISatelliteService
{
    /// <summary>Copernicus bilgileri girilmemişse ve demo modu açıksa örnek veri gösterilir (açıkça işaretli).</summary>
    private bool UseDemo => !options.HasCredentials && config.GetValue<bool>("Demo:Enabled");

    public async Task<IDataResult<SatelliteReportDto>> GetFieldReportAsync(int fieldId)
    {
        var f = await fieldDal.Query().Where(x => x.Id == fieldId)
            .Where(x => x.UserId == current.Id || access.LinkedFarmerIds().Contains(x.UserId)).FirstOrDefaultAsync();
        if (f == null) return new ErrorDataResult<SatelliteReportDto>(Messages.NotFound);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        if (!options.Enabled) return Ok(Empty(false, "off", null));
        var ring = GeoUtil.Parse(f.BoundaryJson);
        if (!GeoUtil.IsValidRing(ring))
            return Ok(Empty(true, "no_boundary", "Uydu analizi için arazinin sınırını haritada çizin."));
        if (UseDemo) return Ok(DemoReport(f, ring!, today));

        var state = await states.GetAsync(s => s.FieldId == fieldId);
        var series = await observations.Query().Where(o => o.FieldId == fieldId).OrderBy(o => o.Date)
            .Select(o => new SatellitePointDto(o.Date, o.Ndvi, o.Ndre, o.Ndmi)).ToListAsync();
        var next = state?.LastCheckedAt?.AddDays(options.RefreshDays);

        if (!options.HasCredentials)
            return Ok(Empty(true, "waiting", "Uydu bağlantısı henüz kurulmadı. Veri bekleniyor."));
        if (state?.LastCheckedAt == null) queue.Enqueue(fieldId);

        if (series.Count == 0)
        {
            var msg = state?.LastError != null ? "Uydu servisine şu an ulaşılamadı, yeniden denenecek."
                : state?.LastCheckedAt == null ? "İlk uydu görüntüleri hazırlanıyor. Birkaç dakika sonra tekrar bakın."
                : "Bu arazi için henüz bulutsuz uydu görüntüsü bulunamadı.";
            return Ok(new SatelliteReportDto(true, false, state?.LastError != null ? "error" : "waiting", msg, state?.LastCheckedAt, next, null, series, null, new()));
        }

        var img = await observations.Query().Where(o => o.FieldId == fieldId && o.NdviPng != null).OrderByDescending(o => o.Date).FirstOrDefaultAsync();
        var map = img == null ? null : new SatelliteMapDto(img.Date, img.South ?? 0, img.West ?? 0, img.North ?? 0, img.East ?? 0,
            DataUrl(img.NdviPng), DataUrl(img.NdrePng), DataUrl(img.NdmiPng), new SatellitePointDto(img.Date, img.Ndvi, img.Ndre, img.Ndmi));
        var findings = SatelliteAnalysis.Evaluate(series, options.DropPercent, today);
        return Ok(new SatelliteReportDto(true, false, "ok", state?.LastError != null ? "Son güncelleme denemesi başarısız oldu; gösterilen veriler bir önceki güncellemeden." : null,
            state?.LastCheckedAt, next, series[^1], series, map, findings, SatelliteAnalysis.Summarize(series, findings), await CompositeAsync(fieldId, ring!)));
    }

    private async Task<SatelliteCompositeDto?> CompositeAsync(int fieldId, List<double[]> ring)
    {
        var box = SentinelHubClient.Bbox(ring);
        var rows = await scenes.Query().Where(x => x.FieldId == fieldId && x.South == box.South && x.West == box.West && x.North == box.North && x.East == box.East)
            .OrderByDescending(x => x.Date).Take(SatelliteComposite.MaxScenes).ToListAsync();
        return SatelliteComposite.Build(rows.Select(x => { var (w, h, px) = PngCodec.DecodeRgb16(x.Raster); return new SceneRaster(x.Date, w, h, px); }), box);
    }

    public async Task<IDataResult<SatelliteProblemsDto>> GetProblemsAsync()
    {
        var o = (await GetOverviewAsync()).Data!;
        var items = o.Items.Where(i => i.Finding is { Severity: not "Bilgi" } && i.Latest != null)
            .Select(i => new SatelliteProblemDto(i.FieldId, i.FieldName, i.FarmerName, i.Crop, i.Village, i.Latest!.Date, i.Latest.Ndvi, i.Finding!))
            .ToList();
        return new SuccessDataResult<SatelliteProblemsDto>(new SatelliteProblemsDto(o.Enabled, o.IsDemo, items));
    }

    public async Task<IDataResult<SatelliteOverviewDto>> GetOverviewAsync()
    {
        if (!options.Enabled) return new SuccessDataResult<SatelliteOverviewDto>(new SatelliteOverviewDto(false, false, new()));
        var visible = await fieldDal.Query().Include(f => f.User)
            .Where(f => f.UserId == current.Id || access.LinkedFarmerIds().Contains(f.UserId)).ToListAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var since = today.AddDays(-60);
        Dictionary<int, List<SatellitePointDto>> byField;
        var thumbs = new Dictionary<int, SatelliteThumbDto>();
        if (UseDemo)
            byField = visible.Where(f => GeoUtil.IsValidRing(GeoUtil.Parse(f.BoundaryJson))).ToDictionary(f => f.Id, f => DemoSeries(f, today));
        else
        {
            var ids = visible.Select(f => f.Id).ToList();
            var imgs = await observations.Query().Where(o => ids.Contains(o.FieldId) && o.NdviPng != null)
                .Select(o => new { o.FieldId, o.Date, o.South, o.West, o.North, o.East, o.NdviPng }).ToListAsync();
            foreach (var x in imgs.GroupBy(x => x.FieldId).Select(g => g.MaxBy(y => y.Date)!))
                thumbs[x.FieldId] = new SatelliteThumbDto(x.Date, x.South ?? 0, x.West ?? 0, x.North ?? 0, x.East ?? 0, DataUrl(x.NdviPng));
            byField = (await observations.Query().Where(o => ids.Contains(o.FieldId) && o.Date >= since)
                    .Select(o => new { o.FieldId, P = new SatellitePointDto(o.Date, o.Ndvi, o.Ndre, o.Ndmi) }).ToListAsync())
                .GroupBy(x => x.FieldId).ToDictionary(g => g.Key, g => g.OrderBy(x => x.P.Date).Select(x => x.P).ToList());
        }

        var items = new List<SatelliteFieldSummaryDto>();
        foreach (var f in visible)
        {
            var hasRing = GeoUtil.IsValidRing(GeoUtil.Parse(f.BoundaryJson));
            if (!byField.TryGetValue(f.Id, out var s) || s.Count == 0)
            {
                items.Add(new SatelliteFieldSummaryDto(f.Id, f.Name, f.UserId, f.User?.FullName ?? "", f.Crop, f.Village,
                    hasRing ? "waiting" : "no_boundary", null, null, null));
                continue;
            }
            var last = s[^1];
            var prev = SatelliteAnalysis.Previous(s);
            var all = SatelliteAnalysis.Evaluate(s, options.DropPercent, today);
            var spark = s.Where(p => p.Date >= last.Date.AddDays(-56)).ToList();
            items.Add(new SatelliteFieldSummaryDto(f.Id, f.Name, f.UserId, f.User?.FullName ?? "", f.Crop, f.Village, "ok", last,
                prev == null ? null : Math.Round(last.Ndvi - prev.Ndvi, 3), all.FirstOrDefault(),
                SatelliteAnalysis.Summarize(s, all), spark, all.Count, thumbs.GetValueOrDefault(f.Id)));
        }
        static int Rank(SatelliteFieldSummaryDto i) => i.Health?.Level switch { "Sorun" => 0, "Dikkat" => 1, "Iyi" => 2, "Bos" => 3, _ => 4 };
        items = items.OrderBy(Rank).ThenBy(i => i.Health?.Score ?? 100).ThenBy(i => i.FieldName).ToList();
        return new SuccessDataResult<SatelliteOverviewDto>(new SatelliteOverviewDto(true, UseDemo, items));
    }

    private static SuccessDataResult<SatelliteReportDto> Ok(SatelliteReportDto r) => new(r);
    private static SatelliteReportDto Empty(bool enabled, string status, string? msg) => new(enabled, false, status, msg, null, null, null, new(), null, new());
    private static string? DataUrl(byte[]? png) => png == null ? null : "data:image/png;base64," + Convert.ToBase64String(png);

    // ---- Demo: Copernicus bilgisi girilmeden önce sayfanın nasıl görüneceğini göstermek için. Kaydedilmez. ----

    private SatelliteReportDto DemoReport(Field f, List<double[]> ring, DateOnly today)
    {
        var series = DemoSeries(f, today);
        var last = series[^1];
        var (s, w, n, e) = SentinelHubClient.Bbox(ring);
        var map = new SatelliteMapDto(last.Date, s, w, n, e, null, null, null, last);
        var findings = SatelliteAnalysis.Evaluate(series, options.DropPercent, today);
        return new SatelliteReportDto(true, true, "ok", "Örnek veri: Copernicus bağlantısı kurulunca gerçek uydu verisi gelecek.",
            DateTime.UtcNow.AddDays(-1), DateTime.UtcNow.AddDays(1), last, series, map, findings, SatelliteAnalysis.Summarize(series, findings),
            SatelliteComposite.Build(DemoScenes(f, ring, last), (s, w, n, e)));
    }

    /// <summary>Üç örnek çekim: %40, %5 ve %15 bulutlu; tarlanın bir köşesi zayıf.</summary>
    private static IEnumerable<SceneRaster> DemoScenes(Field f, List<double[]> ring, SatellitePointDto last)
    {
        var (s, w, n, e) = SentinelHubClient.Bbox(ring);
        var (cols, rows) = SentinelHubClient.RasterSize(ring);
        var rnd = new Random(f.Id * 7919);
        foreach (var (back, cloud) in new[] { (0, 0.40), (3, 0.05), (5, 0.15) })
        {
            double cx = rnd.NextDouble(), cy = rnd.NextDouble();
            double Far(double x, double y) => Math.Sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) + 0.06 * Math.Sin(x * 17 + back) + 0.06 * Math.Cos(y * 13);
            var cells = new List<(int P, double X, double Y, double D)>();
            for (var r = 0; r < rows; r++)
                for (var c = 0; c < cols; c++)
                {
                    double x = (c + 0.5) / cols, y = (r + 0.5) / rows;
                    if (GeoUtil.Contains(ring, n - y * (n - s), w + x * (e - w))) cells.Add((r * cols + c, x, y, Far(x, y)));
                }
            var clouded = cells.OrderBy(q => q.D).Take((int)(cells.Count * cloud)).Select(q => q.P).ToHashSet();
            var px = new ushort[cols * rows * 3];
            foreach (var q in cells)
            {
                var weak = 0.12 * Math.Exp(-((q.X - 0.75) * (q.X - 0.75) + (q.Y - 0.7) * (q.Y - 0.7)) / 0.03);
                var wave = 0.03 * Math.Sin(q.X * 9 + f.Id) * Math.Cos(q.Y * 7) - weak + (rnd.NextDouble() - 0.5) * 0.02;
                for (var b = 0; b < 3; b++)
                    px[q.P * 3 + b] = clouded.Contains(q.P) ? SceneRaster.Cloud : SceneRaster.Encode((b == 0 ? last.Ndvi : b == 1 ? last.Ndre : last.Ndmi) + wave);
            }
            yield return new SceneRaster(last.Date.AddDays(-back), cols, rows, px);
        }
    }

    /// <summary>Haftada bir görüntü, ekimden itibaren büyüme eğrisi. Her üç araziden birinde son iki haftada düşüş.</summary>
    private static List<SatellitePointDto> DemoSeries(Field f, DateOnly today)
    {
        var rnd = new Random(f.Id * 7919);
        var start = today.AddDays(-7 * 15 - 3);
        var list = new List<SatellitePointDto>();
        for (var i = 0; i < 16; i++)
        {
            var d = start.AddDays(7 * i + rnd.Next(0, 2));
            var t = i / 15.0;
            var ndvi = 0.18 + 0.5 / (1 + Math.Exp(-9 * (t - 0.45))) + (rnd.NextDouble() - 0.5) * 0.03;
            if (f.Id % 3 == 0 && i >= 14) ndvi *= i == 14 ? 0.9 : 0.78;
            var ndre = ndvi * 0.62 + (rnd.NextDouble() - 0.5) * 0.02;
            var ndmi = ndvi * 0.55 - 0.08 + (rnd.NextDouble() - 0.5) * 0.03;
            list.Add(new SatellitePointDto(d, Math.Round(ndvi, 3), Math.Round(ndre, 3), Math.Round(ndmi, 3)));
        }
        return list;
    }
}
