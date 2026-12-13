using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Abstract;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.WebAPI.Controllers;

/// <summary>Takip sistemi. Çiftçi mühendise istek gönderir; mühendis onaylayınca çiftçinin verilerine erişir.</summary>
[Authorize]
public class FollowsController(IFollowService follows) : ApiControllerBase
{
    /// <summary>Mühendis listesi ve (çiftçi için) takip durumu.</summary>
    [HttpGet("engineers")] public async Task<IActionResult> Engineers() => FromResult(await follows.GetEngineersAsync());
    /// <summary>Çiftçi: takip ettiklerim. Mühendis: gelen istekler ve bağlı çiftçiler.</summary>
    [HttpGet] public async Task<IActionResult> Mine([FromQuery] FollowStatus? status) => FromResult(await follows.GetMineAsync(status));
    [HttpGet("pending-count")] public async Task<IActionResult> Pending() => FromResult(await follows.GetPendingCountAsync());
    [HttpPost, Authorize(Roles = "Farmer")] public async Task<IActionResult> Request(FollowRequestDto dto) => FromResult(await follows.RequestAsync(dto));
    [HttpPost("{id:int}/approve"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Approve(int id) => FromResult(await follows.ApproveAsync(id));
    [HttpPost("{id:int}/reject"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Reject(int id) => FromResult(await follows.RejectAsync(id));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Remove(int id) => FromResult(await follows.RemoveAsync(id));
}
