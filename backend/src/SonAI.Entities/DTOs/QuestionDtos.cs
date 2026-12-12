using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record QuestionCreateDto(string Title, string Body, int? FieldId, int? AiAnalysisId, string? PhotoUrl) : IDto;
public record QuestionAnswerDto(string Answer) : IDto;
public record QuestionDto(int Id, int UserId, string FarmerName, int? FieldId, string? FieldName, string? Crop,
    int? AiAnalysisId, string? AiTopDiagnosis, double? AiConfidence,
    string Title, string Body, string? PhotoUrl, QuestionStatus Status, string? Answer, string? AnsweredByName,
    DateTime CreatedAt, DateTime? AnsweredAt) : IDto;

public record PostCreateDto(string Content, string? Crop, string? District, string? PhotoUrl) : IDto;
public record ReplyCreateDto(string Content) : IDto;
public record ReplyDto(int Id, int UserId, string AuthorName, UserRole AuthorRole, string Content, bool IsEngineerApproved, DateTime CreatedAt) : IDto;
public record PostDto(int Id, int UserId, string AuthorName, string? AuthorDistrict, string? Crop, string? District, string Content,
    string? PhotoUrl, DateTime CreatedAt, bool HasEngineerAnswer, List<ReplyDto> Replies) : IDto;
