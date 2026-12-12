using Microsoft.AspNetCore.Mvc;
using SonAI.Core.Utilities.Results;
using IResult = SonAI.Core.Utilities.Results.IResult;

namespace SonAI.WebAPI.Controllers;

/// <summary>Tüm controller'ların tabanı. İş katmanı sonucunu HTTP yanıtına çevirir.</summary>
[ApiController]
[Route("api/v1/[controller]")]
public abstract class ApiControllerBase : ControllerBase
{
    protected IActionResult FromResult(IResult result)
    {
        if (result.Success) return Ok(result);
        return result.Message switch
        {
            Business.Constants.Messages.NotFound => NotFound(result),
            Business.Constants.Messages.Forbidden => StatusCode(StatusCodes.Status403Forbidden, result),
            _ => BadRequest(result)
        };
    }
}
