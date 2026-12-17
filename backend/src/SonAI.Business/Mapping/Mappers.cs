using System.Text.Json;
using SonAI.Entities.Concrete;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.Business.Mapping;

public static class Mappers
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    /// <summary>includePrivate: sadece kullanıcının kendisine (maskeli T.C. no). Diğer kullanıcılara kimlik bilgisi dönmez.</summary>
    public static UserDto ToDto(this User u, bool includePrivate = false) => new(u.Id, u.FullName, u.Email, u.Role, u.Phone, u.Village, u.District, u.City,
        u.FirstName, u.LastName, u.CompanyName, includePrivate && u.NationalId != null ? SonAI.Core.Utilities.Validation.TurkishId.Mask(u.NationalId) : null, u.DiplomaPath != null, u.Language,
        includePrivate ? u.BirthYear : null, includePrivate ? u.CksRegistered : null);

    public static FieldDto ToDto(this Field f) => new(f.Id, f.UserId, f.User?.FullName ?? "", f.User?.Phone, f.Name, f.Village, f.Crop,
        f.PlantingDate, f.AreaDecare, f.IrrigationType, f.Note, f.Latitude, f.Longitude,
        f.Activities.Count, f.Activities.Count == 0 ? null : f.Activities.Max(a => a.Date),
        SonAI.Core.Utilities.Geo.GeoUtil.Parse(f.BoundaryJson), Math.Round((double)f.AreaDecare * 1000, 0), f.City, f.District);

    public static ActivityDto ToDto(this FieldActivity a) => new(a.Id, a.FieldId, a.Type, a.Date, a.Product, a.Dose, a.Note, a.PhotoUrl,
        a.Quantity, a.Unit, a.ReviewStatus, a.EngineerNote, a.ReviewerName, a.ReviewedAt, a.CreatedAt);

    public static AlertDto ToDto(this Alert a) => new(a.Id, a.Title, a.Message, a.Crop, a.District, a.Severity, a.ValidUntil, a.CreatedBy?.FullName ?? "", a.CreatedAt);

    public static DiseaseGuideDto ToDto(this DiseaseGuide g) => new(g.Id, g.Crop, g.Name, g.Kind, g.Symptoms, g.RiskPeriod, g.Control);

    public static AiAnalysisDto ToDto(this AiAnalysis a) => new(a.Id, a.UserId, a.User?.FullName ?? "", a.FieldId, a.Field?.Name, a.Crop,
        a.Symptoms, a.PhotoUrl, a.TopDiagnosis, a.Confidence,
        JsonSerializer.Deserialize<List<AiCandidateDto>>(a.ResultJson, Json) ?? new(), a.Provider, a.CreatedAt);

    public static QuestionDto ToDto(this Question q) => new(q.Id, q.UserId, q.User?.FullName ?? "", q.FieldId, q.Field?.Name, q.Field?.Crop,
        q.AiAnalysisId, q.AiAnalysis?.TopDiagnosis, q.AiAnalysis?.Confidence, q.Title, q.Body, q.PhotoUrl, q.Status, q.Answer,
        q.AnsweredBy?.FullName, q.CreatedAt, q.AnsweredAt);

    public static ReplyDto ToDto(this CommunityReply r) => new(r.Id, r.UserId, r.User?.FullName ?? "", r.User?.Role ?? UserRole.Farmer,
        r.Content, r.IsEngineerApproved, r.CreatedAt);

    /// <summary>Mühendis onaylı yanıtlar en üstte, sonra tarih sırası.</summary>
    public static PostDto ToDto(this CommunityPost p) => new(p.Id, p.UserId, p.User?.FullName ?? "", p.User?.District, p.Crop, p.District,
        p.Content, p.PhotoUrl, p.CreatedAt, p.Replies.Any(r => r.IsEngineerApproved),
        p.Replies.OrderByDescending(r => r.IsEngineerApproved).ThenBy(r => r.CreatedAt).Select(r => r.ToDto()).ToList());

    public static string SerializeCandidates(List<AiCandidateDto> c) => JsonSerializer.Serialize(c, Json);
}
