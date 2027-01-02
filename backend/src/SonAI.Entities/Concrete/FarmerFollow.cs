using SonAI.Core.Entities;
using SonAI.Entities.Enums;

namespace SonAI.Entities.Concrete;

/// <summary>Çiftçi → mühendis takip bağlantısı. Mühendis onaylayınca çiftçinin arazi, mahsul, reçete,
/// teşhis ve depo verilerini görür ve reçete yazabilir. Onaysız mühendis bu verilere erişemez.</summary>
public class FarmerFollow : BaseEntity, IAuditable
{
    public int FarmerId { get; set; }
    public User? Farmer { get; set; }
    public int EngineerId { get; set; }
    public User? Engineer { get; set; }
    public FollowStatus Status { get; set; } = FollowStatus.Bekliyor;
    public string? Note { get; set; }
    public DateTime? RespondedAt { get; set; }
}
