using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record FieldUpsertDto(string Name, string? Village, string Crop, DateOnly? PlantingDate,
    decimal AreaDecare, IrrigationType IrrigationType, string? Note, double Latitude, double Longitude) : IDto;

public record FieldDto(int Id, int UserId, string FarmerName, string? FarmerPhone, string Name, string? Village, string Crop,
    DateOnly? PlantingDate, decimal AreaDecare, IrrigationType IrrigationType, string? Note,
    double Latitude, double Longitude, int ActivityCount, DateOnly? LastActivityDate) : IDto;

public record ActivityCreateDto(ActivityType Type, DateOnly Date, string? Product, string? Dose, string? Note, string? PhotoUrl) : IDto;
public record ActivityDto(int Id, int FieldId, ActivityType Type, DateOnly Date, string? Product, string? Dose, string? Note, string? PhotoUrl) : IDto;
public record FieldNoteAppendDto(string Text) : IDto;
