using SonAI.Core.Entities;

namespace SonAI.Entities.DTOs;

/// <summary>Hal fiyatı kaynağı olan il.</summary>
public record MarketSourceDto(string CityCode, string CityName, string Source, string SourceUrl) : IDto;
public record MarketPriceItemDto(string Name, string Type, string Unit, decimal? Min, decimal? Max, decimal? Average) : IDto;
/// <summary>Bir ilin en son yayımlanmış hal bülteni.</summary>
public record MarketPriceReportDto(string CityCode, string CityName, DateOnly Date, string Source, string SourceUrl, DateTime FetchedAt,
    List<MarketPriceItemDto> Items) : IDto;
