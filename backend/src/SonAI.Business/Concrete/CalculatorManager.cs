using SonAI.Business.Abstract;
using SonAI.Business.Calculators;
using SonAI.Business.Constants;
using SonAI.Business.ValidationRules;
using SonAI.Core.Utilities.Results;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Concrete;

public class CalculatorManager(SeedlingCalcValidator validator, IFieldService fieldService) : ICalculatorService
{
    public async Task<IDataResult<SeedlingCalcResult>> SeedlingsAsync(SeedlingCalcRequest r)
    {
        var v = ValidationTool.Validate(validator, r);
        if (!v.Success) return new ErrorDataResult<SeedlingCalcResult>(v.Message);
        var res = AgriCalculator.Seedlings(r);
        if (r.SaveToFieldId is int fid)
        {
            var save = await fieldService.AppendNoteAsync(fid,
                $"Fide hesabı: {r.Area} {(r.AreaUnit == "dekar" ? "da" : "m²")}, {r.RowSpacingCm}x{r.PlantSpacingCm} cm, fire %{r.WastePercent} → net {res.NetSeedlings:N0}, toplam {res.TotalSeedlings:N0} fide.");
            if (!save.Success) return new ErrorDataResult<SeedlingCalcResult>(save.Message, res);
            return new SuccessDataResult<SeedlingCalcResult>(res, Messages.NoteSaved);
        }
        return new SuccessDataResult<SeedlingCalcResult>(res);
    }

    public IDataResult<FertilizerAreaResult> FertilizerByArea(FertilizerAreaRequest r)
    {
        if (r.AreaDecare <= 0 || r.KgPerDecare <= 0 || r.BagKg <= 0) return new ErrorDataResult<FertilizerAreaResult>("Değerler 0'dan büyük olmalıdır.");
        return new SuccessDataResult<FertilizerAreaResult>(AgriCalculator.ByArea(r), Messages.FertilizerDisclaimer);
    }

    public IDataResult<FertilizerNutrientResult> FertilizerByNutrient(FertilizerNutrientRequest r)
    {
        if (r.AreaDecare <= 0 || r.NutrientKgPerDecare <= 0 || r.BagKg <= 0) return new ErrorDataResult<FertilizerNutrientResult>("Değerler 0'dan büyük olmalıdır.");
        if (r.NutrientPercent is <= 0 or > 100) return new ErrorDataResult<FertilizerNutrientResult>("Besin oranı %0-100 arası olmalıdır.");
        return new SuccessDataResult<FertilizerNutrientResult>(AgriCalculator.ByNutrient(r), Messages.FertilizerDisclaimer);
    }
}
