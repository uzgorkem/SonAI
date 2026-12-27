using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SonAI.Core.Utilities.Geo;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;

namespace SonAI.Business.Satellite;

/// <summary>Bir arazinin uydu verisini Sentinel Hub'dan çekip kaydeder. Hata olursa yalnızca durum tablosuna yazar;
/// uygulamanın geri kalanı etkilenmez.</summary>
public class SatelliteUpdater(IFieldDal fields, IFieldSatelliteObservationDal observations, IFieldSatelliteSceneDal scenes, IFieldSatelliteStateDal states,
    SentinelHubClient client, SatelliteOptions options, ILogger<SatelliteUpdater> logger)
{
    /// <summary>Güncellemesi gelmiş araziler (sınırı çizilmiş olanlar).</summary>
    public async Task<List<int>> DueFieldIdsAsync(int take)
    {
        var due = DateTime.UtcNow.AddDays(-options.RefreshDays);
        return await fields.Query()
            .Where(f => f.BoundaryJson != null)
            .GroupJoin(states.Query(), f => f.Id, s => s.FieldId, (f, s) => new { f.Id, State = s.FirstOrDefault() })
            .Where(x => x.State == null || x.State.LastCheckedAt == null || x.State.LastCheckedAt < due)
            .OrderBy(x => x.State == null ? DateTime.MinValue : x.State.LastCheckedAt)
            .Select(x => x.Id).Take(take).ToListAsync();
    }

    public async Task RefreshAsync(int fieldId, CancellationToken ct)
    {
        var field = await fields.GetAsync(f => f.Id == fieldId);
        if (field == null) return;
        var state = await states.GetAsync(s => s.FieldId == fieldId) ?? await states.AddAsync(new FieldSatelliteState { FieldId = fieldId });
        state.LastCheckedAt = DateTime.UtcNow;
        try
        {
            var ring = GeoUtil.Parse(field.BoundaryJson);
            if (!GeoUtil.IsValidRing(ring)) { state.LastError = "Arazi sınırı çizilmemiş."; await states.UpdateAsync(state); return; }
            await FetchAsync(field, ring!, ct);
            state.LastSuccessAt = DateTime.UtcNow;
            state.LastError = null;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Uydu verisi alınamadı (arazi {FieldId}).", fieldId);
            state.LastError = ex.Message.Length > 480 ? ex.Message[..480] : ex.Message;
            // Hata olursa ~1 gün sonra yeniden dene.
            state.LastCheckedAt = DateTime.UtcNow.AddDays(1 - options.RefreshDays);
        }
        await states.UpdateAsync(state);
    }

    private async Task FetchAsync(Field field, List<double[]> ring, CancellationToken ct)
    {
        var existing = await observations.Query().Where(o => o.FieldId == field.Id)
            .Select(o => new { o.Id, o.Date, HasImage = o.NdviPng != null }).ToListAsync(ct);
        var today = DateTime.UtcNow;
        DateTime from;
        if (existing.Count > 0) from = existing.Max(o => o.Date).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc).AddDays(-5);
        else
        {
            from = today.AddDays(-options.BackfillDays);
            var planted = field.PlantingDate?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc).AddDays(-30);
            if (planted > from && planted < today) from = planted.Value;
        }

        // Birleşik görüntü son çekimlere dayanır; özellik eklendiğinde zaten kayıtlı araziler için de geriye bakılır.
        var window = today.AddDays(-SatelliteComposite.WindowDays);
        if (from > window) from = window;

        var stats = await client.GetDailyStatsAsync(ring, from, today, ct);
        var expected = SentinelHubClient.ExpectedPixels(ring, GeoUtil.AreaM2(ring));
        var known = existing.Select(o => o.Date).ToHashSet();
        foreach (var st in stats)
        {
            var clear = Math.Min(1, st.ValidPixels / expected);
            if (clear < 0.6 || known.Contains(st.Date)) continue; // bulutlu gün ya da zaten kayıtlı
            await observations.AddAsync(new FieldSatelliteObservation
            {
                FieldId = field.Id, Date = st.Date, ClearRatio = Math.Round(clear, 3),
                Ndvi = Math.Round(st.Ndvi, 4), Ndre = Math.Round(st.Ndre, 4), Ndmi = Math.Round(st.Ndmi, 4)
            });
        }

        await FetchScenesAsync(field, ring, stats, expected, ct);

        // Kart görseli yalnızca en son bulutsuz gün için çekilir; eski görüntüler yer kaplamasın diye silinir.
        var latest = await observations.Query().Where(o => o.FieldId == field.Id).OrderByDescending(o => o.Date).FirstOrDefaultAsync(ct);
        if (latest == null || latest.NdviPng != null) return;
        var (s, w, n, e) = SentinelHubClient.Bbox(ring);
        latest.NdviPng = await client.GetIndexPngAsync(ring, latest.Date, "ndvi", latest.Ndvi, ct);
        (latest.South, latest.West, latest.North, latest.East) = (s, w, n, e);
        await observations.UpdateAsync(latest);

        var oldIds = existing.Where(o => o.HasImage && o.Id != latest.Id).Select(o => o.Id).ToList();
        if (oldIds.Count > 0)
            await observations.Query().Where(o => oldIds.Contains(o.Id))
                .ExecuteUpdateAsync(u => u.SetProperty(o => o.NdviPng, (byte[]?)null).SetProperty(o => o.NdrePng, (byte[]?)null).SetProperty(o => o.NdmiPng, (byte[]?)null), ct);
    }

    /// <summary>Son çekimlerin piksel değerlerini kaydeder. Kısmen bulutlu olanlar da alınır; bulut birleştirirken ayıklanır.</summary>
    private async Task FetchScenesAsync(Field field, List<double[]> ring, List<SatelliteStat> stats, double expected, CancellationToken ct)
    {
        var (s, w, n, e) = SentinelHubClient.Bbox(ring);
        var limit = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-options.KeepScenesDays);
        await scenes.Query().Where(x => x.FieldId == field.Id && (x.Date < limit || x.South != s || x.West != w || x.North != n || x.East != e)).ExecuteDeleteAsync(ct);

        var known = (await scenes.Query().Where(x => x.FieldId == field.Id).Select(x => x.Date).ToListAsync(ct)).ToHashSet();
        var recent = stats.Where(x => x.ValidPixels / expected >= SatelliteComposite.MinClear)
            .OrderByDescending(x => x.Date).Take(SatelliteComposite.MaxScenes).Where(x => !known.Contains(x.Date)).ToList();
        foreach (var st in recent)
        {
            var raster = await client.GetSceneRasterAsync(ring, st.Date, ct);
            PngCodec.DecodeRgb16(raster); // okunamayan yanıt kaydedilmesin
            await scenes.AddAsync(new FieldSatelliteScene { FieldId = field.Id, Date = st.Date, Raster = raster, South = s, West = w, North = n, East = e });
        }
    }
}
