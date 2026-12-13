using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Abstract;
using SonAI.Entities.DTOs;

namespace SonAI.WebAPI.Controllers;

/// <summary>Çiftçi ↔ mühendis mesajlaşma. Anlık iletim için ayrıca /hubs/chat (SignalR) kullanılır.</summary>
[Authorize]
public class ChatController(IChatService chat) : ApiControllerBase
{
    [HttpGet("contacts")] public async Task<IActionResult> Contacts() => FromResult(await chat.GetContactsAsync());
    [HttpGet("conversations")] public async Task<IActionResult> Conversations() => FromResult(await chat.GetConversationsAsync());
    [HttpGet("conversations/{id:int}")] public async Task<IActionResult> Conversation(int id) => FromResult(await chat.GetConversationAsync(id));
    /// <summary>Kullanıcıyla sohbeti açar (yoksa oluşturur).</summary>
    [HttpPost("open/{userId:int}")] public async Task<IActionResult> Open(int userId) => FromResult(await chat.OpenAsync(userId));
    [HttpGet("conversations/{id:int}/messages")]
    public async Task<IActionResult> Messages(int id, [FromQuery] int? before, [FromQuery] int take = 50) => FromResult(await chat.GetMessagesAsync(id, before, take));
    [HttpPost("conversations/{id:int}/messages")]
    public async Task<IActionResult> Send(int id, ChatMessageSendDto dto) => FromResult(await chat.SendAsync(id, dto));
    [HttpPost("conversations/{id:int}/read")] public async Task<IActionResult> Read(int id) => FromResult(await chat.MarkReadAsync(id));
    [HttpGet("conversations/{id:int}/shareables")] public async Task<IActionResult> Shareables(int id) => FromResult(await chat.GetShareablesAsync(id));
    [HttpGet("unread")] public async Task<IActionResult> Unread() => FromResult(await chat.GetUnreadCountAsync());
}
