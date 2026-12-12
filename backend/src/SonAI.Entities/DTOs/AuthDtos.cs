using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

public record LoginDto(string Email, string Password) : IDto;
public record DemoLoginDto(UserRole Role, int? UserId) : IDto;
public record RegisterDto(string FullName, string Email, string Password, string? Phone, string? Village, string? District) : IDto;
public record UserDto(int Id, string FullName, string Email, UserRole Role, string? Phone, string? Village, string? District, string City) : IDto;
public record AuthResultDto(string Token, DateTime ExpiresAt, UserDto User) : IDto;
public record FarmerSummaryDto(int Id, string FullName, string? Phone, string? Village, string? District, int FieldCount, decimal TotalDecare, List<string> Crops) : IDto;
public record DashboardDto(int FarmerCount, int FieldCount, decimal TotalDecare, int PendingQuestions, int ActiveAlerts, int AiAnalysesLast7Days, Dictionary<string, decimal> DecareByCrop) : IDto;
