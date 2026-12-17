using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;

namespace SonAI.Business.Planning;

/// <summary>Web Push ayarları. Anahtarlar verilmezse ilk açılışta üretilip veritabanında saklanır.</summary>
public class PushOptions
{
    public bool Enabled { get; set; } = true;
    public string? PublicKey { get; set; }
    public string? PrivateKey { get; set; }
    /// <summary>Push servislerinin ulaşabileceği iletişim adresi (mailto: ya da https:).</summary>
    public string Subject { get; set; } = "mailto:bildirim@sonai.app";
    /// <summary>Hatırlatmaların gönderildiği saat aralığı (Türkiye saati). Gece bildirim gönderilmez.</summary>
    public int SendFromHour { get; set; } = 8;
    public int SendUntilHour { get; set; } = 21;
}

public record PushMessage(string Title, string Body, string? Url, string Tag);
public record VapidKeys(string PublicKey, string PrivateKey);

/// <summary>Telefon/tarayıcı bildirimi gönderir (Web Push: RFC 8291 aes128gcm şifreleme + RFC 8292 VAPID).
/// Uygulama kapalıyken de bildirim düşer. Android'de Chrome/Firefox, iPhone'da (iOS 16.4+) uygulama ana ekrana eklendiğinde çalışır.
/// Ek paket gerektirmez; .NET'in kendi kriptografi sınıflarını kullanır.</summary>
public class WebPushSender(PushOptions options, ISystemSettingDal settings, IPushDeviceDal devices, IHttpClientFactory http, ILogger<WebPushSender> logger)
{
    private static readonly JsonSerializerOptions Json = new() { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
    private static readonly SemaphoreSlim KeyLock = new(1, 1);
    private static VapidKeys? _cached;

    public async Task<VapidKeys> KeysAsync()
    {
        if (_cached != null) return _cached;
        await KeyLock.WaitAsync();
        try
        {
            if (_cached != null) return _cached;
            if (!string.IsNullOrWhiteSpace(options.PublicKey) && !string.IsNullOrWhiteSpace(options.PrivateKey))
                return _cached = new VapidKeys(options.PublicKey, options.PrivateKey);
            var pub = await settings.GetAsync(s => s.Key == "push.vapid.public");
            var priv = await settings.GetAsync(s => s.Key == "push.vapid.private");
            if (pub == null || priv == null)
            {
                using var k = ECDsa.Create(ECCurve.NamedCurves.nistP256);
                var p = k.ExportParameters(true);
                pub = await settings.AddAsync(new SystemSetting { Key = "push.vapid.public", Value = B64(Point(p.Q)) });
                priv = await settings.AddAsync(new SystemSetting { Key = "push.vapid.private", Value = B64(p.D!) });
                logger.LogInformation("Web Push anahtarları üretildi.");
            }
            return _cached = new VapidKeys(pub.Value, priv.Value);
        }
        finally { KeyLock.Release(); }
    }

    /// <summary>Kullanıcının tüm cihazlarına gönderir; süresi dolan abonelikleri siler. Başarılı gönderim sayısını döner.</summary>
    public async Task<int> SendAsync(int userId, PushMessage m, CancellationToken ct = default)
    {
        if (!options.Enabled) return 0;
        var list = await devices.Query().Where(d => d.UserId == userId).ToListAsync(ct);
        if (list.Count == 0) return 0;
        var keys = await KeysAsync();
        var payload = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new { title = m.Title, body = m.Body, url = m.Url ?? "/", tag = m.Tag }, Json));
        var client = http.CreateClient("webpush");
        var sent = 0;
        foreach (var d in list)
        {
            try
            {
                using var req = new HttpRequestMessage(HttpMethod.Post, d.Endpoint) { Content = new ByteArrayContent(Encrypt(payload, d.P256dh, d.Auth)) };
                req.Content.Headers.ContentType = new("application/octet-stream");
                req.Content.Headers.ContentEncoding.Add("aes128gcm");
                req.Headers.TryAddWithoutValidation("TTL", "86400");
                req.Headers.TryAddWithoutValidation("Urgency", "normal");
                req.Headers.TryAddWithoutValidation("Authorization", $"vapid t={VapidJwt(new Uri(d.Endpoint), keys)}, k={keys.PublicKey}");
                using var res = await client.SendAsync(req, ct);
                if (res.StatusCode is HttpStatusCode.Gone or HttpStatusCode.NotFound) { await devices.DeleteAsync(d); continue; } // izin kaldırılmış
                if (!res.IsSuccessStatusCode) { logger.LogWarning("Bildirim reddedildi ({Status}): {Body}", (int)res.StatusCode, await res.Content.ReadAsStringAsync(ct)); continue; }
                d.LastSuccessAt = DateTime.UtcNow;
                await devices.UpdateAsync(d);
                sent++;
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
            catch (Exception ex) { logger.LogWarning(ex, "Bildirim gönderilemedi (cihaz {Id}).", d.Id); }
        }
        return sent;
    }

    // ---- RFC 8291: aes128gcm ----
    internal static byte[] Encrypt(byte[] plaintext, string p256dh, string auth)
    {
        var uaPublic = UnB64(p256dh);
        var authSecret = UnB64(auth);
        using var ua = ECDiffieHellman.Create(new ECParameters { Curve = ECCurve.NamedCurves.nistP256, Q = new ECPoint { X = uaPublic[1..33], Y = uaPublic[33..65] } });
        using var eph = ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256);
        var asPublic = Point(eph.ExportParameters(false).Q);
        var shared = eph.DeriveRawSecretAgreement(ua.PublicKey);
        var keyInfo = Concat(Encoding.ASCII.GetBytes("WebPush: info\0"), uaPublic, asPublic);
        var ikm = HKDF.DeriveKey(HashAlgorithmName.SHA256, shared, 32, authSecret, keyInfo);
        var salt = RandomNumberGenerator.GetBytes(16);
        var cek = HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, 16, salt, Encoding.ASCII.GetBytes("Content-Encoding: aes128gcm\0"));
        var nonce = HKDF.DeriveKey(HashAlgorithmName.SHA256, ikm, 12, salt, Encoding.ASCII.GetBytes("Content-Encoding: nonce\0"));
        var padded = Concat(plaintext, [2]); // tek kayıt: son kayıt ayıracı
        var cipher = new byte[padded.Length];
        var tag = new byte[16];
        using (var aes = new AesGcm(cek, 16)) aes.Encrypt(nonce, padded, cipher, tag);
        var header = Concat(salt, [0, 0, 0x10, 0], [(byte)asPublic.Length], asPublic); // rs = 4096
        return Concat(header, cipher, tag);
    }

    // ---- RFC 8292: VAPID ----
    private string VapidJwt(Uri endpoint, VapidKeys keys)
    {
        var pub = UnB64(keys.PublicKey);
        using var ec = ECDsa.Create(new ECParameters { Curve = ECCurve.NamedCurves.nistP256, D = UnB64(keys.PrivateKey), Q = new ECPoint { X = pub[1..33], Y = pub[33..65] } });
        var head = B64(Encoding.UTF8.GetBytes("{\"typ\":\"JWT\",\"alg\":\"ES256\"}"));
        var exp = DateTimeOffset.UtcNow.AddHours(12).ToUnixTimeSeconds();
        var body = B64(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new { aud = $"{endpoint.Scheme}://{endpoint.Authority}", exp, sub = options.Subject })));
        var sig = ec.SignData(Encoding.ASCII.GetBytes($"{head}.{body}"), HashAlgorithmName.SHA256); // IEEE P1363 (r||s)
        return $"{head}.{body}.{B64(sig)}";
    }

    private static byte[] Point(ECPoint q) => Concat([4], q.X!, q.Y!);
    private static byte[] Concat(params byte[][] parts) { var r = new byte[parts.Sum(p => p.Length)]; var o = 0; foreach (var p in parts) { p.CopyTo(r, o); o += p.Length; } return r; }
    private static string B64(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    private static byte[] UnB64(string s) { s = s.Replace('-', '+').Replace('_', '/'); return Convert.FromBase64String(s + new string('=', (4 - s.Length % 4) % 4)); }
}
