using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Geo;

namespace SonAI.WebAPI.Controllers;

/// <summary>İl / ilçe / mahalle-köy listeleri ve seçilen yerin harita noktası.</summary>
[Authorize]
public class GeoController(IGeoService geo) : ApiControllerBase
{
    [HttpGet("cities")] public IActionResult Cities() => FromResult(geo.GetCities());
    [HttpGet("cities/{code}/districts")] public IActionResult Districts(string code) => FromResult(geo.GetDistricts(code));
    [HttpGet("cities/{code}/districts/{district}/neighbourhoods")]
    public IActionResult Neighbourhoods(string code, string district) => FromResult(geo.GetNeighbourhoods(code, district));
    [HttpGet("locate")]
    public async Task<IActionResult> Locate([FromQuery] string city, [FromQuery] string? district, [FromQuery] string? neighbourhood) =>
        FromResult(await geo.LocateAsync(city, district, neighbourhood));
}
