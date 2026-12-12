using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record AlertCreateDto(string Title, string Message, string? Crop, string? District, AlertSeverity Severity, DateOnly ValidUntil) : IDto;
public record AlertDto(int Id, string Title, string Message, string? Crop, string? District, AlertSeverity Severity,
    DateOnly ValidUntil, string CreatedByName, DateTime CreatedAt) : IDto;
public record DiseaseGuideDto(int Id, string Crop, string Name, ThreatKind Kind, string Symptoms, string RiskPeriod, string Control) : IDto;
