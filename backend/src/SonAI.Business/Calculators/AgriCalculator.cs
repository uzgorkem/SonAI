using SonAI.Entities.DTOs;

namespace SonAI.Business.Calculators;

/// <summary>Modül 5 ve 6: Saf hesaplamalar. Her istemci (web, mobil) aynı sonucu alsın diye sunucuda.</summary>
public static class AgriCalculator
{
    public static SeedlingCalcResult Seedlings(SeedlingCalcRequest r)
    {
        var areaM2 = r.AreaUnit == "dekar" ? r.Area * 1000m : r.Area;
        var plantAreaM2 = (r.RowSpacingCm / 100m) * (r.PlantSpacingCm / 100m);
        var perM2 = 1m / plantAreaM2;
        var net = (long)Math.Ceiling(areaM2 * perM2);
        var total = (long)Math.Ceiling(net * (1 + r.WastePercent / 100m));
        return new SeedlingCalcResult(Math.Round(areaM2, 2), Math.Round(perM2, 2), net, total, total - net);
    }

    public static FertilizerAreaResult ByArea(FertilizerAreaRequest r)
    {
        var total = r.AreaDecare * r.KgPerDecare;
        var bags = (int)Math.Ceiling(total / r.BagKg);
        var last = total - (bags - 1) * r.BagKg;
        return new FertilizerAreaResult(Math.Round(total, 2), bags, Math.Round(bags == 0 ? 0 : last, 2));
    }

    public static FertilizerNutrientResult ByNutrient(FertilizerNutrientRequest r)
    {
        var perDa = r.NutrientKgPerDecare * 100m / r.NutrientPercent;
        var total = perDa * r.AreaDecare;
        return new FertilizerNutrientResult(Math.Round(perDa, 2), Math.Round(total, 2), (int)Math.Ceiling(total / r.BagKg));
    }
}
