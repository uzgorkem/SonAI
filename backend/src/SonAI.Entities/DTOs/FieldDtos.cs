using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

/// <summary>Boundary verilirse alan ve merkez sunucuda poligondan hesaplanır (AreaDecare/Latitude/Longitude yok sayılır).
/// Crop ve PlantingDate sadece yeni arazide ilk mahsul kaydını oluşturmak için kullanılır; sonrası Mahsul modülünden yönetilir.</summary>
public record FieldUpsertDto(string Name, string? Village, string? Crop, DateOnly? PlantingDate,
    decimal AreaDecare, IrrigationType IrrigationType, string? Note, double Latitude, double Longitude, List<double[]>? Boundary = null,
    string? City = null, string? District = null) : IDto;

public record FieldDto(int Id, int UserId, string FarmerName, string? FarmerPhone, string Name, string? Village, string Crop,
    DateOnly? PlantingDate, decimal AreaDecare, IrrigationType IrrigationType, string? Note,
    double Latitude, double Longitude, int ActivityCount, DateOnly? LastActivityDate, List<double[]>? Boundary, double AreaM2,
    string? City = null, string? District = null) : IDto;

public record FieldCropDto(int Id, int FieldId, string FieldName, string FarmerName, string Name, string? Variety, DateOnly PlantingDate,
    DateOnly? ExpectedHarvestDate, string? Note, bool IsCurrent) : IDto;
public record FieldCropUpsertDto(int FieldId, string Name, string? Variety, DateOnly PlantingDate, DateOnly? ExpectedHarvestDate, string? Note) : IDto;

public record ActivityCreateDto(ActivityType Type, DateOnly Date, string? Product, string? Dose, string? Note, string? PhotoUrl, decimal? Quantity = null, string? Unit = null) : IDto;
public record ActivityDto(int Id, int FieldId, ActivityType Type, DateOnly Date, string? Product, string? Dose, string? Note, string? PhotoUrl,
    decimal? Quantity, string? Unit, ActivityReview? ReviewStatus, string? EngineerNote, string? ReviewerName, DateTime? ReviewedAt, DateTime CreatedAt) : IDto;
/// <summary>Mühendis: "Görüldü" / "Onaylandı" ve isteğe bağlı not.</summary>
public record ActivityReviewDto(ActivityReview Status, string? Note) : IDto;
public record FieldNoteAppendDto(string Text) : IDto;
