using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Modül 8: Çiftçinin mühendise birebir sorusu.</summary>
public class Question : BaseEntity
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public int? FieldId { get; set; }
    public Field? Field { get; set; }
    public int? AiAnalysisId { get; set; }
    public AiAnalysis? AiAnalysis { get; set; }
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public string? PhotoUrl { get; set; }
    public QuestionStatus Status { get; set; } = QuestionStatus.Bekliyor;
    public string? Answer { get; set; }
    public int? AnsweredById { get; set; }
    public User? AnsweredBy { get; set; }
    public DateTime? AnsweredAt { get; set; }
}
