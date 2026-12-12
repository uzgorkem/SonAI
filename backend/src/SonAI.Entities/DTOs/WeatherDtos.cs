using SonAI.Core.Entities;

namespace SonAI.Entities.DTOs;

public record WeatherDayDto(DateOnly Date, double TempMax, double TempMin, double Precipitation, double HumidityMean, double WindMax, bool IsForecast) : IDto;
public record WeatherHourDto(DateTime Time, double Temp, double Humidity, double Precipitation, double Wind) : IDto;
public record WeatherWarningDto(string Type, string Level, string Title, string Message, DateOnly? Date) : IDto;
public record WeatherReportDto(double Latitude, double Longitude, string Source, bool IsDemoData, DateTime FetchedAt,
    List<WeatherDayDto> Past, List<WeatherDayDto> Forecast, List<WeatherHourDto> NextHours, List<WeatherWarningDto> Warnings) : IDto;
