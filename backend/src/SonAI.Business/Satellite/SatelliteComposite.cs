using SonAI.Entities.DTOs;

namespace SonAI.Business.Satellite;

/// <summary>Bir çekimin piksel değerleri: piksel başına NDVI, NDRE, NDMI. Kodlama <see cref="NoData"/>, <see cref="Cloud"/> ya da (değer + 1) × 10000 + 10.</summary>
public record SceneRaster(DateOnly Date, int Width, int Height, ushort[] Px)
{
    public const ushort NoData = 0, Cloud = 1;
    public static ushort Encode(double v) => (ushort)Math.Round((Math.Clamp(v, -1, 1) + 1) * 10000 + 10);
    public static double Decode(ushort v) => (v - 10) / 10000.0 - 1;
    public bool IsValid(int pixel) => Px[pixel * 3] > Cloud;
    public double Value(int pixel, int band) => Decode(Px[pixel * 3 + band]);
}

/// <summary>Son çekimleri bulut etkisi azaltılmış tek görüntüde birleştirir.
/// Çekim ağırlığı = (bulutsuz oran)² × 0,5^(yaş / 10 gün). Bulutlu pikseller hiç sayılmaz; diğer çekimlerden 0,12'den fazla
/// düşük kalan piksel maskenin kaçırdığı ince bulut sayılır. Son çekim tarlanın genelinde birden düşükse (hasat, dolu, sel)
/// bu kural ona uygulanmaz: gördüğü yerlerde yalnızca son çekim kullanılır ve ani düşüş bildirilir.</summary>
public static class SatelliteComposite
{
    public const int MaxScenes = 3;
    /// <summary>Son çekimden bu kadar günden eski çekimler birleştirmeye girmez.</summary>
    public const int WindowDays = 20;
    /// <summary>Bundan az bulutsuz alanı olan çekim kaydedilmez.</summary>
    public const double MinClear = 0.3;
    private const double HalfLifeDays = 10, OutlierDrop = 0.12, SuddenDrop = 0.10, MinOverlap = 0.3, ColorSpan = 0.12;

    private static readonly byte[][] RedToGreen = { new byte[] { 0xd7, 0x30, 0x1f }, new byte[] { 0xfc, 0x8d, 0x59 }, new byte[] { 0xfe, 0xe0, 0x8b }, new byte[] { 0x91, 0xcf, 0x60 }, new byte[] { 0x1a, 0x98, 0x50 } };
    private static readonly byte[][] DryToWet = { new byte[] { 0xa6, 0x61, 0x1a }, new byte[] { 0xdf, 0xc2, 0x7d }, new byte[] { 0xf5, 0xf5, 0xf5 }, new byte[] { 0x80, 0xcd, 0xc1 }, new byte[] { 0x21, 0x66, 0xac } };

    public static SatelliteCompositeDto? Build(IEnumerable<SceneRaster> input, (double South, double West, double North, double East) box)
    {
        var scenes = input.OrderByDescending(s => s.Date).ToList();
        if (scenes.Count == 0) return null;
        var first = scenes[0];
        scenes = scenes.Where(s => s.Width == first.Width && s.Height == first.Height && first.Date.DayNumber - s.Date.DayNumber <= WindowDays)
            .Take(MaxScenes).ToList();
        int n = first.Width * first.Height, count = scenes.Count;

        var inside = Enumerable.Range(0, n).Where(p => scenes.Any(s => s.Px[p * 3] != SceneRaster.NoData)).ToArray();
        if (inside.Length == 0) return null;
        var clear = scenes.Select(s => inside.Count(s.IsValid) / (double)inside.Length).ToArray();
        var weight = scenes.Select((s, i) => clear[i] * clear[i] * Math.Pow(0.5, (first.Date.DayNumber - s.Date.DayNumber) / HalfLifeDays)).ToArray();

        var change = Change(scenes, weight, inside);
        var sudden = change <= -SuddenDrop;

        var merged = new double[n * 3];
        var filled = new bool[n];
        var share = new double[count];
        var use = new bool[count];
        var covered = 0;
        foreach (var p in inside)
        {
            var max = double.MinValue;
            for (var i = 0; i < count; i++) if (scenes[i].IsValid(p)) max = Math.Max(max, scenes[i].Value(p, 0));
            double total = 0;
            for (var i = 0; i < count; i++)
            {
                use[i] = scenes[i].IsValid(p) && (sudden && scenes[0].IsValid(p) ? i == 0 : scenes[i].Value(p, 0) >= max - OutlierDrop);
                if (use[i]) total += weight[i];
            }
            if (total <= 0) continue;
            filled[p] = true;
            covered++;
            for (var i = 0; i < count; i++)
            {
                if (!use[i]) continue;
                var w = weight[i] / total;
                share[i] += w;
                for (var b = 0; b < 3; b++) merged[p * 3 + b] += w * scenes[i].Value(p, b);
            }
        }
        if (covered == 0) return null;

        var mean = new double[3];
        foreach (var p in inside) if (filled[p]) for (var b = 0; b < 3; b++) mean[b] += merged[p * 3 + b] / covered;

        string Map(int band, Func<int, double?> value) => Render(first.Width, first.Height, inside, value, mean[band], band == 2 ? DryToWet : RedToGreen);
        var items = scenes.Select((s, i) => new SatelliteSceneDto(s.Date, (int)Math.Round((1 - clear[i]) * 100),
            clear[i] >= 0.9 ? "Guvenilir" : clear[i] >= 0.7 ? "Orta" : "Dusuk", Math.Round(share[i] / covered * 100, 1),
            Map(0, p => s.IsValid(p) ? s.Value(p, 0) : null), Map(1, p => s.IsValid(p) ? s.Value(p, 1) : null), Map(2, p => s.IsValid(p) ? s.Value(p, 2) : null),
            Mean(s, inside))).ToList();
        return new SatelliteCompositeDto(scenes[^1].Date, first.Date, box.South, box.West, box.North, box.East,
            Map(0, p => filled[p] ? merged[p * 3] : null), Map(1, p => filled[p] ? merged[p * 3 + 1] : null), Map(2, p => filled[p] ? merged[p * 3 + 2] : null),
            Point(first.Date, mean), (int)Math.Floor(100.0 * covered / inside.Length), change == null ? null : Math.Round(change.Value, 3), sudden, items);
    }

    /// <summary>Son çekim ile öncekilerin ağırlıklı ortalaması arasındaki NDVI farkının ortancası. Ortak bulutsuz alan azsa null.</summary>
    private static double? Change(List<SceneRaster> scenes, double[] weight, int[] inside)
    {
        var diffs = new List<double>();
        foreach (var p in inside)
        {
            if (!scenes[0].IsValid(p)) continue;
            double sum = 0, total = 0;
            for (var i = 1; i < scenes.Count; i++)
                if (scenes[i].IsValid(p)) { sum += weight[i] * scenes[i].Value(p, 0); total += weight[i]; }
            if (total > 0) diffs.Add(scenes[0].Value(p, 0) - sum / total);
        }
        if (diffs.Count < inside.Length * MinOverlap) return null;
        diffs.Sort();
        return diffs[diffs.Count / 2];
    }

    private static SatellitePointDto? Mean(SceneRaster s, int[] inside)
    {
        var valid = inside.Where(s.IsValid).ToList();
        return valid.Count == 0 ? null : Point(s.Date, Enumerable.Range(0, 3).Select(b => valid.Average(p => s.Value(p, b))).ToArray());
    }

    private static SatellitePointDto Point(DateOnly date, double[] v) => new(date, Math.Round(v[0], 3), Math.Round(v[1], 3), Math.Round(v[2], 3));

    /// <summary>Renkler birleşik ortalamanın ±0,12 çevresine yayılır; böylece fotoğraflar birleşikle aynı ölçekte görünür. Ölçülemeyen yer gri, arazi dışı saydam.</summary>
    private static string Render(int w, int h, int[] inside, Func<int, double?> value, double mean, byte[][] colors)
    {
        var rgba = new byte[w * h * 4];
        foreach (var p in inside)
        {
            var o = p * 4;
            rgba[o + 3] = 255;
            if (value(p) is not { } v) { rgba[o] = 238; rgba[o + 1] = 241; rgba[o + 2] = 244; continue; }
            var t = Math.Clamp((v - mean + ColorSpan) / (2 * ColorSpan), 0, 1) * (colors.Length - 1);
            var k = Math.Min((int)t, colors.Length - 2);
            for (var c = 0; c < 3; c++) rgba[o + c] = (byte)Math.Round(colors[k][c] + (colors[k + 1][c] - colors[k][c]) * (t - k));
        }
        return "data:image/png;base64," + Convert.ToBase64String(PngCodec.EncodeRgba8(w, h, rgba));
    }
}
