using System.Text.Json;

namespace SonAI.Core.Utilities.Geo;

/// <summary>Poligon alanı, merkez ve nokta-içinde testi (WGS84). Leaflet/Turf ile aynı küresel yaklaşım.</summary>
public static class GeoUtil
{
    private const double EarthRadius = 6378137.0; // WGS84 ekvator yarıçapı (m)

    /// <summary>[[enlem, boylam], ...] listesini doğrular. En az 3 köşe, geçerli koordinat.</summary>
    public static bool IsValidRing(IReadOnlyList<double[]>? ring) =>
        ring is { Count: >= 3 } && ring.All(p => p.Length == 2 && p[0] is >= -90 and <= 90 && p[1] is >= -180 and <= 180);

    /// <summary>Küresel poligon alanı (m²).</summary>
    public static double AreaM2(IReadOnlyList<double[]> ring)
    {
        if (ring.Count < 3) return 0;
        double total = 0;
        for (int i = 0; i < ring.Count; i++)
        {
            var p1 = ring[i];
            var p2 = ring[(i + 1) % ring.Count];
            total += Rad(p2[1] - p1[1]) * (2 + Math.Sin(Rad(p1[0])) + Math.Sin(Rad(p2[0])));
        }
        return Math.Abs(total * EarthRadius * EarthRadius / 2.0);
    }

    public static (double Lat, double Lon) Centroid(IReadOnlyList<double[]> ring) => (ring.Average(p => p[0]), ring.Average(p => p[1]));

    /// <summary>Işın atma yöntemi.</summary>
    public static bool Contains(IReadOnlyList<double[]> ring, double lat, double lon)
    {
        var inside = false;
        for (int i = 0, j = ring.Count - 1; i < ring.Count; j = i++)
        {
            double yi = ring[i][0], xi = ring[i][1], yj = ring[j][0], xj = ring[j][1];
            if ((yi > lat) != (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    }

    /// <summary>Noktanın poligon kenarına en yakın mesafesi (m, düzlemsel yaklaşım; tarla ölçeğinde yeterli).</summary>
    public static double DistanceToRingM(IReadOnlyList<double[]> ring, double lat, double lon)
    {
        var kx = 111320 * Math.Cos(Rad(lat)); const double ky = 110540;
        double best = double.MaxValue;
        for (int i = 0, j = ring.Count - 1; i < ring.Count; j = i++)
        {
            double ax = (ring[j][1] - lon) * kx, ay = (ring[j][0] - lat) * ky, bx = (ring[i][1] - lon) * kx, by = (ring[i][0] - lat) * ky;
            double dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
            var t = len == 0 ? 0 : Math.Clamp(-(ax * dx + ay * dy) / len, 0, 1);
            double px = ax + t * dx, py = ay + t * dy;
            best = Math.Min(best, Math.Sqrt(px * px + py * py));
        }
        return best;
    }

    public static List<double[]>? Parse(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try { return JsonSerializer.Deserialize<List<double[]>>(json); } catch { return null; }
    }

    public static string Serialize(IEnumerable<double[]> ring) =>
        JsonSerializer.Serialize(ring.Select(p => new[] { Math.Round(p[0], 7), Math.Round(p[1], 7) }));

    private static double Rad(double d) => d * Math.PI / 180;
}
