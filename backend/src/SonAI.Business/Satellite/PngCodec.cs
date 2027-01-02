using System.Buffers.Binary;
using System.IO.Compression;

namespace SonAI.Business.Satellite;

/// <summary>Küçük PNG okuyucu/yazıcı. Okuma: Sentinel Hub'ın 16 bit RGB çıktısı (piksel değerleri). Yazma: 8 bit RGBA harita.</summary>
public static class PngCodec
{
    private static readonly byte[] Signature = { 137, 80, 78, 71, 13, 10, 26, 10 };

    /// <summary>16 bit RGB PNG → piksel başına 3 değer. Beklenmeyen biçimde InvalidDataException atar.</summary>
    public static (int Width, int Height, ushort[] Rgb) DecodeRgb16(byte[] png)
    {
        if (png.Length < 33 || !png.AsSpan(0, 8).SequenceEqual(Signature)) throw new InvalidDataException("PNG değil.");
        int w = 0, h = 0;
        using var idat = new MemoryStream();
        for (var pos = 8; pos + 12 <= png.Length;)
        {
            var len = BinaryPrimitives.ReadInt32BigEndian(png.AsSpan(pos));
            if (len < 0 || pos + 12 + (long)len > png.Length) throw new InvalidDataException("PNG eksik.");
            var type = System.Text.Encoding.ASCII.GetString(png, pos + 4, 4);
            var data = png.AsSpan(pos + 8, len);
            if (type == "IHDR")
            {
                w = BinaryPrimitives.ReadInt32BigEndian(data);
                h = BinaryPrimitives.ReadInt32BigEndian(data[4..]);
                if (data[8] != 16 || data[9] != 2 || data[12] != 0) throw new InvalidDataException("PNG 16 bit RGB değil.");
                if (w is < 1 or > 4096 || h is < 1 or > 4096) throw new InvalidDataException("PNG boyutu geçersiz.");
            }
            else if (type == "IDAT") idat.Write(data);
            else if (type == "IEND") break;
            pos += 12 + len;
        }
        if (w == 0) throw new InvalidDataException("PNG başlığı yok.");

        const int bpp = 6;
        var stride = w * bpp;
        var rgb = new ushort[w * h * 3];
        byte[] prev = new byte[stride], row = new byte[stride];
        idat.Position = 0;
        using var z = new ZLibStream(idat, CompressionMode.Decompress);
        for (var y = 0; y < h; y++)
        {
            var filter = z.ReadByte();
            z.ReadExactly(row);
            for (var i = 0; i < stride; i++)
            {
                int a = i >= bpp ? row[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
                row[i] += (byte)(filter switch { 0 => 0, 1 => a, 2 => b, 3 => (a + b) / 2, 4 => Paeth(a, b, c), _ => throw new InvalidDataException("PNG filtresi geçersiz.") });
            }
            for (var x = 0; x < w * 3; x++) rgb[y * w * 3 + x] = BinaryPrimitives.ReadUInt16BigEndian(row.AsSpan(x * 2));
            (prev, row) = (row, prev);
        }
        return (w, h, rgb);
    }

    public static byte[] EncodeRgba8(int w, int h, byte[] rgba)
    {
        using var output = new MemoryStream();
        output.Write(Signature);
        var ihdr = new byte[13];
        BinaryPrimitives.WriteInt32BigEndian(ihdr, w);
        BinaryPrimitives.WriteInt32BigEndian(ihdr.AsSpan(4), h);
        ihdr[8] = 8; ihdr[9] = 6;
        Chunk(output, "IHDR", ihdr);
        using var raw = new MemoryStream();
        using (var z = new ZLibStream(raw, CompressionLevel.Optimal, true))
            for (var y = 0; y < h; y++) { z.WriteByte(0); z.Write(rgba, y * w * 4, w * 4); }
        Chunk(output, "IDAT", raw.ToArray());
        Chunk(output, "IEND", Array.Empty<byte>());
        return output.ToArray();
    }

    private static int Paeth(int a, int b, int c)
    {
        int p = a + b - c, pa = Math.Abs(p - a), pb = Math.Abs(p - b), pc = Math.Abs(p - c);
        return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
    }

    private static void Chunk(Stream s, string type, byte[] data)
    {
        var body = new byte[4 + data.Length];
        System.Text.Encoding.ASCII.GetBytes(type, body);
        data.CopyTo(body, 4);
        var n = new byte[4];
        BinaryPrimitives.WriteInt32BigEndian(n, data.Length);
        s.Write(n);
        s.Write(body);
        BinaryPrimitives.WriteUInt32BigEndian(n, Crc(body));
        s.Write(n);
    }

    private static uint Crc(byte[] data)
    {
        var c = 0xFFFFFFFFu;
        foreach (var b in data)
        {
            c ^= b;
            for (var k = 0; k < 8; k++) c = (c & 1) != 0 ? 0xEDB88320u ^ (c >> 1) : c >> 1;
        }
        return ~c;
    }
}
