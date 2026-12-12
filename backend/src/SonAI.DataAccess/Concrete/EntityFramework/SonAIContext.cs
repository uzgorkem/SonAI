using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using SonAI.Core.Entities;
using SonAI.Entities.Concrete;

namespace SonAI.DataAccess.Concrete.EntityFramework;

public class SonAIContext : DbContext
{
    public SonAIContext(DbContextOptions<SonAIContext> options) : base(options) { }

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
