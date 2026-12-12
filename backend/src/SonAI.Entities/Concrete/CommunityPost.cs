using SonAI.Core.Entities;

namespace SonAI.Entities.Concrete;

/// <summary>Modül 8: Çiftçi topluluk akışı paylaşımı.</summary>
public class CommunityPost : BaseEntity
{
    public int UserId { get; set; }
    public User? User { get; set; }
    public string? Crop { get; set; }
    public string? District { get; set; }
    public string Content { get; set; } = "";
    public string? PhotoUrl { get; set; }
    public List<CommunityReply> Replies { get; set; } = new();
}

public class CommunityReply : BaseEntity
{
    public int PostId { get; set; }
    public CommunityPost? Post { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public string Content { get; set; } = "";
    /// <summary>Mühendis yanıtları "Mühendis Onaylı" rozetiyle en üste sabitlenir.</summary>
    public bool IsEngineerApproved { get; set; }
}
