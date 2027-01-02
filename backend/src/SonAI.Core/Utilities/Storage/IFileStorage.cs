namespace SonAI.Core.Utilities.Storage;

/// <summary>Dosya deposu soyutlaması. Prototipte yerel disk; ileride S3 vb. ile değiştirilebilir.</summary>
public interface IFileStorage
{
    /// <summary>Herkese açık olmayan alana kaydeder ve depo içi yolu döner.</summary>
    Task<string> SavePrivateAsync(Stream content, string folder, string extension, CancellationToken ct = default);
    Stream? OpenPrivate(string path);
}

/// <summary>Yüklenen dosya (web katmanından bağımsız).</summary>
public record UploadedFile(string FileName, string ContentType, long Length, Func<Stream> OpenRead);
