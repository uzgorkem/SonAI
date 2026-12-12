using SonAI.Entities.DTOs;

namespace SonAI.Business.Weather;

/// <summary>Tarımsal uyarı kuralları: don, rüzgar (ilaçlamaya uygunluk), yağış.</summary>
public static class WeatherRules
{
    public const double FrostCritical = 0, FrostRisk = 2, SprayWindLimitKmh = 15, StrongWindKmh = 40, HeavyRainMm = 10;

    public static List<WeatherWarningDto> Evaluate(List<WeatherDayDto> forecast, List<WeatherHourDto> nextHours)
    {
        var list = new List<WeatherWarningDto>();

        var frost = forecast.Where(d => d.TempMin <= FrostRisk).ToList();
        if (frost.Count > 0)
        {
            var worst = frost.MinBy(d => d.TempMin)!;
            var critical = worst.TempMin <= FrostCritical;
            list.Add(new("frost", critical ? "danger" : "warning", critical ? "Don riski" : "Hafif don ihtimali",
                $"{frost.Count} gün gece sıcaklığı {FrostRisk}°C altına iniyor. En düşük {worst.TempMin:0.#}°C ({worst.Date:dd.MM}).", worst.Date));
        }

        var strong = forecast.Where(d => d.WindMax >= StrongWindKmh).ToList();
        if (strong.Count > 0)
            list.Add(new("wind", "danger", "Şiddetli rüzgar", $"{strong.Count} gün rüzgar {StrongWindKmh} km/s üzerine çıkıyor. Sera ve örtüleri kontrol edin.", strong[0].Date));

        // İlaçlama penceresi: önümüzdeki 24 saatte rüzgar < 15 km/s, yağış yok, sıcaklık 5-28°C olan saatler
        var next24 = nextHours.Take(24).ToList();
        var good = next24.Where(h => h.Wind < SprayWindLimitKmh && h.Precipitation < 0.1 && h.Temp is >= 5 and <= 28 && h.Time.Hour is >= 6 and <= 20).ToList();
        if (next24.Count > 0)
            list.Add(good.Count > 0
                ? new("spray", "ok", "İlaçlamaya uygun saatler var", $"Önümüzdeki 24 saatte {good.Count} saat uygun (ilk: {good[0].Time:HH:mm}). Rüzgar {SprayWindLimitKmh} km/s altında.", DateOnly.FromDateTime(good[0].Time))
                : new("spray", "warning", "İlaçlamaya uygun değil", $"Önümüzdeki 24 saatte rüzgar, yağış veya sıcaklık ilaçlama için uygun değil (rüzgar sınırı {SprayWindLimitKmh} km/s, sıcaklık 5-28°C).", null));

        var rain = forecast.Where(d => d.Precipitation >= HeavyRainMm).ToList();
        if (rain.Count > 0)
            list.Add(new("rain", "warning", "Yoğun yağış", $"{rain.Count} gün {HeavyRainMm} mm üzeri yağış bekleniyor (en çok {rain.Max(d => d.Precipitation):0.#} mm). Gübre ve ilaç uygulamasını erteleyin.", rain[0].Date));
        else if (forecast.Sum(d => d.Precipitation) < 1)
            list.Add(new("rain", "info", "Yağış beklenmiyor", "Önümüzdeki 7 günde kayda değer yağış yok. Sulama planınızı kontrol edin.", null));

        return list;
    }
}
