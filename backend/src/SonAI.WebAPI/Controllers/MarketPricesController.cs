using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Market;

namespace SonAI.WebAPI.Controllers;

/// <summary>Hal (toptancı) sebze-meyve fiyatları: kaynağı olan iller ve ilin en son bülteni.</summary>
[Authorize]
public class MarketPricesController(IMarketPriceService market) : ApiControllerBase
{
    [HttpGet("sources")] public IActionResult Sources() => FromResult(market.GetSources());
    [HttpGet("{cityCode}")] public async Task<IActionResult> Latest(string cityCode) => FromResult(await market.GetLatestAsync(cityCode));
}
