using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

/// <summary>Identifier: e-posta veya telefon numarası.</summary>
public record LoginDto(string Identifier, string Password) : IDto;
public record DemoLoginDto(UserRole Role, int? UserId) : IDto;
/// <summary>Rol bazlı kayıt. Mühendis için CompanyName, NationalId ve diploma dosyası zorunludur (diploma ayrı dosya olarak gelir).</summary>
public record RegisterDto(UserRole Role, string FirstName, string LastName, string Phone, string Password, string? Email,
    string? CompanyName, string? NationalId, string? District, string? Village) : IDto;
public record UserDto(int Id, string FullName, string? Email, UserRole Role, string? Phone, string? Village, string? District, string City,
    string FirstName, string LastName, string? CompanyName, string? NationalIdMasked, bool HasDiploma, string Language = "tr",
    int? BirthYear = null, bool? CksRegistered = null) : IDto;
public record LanguageDto(string Language) : IDto;
public record AuthResultDto(string Token, DateTime ExpiresAt, UserDto User) : IDto;
public record FarmerSummaryDto(int Id, string FullName, string? Phone, string? Village, string? District, int FieldCount, decimal TotalDecare, List<string> Crops) : IDto;
/// <summary>Rol bazlı özet. Çiftçi için sadece kendi verisi, mühendis için tüm bölge.</summary>
public record DashboardDto(UserRole Role, int FarmerCount, int FieldCount, decimal TotalDecare, int PendingQuestions, int AnsweredQuestions,
    int ActiveAlerts, int AiAnalysesLast7Days, int ActivitiesLast30Days, Dictionary<string, decimal> DecareByCrop,
    Dictionary<string, int> ActivitiesByType, List<RecentActivityDto> RecentActivities,
    int AwaitingReviewCount = 0, List<RecentActivityDto>? AwaitingReview = null) : IDto;
public record RecentActivityDto(int Id, int FieldId, string FieldName, string Crop, string FarmerName, ActivityType Type, DateOnly Date, string? Product,
    decimal? Quantity = null, string? Unit = null, ActivityReview? ReviewStatus = null) : IDto;
