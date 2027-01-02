namespace SonAI.Core.Utilities.Validation;

public static class TurkishId
{
    /// <summary>T.C. kimlik no algoritması: 11 hane, ilk hane 0 değil,
    /// 10. hane = ((1+3+5+7+9. haneler) × 7 − (2+4+6+8. haneler)) mod 10, 11. hane = ilk 10 hanenin toplamı mod 10.</summary>
    public static bool IsValid(string? value)
    {
        if (value is not { Length: 11 } || !value.All(char.IsAsciiDigit) || value[0] == '0') return false;
        var d = value.Select(c => c - '0').ToArray();
        int odd = d[0] + d[2] + d[4] + d[6] + d[8], even = d[1] + d[3] + d[5] + d[7];
        var d10 = ((odd * 7 - even) % 10 + 10) % 10;
        var d11 = d.Take(10).Sum() % 10;
        return d[9] == d10 && d[10] == d11;
    }

    public static string Mask(string id) => id.Length == 11 ? $"{id[..3]}******{id[^2..]}" : "***";
}

public static class PhoneNumber
{
    /// <summary>Türkiye cep numarasını 05XXXXXXXXX biçimine çevirir. Geçersizse null.</summary>
    public static string? Normalize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var digits = new string(value.Where(char.IsAsciiDigit).ToArray());
        if (digits.StartsWith("90") && digits.Length == 12) digits = digits[2..];
        if (digits.Length == 10 && digits[0] == '5') digits = "0" + digits;
        return digits.Length == 11 && digits.StartsWith("05") ? digits : null;
    }
}
