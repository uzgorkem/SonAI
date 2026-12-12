namespace SonAI.Core.Entities;

/// <summary>Veritabanı tablosuna karşılık gelen her sınıf bu arayüzü uygular.
/// DbContext, IEntity uygulayan tüm sınıfları otomatik olarak tabloya çevirir.</summary>
public interface IEntity
{
    int Id { get; set; }
}

/// <summary>Ortak alanlar: Id ve oluşturulma zamanı.</summary>
public abstract class BaseEntity : IEntity
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>DTO işaretleyici arayüzü.</summary>
public interface IDto { }
