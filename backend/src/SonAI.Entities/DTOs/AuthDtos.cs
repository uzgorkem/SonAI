using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record LoginDto(string Email, string Password) : IDto;
public record DemoLoginDto(UserRole Role, int? UserId) : IDto;
public record RegisterDto(string FullName, string Email, string Password, string? Phone, string? Village, string? District) : IDto;
public record UserDto(int Id, string FullName, string Email, UserRole Role, string? Phone, string? Village, string? District, string City) : IDto;
public record AuthResultDto(string Token, DateTime ExpiresAt, UserDto User) : IDto;
public record FarmerSummaryDto(int Id, string FullName, string? Phone, string? Village, string? District, int FieldCount, decimal TotalDecare, List<string> Crops) : IDto;
/// <summary>Rol bazlı özet. Çiftçi için sadece kendi verisi, mühendis için tüm bölge.</summary>
public record DashboardDto(UserRole Role, int FarmerCount, int FieldCount, decimal TotalDecare, int PendingQuestions, int AnsweredQuestions,
    int ActiveAlerts, int AiAnalysesLast7Days, int ActivitiesLast30Days, Dictionary<string, decimal> DecareByCrop,
    Dictionary<string, int> ActivitiesByType, List<RecentActivityDto> RecentActivities) : IDto;
public record RecentActivityDto(int Id, int FieldId, string FieldName, string Crop, string FarmerName, ActivityType Type, DateOnly Date, string? Product) : IDto;
