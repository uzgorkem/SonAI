using SonAI.Core.Entities;

namespace SonAI.Entities.Concrete;

/// <summary>Forum kategorisi. Yalnızca Sistem Yöneticisi ekler / düzenler.</summary>
public class ForumCategory : BaseEntity, IAuditable
{
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    /// <summary>Arayüz simgesi anahtarı (wheat, bug, droplets, tractor, sprout, store, message).</summary>
    public string Icon { get; set; } = "message";
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public List<ForumTopic> Topics { get; set; } = new();
}

/// <summary>Forum konusu. Çiftçi ve mühendis açar; yönetici sabitler, kilitler, gizler.</summary>
public class ForumTopic : BaseEntity, IAuditable
{
    public int CategoryId { get; set; }
    public ForumCategory? Category { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public string? PhotoUrl { get; set; }
    public string? Crop { get; set; }
    public bool IsPinned { get; set; }
    public bool IsLocked { get; set; }
    public bool IsHidden { get; set; }
    public int ViewCount { get; set; }
    public DateTime LastActivityAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public List<ForumReply> Replies { get; set; } = new();
}

public class ForumReply : BaseEntity, IAuditable
{
    public int TopicId { get; set; }
    public ForumTopic? Topic { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public string Body { get; set; } = "";
    public bool IsHidden { get; set; }
    /// <summary>Konu sahibi ya da bir mühendis tarafından "çözüm" olarak işaretlendi.</summary>
    public bool IsAccepted { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
