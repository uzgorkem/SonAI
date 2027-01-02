using SonAI.Core.Utilities.Storage;

namespace SonAI.WebAPI.Infrastructure;

/// <summary>Yerel disk deposu. Özel dosyalar ContentRoot/App_Data/private altında tutulur (statik olarak servis edilmez).</summary>
public class LocalFileStorage(IWebHostEnvironment env) : IFileStorage
{
    private string Root => Path.Combine(env.ContentRootPath, "App_Data", "private");

    public async Task<string> SavePrivateAsync(Stream content, string folder, string extension, CancellationToken ct = default)
    {
        var safeFolder = new string(folder.Where(char.IsLetterOrDigit).ToArray());
        var dir = Path.Combine(Root, safeFolder);
        Directory.CreateDirectory(dir);
        var name = $"{Guid.NewGuid():N}{extension}";
        await using var fs = File.Create(Path.Combine(dir, name));
        await content.CopyToAsync(fs, ct);
        return $"{safeFolder}/{name}";
    }

    public Stream? OpenPrivate(string path)
    {
        var full = Path.GetFullPath(Path.Combine(Root, path));
        if (!full.StartsWith(Path.GetFullPath(Root) + Path.DirectorySeparatorChar) || !File.Exists(full)) return null;
        return File.OpenRead(full);
    }
}
