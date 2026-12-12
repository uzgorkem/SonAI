using SonAI.Core.Utilities.Results;
using SonAI.Entities.DTOs;

namespace SonAI.Business.Weather;

public interface IWeatherService
{
    Task<IDataResult<WeatherReportDto>> GetReportAsync(double latitude, double longitude);
}
