using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Çiftçi ile mühendis arasındaki birebir sohbet. Her çift için tek kayıt.</summary>
public class Conversation : BaseEntity
{
    public int FarmerId { get; set; }
    public User? Farmer { get; set; }
    public int EngineerId { get; set; }
    public User? Engineer { get; set; }
    public DateTime LastMessageAt { get; set; } = DateTime.UtcNow;
    public string? LastMessagePreview { get; set; }
    public List<ChatMessage> Messages { get; set; } = new();
}

/// <summary>Sohbet mesajı. Kalıcı saklanır; isteğe bağlı olarak bir arazi, reçete veya teşhis kaydına bağlanır.</summary>
public class ChatMessage : BaseEntity
{
    public int ConversationId { get; set; }
    public Conversation? Conversation { get; set; }
    public int SenderId { get; set; }
    public User? Sender { get; set; }
    public string? Text { get; set; }
    public ChatRefType? RefType { get; set; }
    public int? RefId { get; set; }
    /// <summary>Alıcının okuduğu an (okundu bilgisi).</summary>
    public DateTime? ReadAt { get; set; }
}
