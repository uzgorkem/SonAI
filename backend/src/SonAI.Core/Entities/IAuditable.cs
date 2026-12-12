namespace SonAI.Core.Entities;

/// <summary>Bu arayüzü uygulayan entity'lerin her ekleme/güncelleme/silme işlemi
/// DbContext tarafından otomatik olarak denetim kaydına (AuditLog) yazılır.</summary>
public interface IAuditable { }
