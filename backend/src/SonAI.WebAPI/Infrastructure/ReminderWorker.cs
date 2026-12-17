using Microsoft.EntityFrameworkCore;
using SonAI.Business.Planning;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;

namespace SonAI.WebAPI.Infrastructure;

/// <summary>Hatırlatma bildirimleri. Her 30 dakikada bir, bildirime izin vermiş kullanıcıların takvimine bakar ve
/// bugün hatırlatılması gerekenleri telefona gönderir (Türkiye saatiyle 08:00-21:00 arası). Her hatırlatma bir kez gider;
/// sunucu uyuyup geç uyanırsa o günün hatırlatmaları yine gönderilir.</summary>
public class ReminderWorker(IServiceScopeFactory scopes, PushOptions options, ILogger<ReminderWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(30);

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!options.Enabled) { logger.LogInformation("Telefon bildirimleri kapalı (Push:Enabled=false)."); return; }
        try { await Task.Delay(TimeSpan.FromSeconds(45), ct); } catch (OperationCanceledException) { return; }
        while (!ct.IsCancellationRequested)
        {
            var hour = DateTime.UtcNow.AddHours(3).Hour;
            if (hour >= options.SendFromHour && hour < options.SendUntilHour)
            {
                try { await RunOnceAsync(ct); }
                catch (OperationCanceledException) { return; }
                catch (Exception ex) { logger.LogWarning(ex, "Hatırlatma turu yarıda kaldı."); }
            }
            try { await Task.Delay(Interval, ct); } catch (OperationCanceledException) { return; }
        }
    }

    public async Task<int> RunOnceAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var sp = scope.ServiceProvider;
        var devices = sp.GetRequiredService<IPushDeviceDal>();
        var logs = sp.GetRequiredService<INotificationLogDal>();
        var builder = sp.GetRequiredService<CalendarBuilder>();
        var sender = sp.GetRequiredService<WebPushSender>();
        var today = CalendarBuilder.Today();
        var userIds = await devices.Query().Select(d => d.UserId).Distinct().ToListAsync(ct);
        var sent = 0;
        foreach (var userId in userIds)
        {
            var events = await builder.BuildAsync(userId, today, today.AddDays(31));
            foreach (var e in events.Where(e => !e.Done))
            foreach (var offset in e.RemindOffsets.Where(o => e.Date.AddDays(-o) == today))
            {
                var key = $"{e.Key}|{e.Date:yyyyMMdd}|{offset}";
                if (await logs.Query().AnyAsync(l => l.UserId == userId && l.Key == key, ct)) continue;
                var when = offset switch { 0 => "Bugün", 1 => "Yarın", 7 => "1 hafta kaldı", 30 => "1 ay kaldı", _ => $"{offset} gün kaldı" };
                var body = string.IsNullOrWhiteSpace(e.Text) ? e.FieldName ?? "" : e.Text;
                await sender.SendAsync(userId, new PushMessage($"{when}: {e.Title}", body, e.Link ?? "/takvim", key), ct);
                await logs.AddAsync(new NotificationLog { UserId = userId, Key = key });
                sent++;
            }
        }
        // 90 günden eski kayıtlar silinir.
        var old = DateTime.UtcNow.AddDays(-90);
        await logs.Query().Where(l => l.CreatedAt < old).ExecuteDeleteAsync(ct);
        if (sent > 0) logger.LogInformation("Hatırlatma: {Count} bildirim gönderildi.", sent);
        return sent;
    }
}
