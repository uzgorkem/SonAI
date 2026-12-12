using SonAI.Core.Entities;

namespace SonAI.Entities.DTOs;

/// <summary>Modül 5: Fide hesaplama girdisi. AreaUnit: "dekar" veya "m2".</summary>
public record SeedlingCalcRequest(decimal Area, string AreaUnit, decimal RowSpacingCm, decimal PlantSpacingCm, decimal WastePercent, int? SaveToFieldId) : IDto;
public record SeedlingCalcResult(decimal AreaM2, decimal PlantsPerM2, long NetSeedlings, long TotalSeedlings, long WasteSeedlings) : IDto;

/// <summary>Modül 6a: Alan bazlı gübre hesabı.</summary>
public record FertilizerAreaRequest(decimal AreaDecare, decimal KgPerDecare, decimal BagKg = 50) : IDto;
public record FertilizerAreaResult(decimal TotalKg, int Bags, decimal LastBagKg) : IDto;

/// <summary>Modül 6b: Saf besin bazlı gübre hesabı. NutrientKgPerDecare: hedef saf besin (kg/da), NutrientPercent: gübredeki oran (%).</summary>
public record FertilizerNutrientRequest(decimal AreaDecare, decimal NutrientKgPerDecare, decimal NutrientPercent, decimal BagKg = 50) : IDto;
public record FertilizerNutrientResult(decimal FertilizerKgPerDecare, decimal TotalKg, int Bags) : IDto;
