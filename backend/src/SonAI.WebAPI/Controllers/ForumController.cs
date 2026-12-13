using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Abstract;
using SonAI.Entities.DTOs;

namespace SonAI.WebAPI.Controllers;

/// <summary>Kategorili forum (Topluluk).</summary>
[Authorize]
public class ForumController(IForumService forum) : ApiControllerBase
{
    [HttpGet("categories")] public async Task<IActionResult> Categories() => FromResult(await forum.GetCategoriesAsync());
    [HttpPost("categories"), Authorize(Roles = "Admin")] public async Task<IActionResult> AddCategory(ForumCategoryUpsertDto dto) => FromResult(await forum.AddCategoryAsync(dto));
    [HttpPut("categories/{id:int}"), Authorize(Roles = "Admin")] public async Task<IActionResult> UpdateCategory(int id, ForumCategoryUpsertDto dto) => FromResult(await forum.UpdateCategoryAsync(id, dto));
    [HttpDelete("categories/{id:int}"), Authorize(Roles = "Admin")] public async Task<IActionResult> DeleteCategory(int id) => FromResult(await forum.DeleteCategoryAsync(id));

    [HttpGet("topics")]
    public async Task<IActionResult> Topics([FromQuery] int? categoryId, [FromQuery] string? q, [FromQuery] bool mine = false, [FromQuery] int page = 1) =>
        FromResult(await forum.GetTopicsAsync(categoryId, q, mine, page));
    [HttpGet("topics/{id:int}")] public async Task<IActionResult> Topic(int id) => FromResult(await forum.GetTopicAsync(id));
    [HttpPost("topics"), Authorize(Roles = "Farmer,Engineer")] public async Task<IActionResult> Create(ForumTopicCreateDto dto) => FromResult(await forum.CreateTopicAsync(dto));
    [HttpPut("topics/{id:int}")] public async Task<IActionResult> Update(int id, ForumTopicUpdateDto dto) => FromResult(await forum.UpdateTopicAsync(id, dto));
    [HttpDelete("topics/{id:int}")] public async Task<IActionResult> Delete(int id) => FromResult(await forum.DeleteTopicAsync(id));
    [HttpPost("topics/{id:int}/moderate"), Authorize(Roles = "Admin")] public async Task<IActionResult> Moderate(int id, ForumModerateDto dto) => FromResult(await forum.ModerateTopicAsync(id, dto));

    [HttpPost("topics/{id:int}/replies"), Authorize(Roles = "Farmer,Engineer")] public async Task<IActionResult> Reply(int id, ForumReplyUpsertDto dto) => FromResult(await forum.ReplyAsync(id, dto));
    [HttpPut("replies/{id:int}")] public async Task<IActionResult> UpdateReply(int id, ForumReplyUpsertDto dto) => FromResult(await forum.UpdateReplyAsync(id, dto));
    [HttpDelete("replies/{id:int}")] public async Task<IActionResult> DeleteReply(int id) => FromResult(await forum.DeleteReplyAsync(id));
    [HttpPost("replies/{id:int}/hide"), Authorize(Roles = "Admin")] public async Task<IActionResult> Hide(int id, [FromQuery] bool hidden = true) => FromResult(await forum.SetReplyHiddenAsync(id, hidden));
    [HttpPost("replies/{id:int}/accept"), Authorize(Roles = "Farmer,Engineer")] public async Task<IActionResult> Accept(int id) => FromResult(await forum.ToggleAcceptAsync(id));
}

/// <summary>Sistem Yöneticisi paneli.</summary>
[Authorize(Roles = "Admin")]
public class AdminController(IAdminService admin) : ApiControllerBase
{
    [HttpGet("stats")] public async Task<IActionResult> Stats() => FromResult(await admin.GetStatsAsync());
    [HttpGet("users")] public async Task<IActionResult> Users([FromQuery] string? q) => FromResult(await admin.GetUsersAsync(q));
}
