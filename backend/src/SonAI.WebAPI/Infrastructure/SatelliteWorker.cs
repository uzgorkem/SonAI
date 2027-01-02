using System.Threading.Channels;
using SonAI.Business.Satellite;

namespace SonAI.WebAPI.Infrastructure;

/// <summary>Tarla sağlığı arka plan işi. Her 6 saatte bir, güncellemesi gelmiş arazileri sırayla günceller.
/// Render'ın ücretsiz planında sunucu uyuyabildiği için sabit bir saat yerine "yeterince gün geçti mi?" (RefreshDays) kontrolü yapılır;
/// sunucu uyandığında eksik kalan güncellemeler tamamlanır. Hiçbir hata uygulamanın geri kalanını etkilemez.</summary>
public class SatelliteWorker(IServiceScopeFactory scopes, SatelliteOptions options, ILogger<SatelliteWorker> logger)
    : BackgroundService, ISatelliteRefreshQueue
{
    private readonly Channel<int> _queue = Channel.CreateBounded<int>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropWrite });
    private readonly HashSet<int> _pending = new();
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);

    public void Enqueue(int fieldId)
    {
        if (!Active) return;
        lock (_pending) if (!_pending.Add(fieldId)) return;
        _queue.Writer.TryWrite(fieldId);
    }

    private bool Active => options.Enabled && options.HasCredentials;

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!Active) { logger.LogInformation("Uydu güncellemesi kapalı (Satellite ayarları eksik ya da kapalı)."); return; }
        _ = Task.Run(() => ConsumeQueueAsync(ct), ct);
        try { await Task.Delay(TimeSpan.FromMinutes(2), ct); } catch (OperationCanceledException) { return; }
        while (!ct.IsCancellationRequested)
        {
            try
            {
                using var scope = scopes.CreateScope();
                var updater = scope.ServiceProvider.GetRequiredService<SatelliteUpdater>();
                var ids = await updater.DueFieldIdsAsync(options.MaxFieldsPerRun);
                if (ids.Count > 0) logger.LogInformation("Uydu: {Count} arazi güncelleniyor.", ids.Count);
                foreach (var id in ids)
                {
                    ct.ThrowIfCancellationRequested();
                    await RefreshOneAsync(id, ct);
                    await Task.Delay(TimeSpan.FromSeconds(3), ct);
                }
            }
            catch (OperationCanceledException) { return; }
            catch (Exception ex) { logger.LogWarning(ex, "Uydu turu yarıda kaldı."); }
            try { await Task.Delay(Interval, ct); } catch (OperationCanceledException) { return; }
        }
    }

    private async Task ConsumeQueueAsync(CancellationToken ct)
    {
        try
        {
            await foreach (var id in _queue.Reader.ReadAllAsync(ct))
            {
                try { await RefreshOneAsync(id, ct); }
                finally { lock (_pending) _pending.Remove(id); }
            }
        }
        catch (OperationCanceledException) { }
    }

    private async Task RefreshOneAsync(int fieldId, CancellationToken ct)
    {
        try
        {
            using var scope = scopes.CreateScope();
            await scope.ServiceProvider.GetRequiredService<SatelliteUpdater>().RefreshAsync(fieldId, ct);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex) { logger.LogWarning(ex, "Uydu: arazi {FieldId} güncellenemedi.", fieldId); }
    }
}
