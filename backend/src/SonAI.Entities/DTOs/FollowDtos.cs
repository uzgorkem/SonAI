using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.DTOs;

/// <summary>Çiftçinin gördüğü mühendis listesi (takip durumu ile).</summary>
public record EngineerCardDto(int UserId, string Name, string? CompanyName, string? District, string? City, int FollowerCount,
    int? FollowId, FollowStatus? Status) : IDto;

/// <summary>Mühendisin gördüğü takip isteği / bağlı çiftçi. Telefon ve arazi bilgisi yalnızca onaydan sonra dolar.</summary>
public record FollowDto(int Id, int FarmerId, string FarmerName, string? FarmerDistrict, string? FarmerVillage, string? FarmerPhone,
    int? FieldCount, decimal? TotalDecare, int EngineerId, string EngineerName, string? EngineerCompany,
    FollowStatus Status, string? Note, DateTime RequestedAt, DateTime? RespondedAt) : IDto;

public record FollowRequestDto(int EngineerId, string? Note) : IDto;
