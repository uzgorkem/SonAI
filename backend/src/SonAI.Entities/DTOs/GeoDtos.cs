using SonAI.Core.Entities;

namespace SonAI.Entities.DTOs;

public record CityDto(string Code, string Name) : IDto;

/// <summary>Haritanın gideceği nokta. Level: il / ilce / mahalle — bulunan en ayrıntılı düzey.
/// Exact=false ise istenen düzey bulunamadı, bir üst düzeyin merkezine gidildi.</summary>
public record GeoPointDto(double Latitude, double Longitude, int Zoom, string Level, bool Exact) : IDto;
