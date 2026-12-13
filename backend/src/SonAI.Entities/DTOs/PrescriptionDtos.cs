using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record IssueDto(IssueLevel Level, string Code, string Message) : IDto;

public record RegistrationDto(int Id, string Crop, string? Target, decimal MinDosePerDecare, decimal MaxDosePerDecare, int PhiDays) : IDto;
public record ProductIngredientDto(int ActiveIngredientId, string Name, string? ModeOfActionGroup, decimal Amount, string Unit) : IDto;
public record ProductIngredientInput(int ActiveIngredientId, decimal Amount, string Unit) : IDto;
public record ProductDto(int Id, string Name, ProductType Type, string? Category, string? Manufacturer, string Unit, bool IsActive,
    string? ActiveIngredient, string? ModeOfActionGroup, decimal? NitrogenPercent, decimal? PhosphorusPercent, decimal? PotassiumPercent,
    string? Crop, string? Variety, List<RegistrationDto> Registrations, int UsageCount,
    string? Origin, string? PhysicalForm, string? DosageNotes, List<ProductIngredientDto> Ingredients) : IDto;
public record RegistrationInput(string Crop, string? Target, decimal MinDosePerDecare, decimal MaxDosePerDecare, int PhiDays) : IDto;
public record ProductUpsertDto(string Name, ProductType Type, string? Category, string? Manufacturer, string Unit, bool IsActive,
    decimal? NitrogenPercent, decimal? PhosphorusPercent, decimal? PotassiumPercent,
    string? Crop, string? Variety, List<RegistrationInput> Registrations,
    string? Origin = null, string? PhysicalForm = null, string? DosageNotes = null, List<ProductIngredientInput>? Ingredients = null) : IDto;

public record ActiveIngredientDto(int Id, string Name, string? ModeOfActionGroup, string? ChemicalGroup, string? Note, int ProductCount) : IDto;
public record ActiveIngredientUpsertDto(string Name, string? ModeOfActionGroup, string? ChemicalGroup, string? Note) : IDto;

public record PrescriptionItemInput(int ProductId, decimal DosePerDecare) : IDto;
public record PrescriptionCreateDto(int FieldId, string? Target, decimal AreaDecare, DateOnly ValidFrom, DateOnly ValidUntil, string? Note,
    List<PrescriptionItemInput> Items, int? TemplateId, bool Approve) : IDto;
public record PrescriptionCheckResult(List<IssueDto> Issues, bool CanApprove) : IDto;

public record PrescriptionItemDto(int Id, int ProductId, string ProductName, ProductType ProductType, string? ActiveIngredient, string? ModeOfActionGroup, string Unit,
    decimal DosePerDecare, decimal TotalQuantity, decimal AppliedQuantity, decimal RemainingQuantity, int? PhiDays) : IDto;
public record ApplicationItemDto(int ProductId, string ProductName, string Unit, decimal Quantity, decimal DosePerDecare, decimal PrescribedDosePerDecare, decimal DeviationPercent) : IDto;
public record ApplicationDto(int Id, int PrescriptionId, string AppliedByName, DateTime AppliedAt, decimal AreaDecare, double? Latitude, double? Longitude,
    double? DistanceToFieldM, bool? GpsInsideField, string? PhotoUrl, double? WindKmh, double? TempC, double? RainMm, bool WeatherRisk, string? Note,
    List<IssueDto> Flags, List<ApplicationItemDto> Items) : IDto;
public record PrescriptionDto(int Id, int FieldId, string FieldName, string FarmerName, int FarmerId, string Crop, string? Target, decimal AreaDecare,
    decimal AppliedAreaDecare, decimal RemainingAreaDecare, PrescriptionStatus Status, DateOnly ValidFrom, DateOnly ValidUntil, string? Note,
    string CreatedByName, string? ApprovedByName, DateTime? ApprovedAt, DateTime CreatedAt, DateOnly? SafeHarvestDate,
    List<PrescriptionItemDto> Items, List<ApplicationDto> Applications, List<IssueDto> Issues) : IDto;

public record ApplicationItemInput(int ProductId, decimal Quantity) : IDto;
public record ApplicationCreateDto(decimal AreaDecare, DateTime? AppliedAt, double? Latitude, double? Longitude, string? PhotoUrl,
    double? WindKmh, double? TempC, double? RainMm, string? Note, List<ApplicationItemInput> Items) : IDto;
public record ApplicationResultDto(ApplicationDto Application, PrescriptionDto Prescription) : IDto;

public record TemplateItemDto(int ProductId, string ProductName, string Unit, decimal DosePerDecare) : IDto;
public record TemplateDto(int Id, string Name, string Crop, string? Target, int ValidDays, string? Note, List<TemplateItemDto> Items) : IDto;
public record TemplateCreateDto(string Name, string Crop, string? Target, int ValidDays, string? Note, List<PrescriptionItemInput> Items) : IDto;

public record StockDto(int Id, int UserId, string OwnerName, int ProductId, string ProductName, ProductType ProductType, string Unit, string? BatchNo, decimal Quantity,
    DateOnly ExpiryDate, bool IsExpired, bool ExpiresSoon) : IDto;
public record StockCreateDto(int ProductId, string? BatchNo, decimal Quantity, DateOnly ExpiryDate, int? UserId) : IDto;

public record PhiStatusDto(int FieldId, DateOnly? SafeHarvestDate, int DaysLeft, string? Reason) : IDto;
public record AuditLogDto(int Id, string EntityName, int EntityId, string Action, string? UserName, DateTime CreatedAt, string Changes) : IDto;
public record ScorecardDto(FieldDto Field, string Season, PhiStatusDto Phi, List<PrescriptionDto> Prescriptions, int ApplicationCount,
    int FlaggedApplicationCount, Dictionary<string, decimal> ActiveIngredientTotals) : IDto;
