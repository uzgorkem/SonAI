using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using System.Text.Json;
using SonAI.Core.Entities;
using SonAI.Core.Utilities;
using SonAI.Entities.Concrete;

namespace SonAI.DataAccess.Concrete.EntityFramework;

public class SonAIContext : DbContext
{
    private readonly ICurrentUser? _currentUser;

    public SonAIContext(DbContextOptions<SonAIContext> options, ICurrentUser? currentUser = null) : base(options) => _currentUser = currentUser;

    protected override void ConfigureConventions(ModelConfigurationBuilder b) => b.Properties<decimal>().HavePrecision(14, 3);

    /// <summary>IAuditable entity'lerdeki her değişiklik AuditLog tablosuna yazılır (kim, ne zaman, hangi alan eski → yeni).</summary>
    public override async Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        var pending = ChangeTracker.Entries()
            .Where(e => e.Entity is IAuditable && e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .Select(e => (Entry: e, State: e.State, Changes: Describe(e)))
            .Where(x => x.State != EntityState.Modified || x.Changes.Count > 0)
            .ToList();

        var result = await base.SaveChangesAsync(ct);
        if (pending.Count == 0) return result;

        foreach (var (entry, state, changes) in pending)
            Set<AuditLog>().Add(new AuditLog
            {
                EntityName = entry.Metadata.ClrType.Name,
                EntityId = (int)(entry.Property("Id").CurrentValue ?? 0),
                Action = state switch { EntityState.Added => "Oluşturuldu", EntityState.Deleted => "Silindi", _ => "Güncellendi" },
                UserId = _currentUser?.Id is > 0 ? _currentUser.Id : null,
                UserName = _currentUser?.Name ?? "Sistem",
                Changes = JsonSerializer.Serialize(changes)
            });
        await base.SaveChangesAsync(ct);
        return result;
    }

    private static Dictionary<string, object?> Describe(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry e) => e.State switch
    {
        EntityState.Modified => e.Properties.Where(p => p.IsModified && !Equals(p.OriginalValue, p.CurrentValue))
            .ToDictionary(p => p.Metadata.Name, p => (object?)new { eski = p.OriginalValue?.ToString(), yeni = p.CurrentValue?.ToString() }),
        EntityState.Added => e.Properties.Where(p => !p.Metadata.IsPrimaryKey() && p.CurrentValue != null && p.Metadata.Name != "CreatedAt")
            .ToDictionary(p => p.Metadata.Name, p => (object?)p.CurrentValue?.ToString()),
        _ => new Dictionary<string, object?>()
    };

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // "Sök-tak": SonAI.Entities içindeki IEntity uygulayan her sınıf otomatik tablo olur.
        // Yeni entity eklemek için DbSet yazmaya gerek yok.
        var entityTypes = typeof(User).Assembly.GetTypes()
            .Where(t => typeof(IEntity).IsAssignableFrom(t) && t is { IsClass: true, IsAbstract: false });
        foreach (var type in entityTypes) modelBuilder.Entity(type);

        // Entity'ye özel ayarlar (IEntityTypeConfiguration) bu projeden otomatik yüklenir.
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(SonAIContext).Assembly);

        // Enum'lar veritabanında okunabilir metin olarak tutulur.
        foreach (var entity in modelBuilder.Model.GetEntityTypes())
        foreach (var prop in entity.GetProperties())
        {
            var t = Nullable.GetUnderlyingType(prop.ClrType) ?? prop.ClrType;
            if (t.IsEnum)
                prop.SetValueConverter((ValueConverter)Activator.CreateInstance(typeof(EnumToStringConverter<>).MakeGenericType(t), new object?[] { null })!);
        }

        // Silme davranışı: kullanıcı silinince alt kayıtlar zincirleme silinmesin (soru/yanıt ilişkileri).
        foreach (var fk in modelBuilder.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys())
                     .Where(fk => fk.PrincipalEntityType.ClrType == typeof(User)))
            fk.DeleteBehavior = DeleteBehavior.Restrict;
    }
}
