using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using SonAI.Business.Abstract;
using SonAI.Entities.DTOs;

namespace SonAI.WebAPI.Infrastructure;

/// <summary>Canlı mesajlaşma kanalı (/hubs/chat). Mesajlar REST ile kaydedilir ve buradan anlık iletilir;
/// istemci bağlantısı koparsa REST'ten geçmişi yeniden çeker, mesaj kaybolmaz.
/// Sunucu → istemci olayları: "message" (ChatMessageDto), "read" (ChatReadDto), "typing" ({ conversationId, userId }).</summary>
[Authorize]
public class ChatHub(IChatService chat) : Hub
{
    /// <summary>"Yazıyor…" göstergesi. Yalnızca sohbetin katılımcısı gönderebilir; kaydedilmez.</summary>
    public async Task Typing(int conversationId)
    {
        if (!int.TryParse(Context.UserIdentifier, out var me)) return;
        var other = await chat.GetOtherParticipantAsync(conversationId, me);
        if (other is int o) await Clients.User(o.ToString()).SendAsync("typing", new { conversationId, userId = me });
    }
}

public class SignalRChatNotifier(IHubContext<ChatHub> hub) : IChatNotifier
{
    public Task MessageCreatedAsync(IEnumerable<int> userIds, ChatMessageDto message) =>
        hub.Clients.Users(userIds.Select(i => i.ToString()).ToList()).SendAsync("message", message);

    public Task MessagesReadAsync(int userId, ChatReadDto read) =>
        hub.Clients.User(userId.ToString()).SendAsync("read", read);

    public Task NotifyAsync(int userId, string eventName, object payload) =>
        hub.Clients.User(userId.ToString()).SendAsync(eventName, payload);
}
