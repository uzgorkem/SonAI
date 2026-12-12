using SonAI.Core.Entities;

namespace SonAI.Entities.DTOs;

public record AiAnalyzeDto(string Crop, string? Symptoms, string? PhotoUrl, int? FieldId) : IDto;
public record AiCandidateDto(string Name, string Kind, double Confidence, string Description, List<string> FirstSteps) : IDto;
public record AiAnalysisDto(int Id, int UserId, string FarmerName, int? FieldId, string? FieldName, string Crop, string? Symptoms,
    string? PhotoUrl, string TopDiagnosis, double Confidence, List<AiCandidateDto> Candidates, string Provider, DateTime CreatedAt) : IDto;
