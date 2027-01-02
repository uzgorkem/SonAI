using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SonAI.Entities.Concrete;

namespace SonAI.DataAccess.Concrete.EntityFramework;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> b)
    {
        b.HasIndex(x => x.Email).IsUnique().HasFilter("\"Email\" IS NOT NULL");
        b.HasIndex(x => x.Phone).IsUnique().HasFilter("\"Phone\" IS NOT NULL");
        b.HasIndex(x => x.NationalId).IsUnique().HasFilter("\"NationalId\" IS NOT NULL");
        b.Property(x => x.FirstName).HasMaxLength(60).IsRequired();
        b.Property(x => x.Language).HasMaxLength(5).HasDefaultValue("tr");
        b.Property(x => x.LastName).HasMaxLength(60).IsRequired();
        b.Property(x => x.FullName).HasMaxLength(120).IsRequired();
        b.Property(x => x.Email).HasMaxLength(160);
        b.Property(x => x.Phone).HasMaxLength(11);
        b.Property(x => x.NationalId).HasMaxLength(11);
        b.Property(x => x.CompanyName).HasMaxLength(150);
    }
}

public class FieldConfiguration : IEntityTypeConfiguration<Field>
{
    public void Configure(EntityTypeBuilder<Field> b)
    {
        b.Property(x => x.Name).HasMaxLength(120).IsRequired();
        b.Property(x => x.Crop).HasMaxLength(60).IsRequired();
        b.Property(x => x.AreaDecare).HasPrecision(10, 2);
        b.HasOne(x => x.User).WithMany(u => u.Fields).HasForeignKey(x => x.UserId);
        b.HasMany(x => x.Activities).WithOne(a => a.Field).HasForeignKey(a => a.FieldId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Crops).WithOne(c => c.Field).HasForeignKey(c => c.FieldId).OnDelete(DeleteBehavior.Cascade);
        b.Property(x => x.BoundaryJson).HasColumnType("jsonb");
        b.Property(x => x.City).HasMaxLength(40);
        b.Property(x => x.District).HasMaxLength(60);
        b.Property(x => x.Village).HasMaxLength(160);
    }
}

public class FieldCropConfiguration : IEntityTypeConfiguration<FieldCrop>
{
    public void Configure(EntityTypeBuilder<FieldCrop> b)
    {
        b.Property(x => x.Name).HasMaxLength(60).IsRequired();
        b.Property(x => x.Variety).HasMaxLength(80);
        b.HasIndex(x => new { x.FieldId, x.PlantingDate });
    }
}

public class ActiveIngredientConfiguration : IEntityTypeConfiguration<ActiveIngredient>
{
    public void Configure(EntityTypeBuilder<ActiveIngredient> b)
    {
        b.Property(x => x.Name).HasMaxLength(120).IsRequired();
        b.HasIndex(x => x.Name).IsUnique();
        b.Property(x => x.ModeOfActionGroup).HasMaxLength(40);
    }
}

public class ProductIngredientConfiguration : IEntityTypeConfiguration<ProductIngredient>
{
    public void Configure(EntityTypeBuilder<ProductIngredient> b)
    {
        b.HasOne(x => x.ActiveIngredient).WithMany().HasForeignKey(x => x.ActiveIngredientId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(x => new { x.ProductId, x.ActiveIngredientId }).IsUnique();
        b.Property(x => x.Unit).HasMaxLength(10);
    }
}

public class QuestionConfiguration : IEntityTypeConfiguration<Question>
{
    public void Configure(EntityTypeBuilder<Question> b)
    {
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId);
        b.HasOne(x => x.AnsweredBy).WithMany().HasForeignKey(x => x.AnsweredById);
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.SetNull);
        b.HasOne(x => x.AiAnalysis).WithMany().HasForeignKey(x => x.AiAnalysisId).OnDelete(DeleteBehavior.SetNull);
    }
}

public class AiAnalysisConfiguration : IEntityTypeConfiguration<AiAnalysis>
{
    public void Configure(EntityTypeBuilder<AiAnalysis> b)
    {
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.SetNull);
        b.Property(x => x.ResultJson).HasColumnType("jsonb");
    }
}

public class CommunityPostConfiguration : IEntityTypeConfiguration<CommunityPost>
{
    public void Configure(EntityTypeBuilder<CommunityPost> b)
    {
        b.HasMany(x => x.Replies).WithOne(r => r.Post).HasForeignKey(r => r.PostId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class PrescriptionConfiguration : IEntityTypeConfiguration<Prescription>
{
    public void Configure(EntityTypeBuilder<Prescription> b)
    {
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.CreatedBy).WithMany().HasForeignKey(x => x.CreatedById);
        b.HasOne(x => x.ApprovedBy).WithMany().HasForeignKey(x => x.ApprovedById);
        b.HasMany(x => x.Items).WithOne(i => i.Prescription).HasForeignKey(i => i.PrescriptionId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Applications).WithOne(a => a.Prescription).HasForeignKey(a => a.PrescriptionId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => x.Status);
    }
}

public class PrescriptionApplicationConfiguration : IEntityTypeConfiguration<PrescriptionApplication>
{
    public void Configure(EntityTypeBuilder<PrescriptionApplication> b)
    {
        b.HasOne(x => x.AppliedBy).WithMany().HasForeignKey(x => x.AppliedById);
        b.HasMany(x => x.Items).WithOne(i => i.Application).HasForeignKey(i => i.ApplicationId).OnDelete(DeleteBehavior.Cascade);
        b.Property(x => x.FlagsJson).HasColumnType("jsonb");
    }
}

public class PrescriptionTemplateConfiguration : IEntityTypeConfiguration<PrescriptionTemplate>
{
    public void Configure(EntityTypeBuilder<PrescriptionTemplate> b) =>
        b.HasMany(x => x.Items).WithOne(i => i.Template).HasForeignKey(i => i.TemplateId).OnDelete(DeleteBehavior.Cascade);
}

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> b)
    {
        b.Property(x => x.Name).HasMaxLength(150).IsRequired();
        b.HasMany(x => x.Registrations).WithOne(r => r.Product).HasForeignKey(r => r.ProductId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Ingredients).WithOne(i => i.Product).HasForeignKey(i => i.ProductId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> b)
    {
        b.Property(x => x.Changes).HasColumnType("jsonb");
        b.HasIndex(x => new { x.EntityName, x.EntityId });
    }
}

public class ConversationConfiguration : IEntityTypeConfiguration<Conversation>
{
    public void Configure(EntityTypeBuilder<Conversation> b)
    {
        b.HasOne(x => x.Farmer).WithMany().HasForeignKey(x => x.FarmerId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Engineer).WithMany().HasForeignKey(x => x.EngineerId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(x => new { x.FarmerId, x.EngineerId }).IsUnique();
        b.HasIndex(x => x.EngineerId);
        b.Property(x => x.LastMessagePreview).HasMaxLength(140);
        b.HasMany(x => x.Messages).WithOne(m => m.Conversation).HasForeignKey(m => m.ConversationId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class ChatMessageConfiguration : IEntityTypeConfiguration<ChatMessage>
{
    public void Configure(EntityTypeBuilder<ChatMessage> b)
    {
        b.Property(x => x.Text).HasMaxLength(2000);
        b.HasOne(x => x.Sender).WithMany().HasForeignKey(x => x.SenderId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(x => new { x.ConversationId, x.Id });
        b.HasIndex(x => new { x.ConversationId, x.ReadAt });
    }
}

public class GeoPlaceConfiguration : IEntityTypeConfiguration<GeoPlace>
{
    public void Configure(EntityTypeBuilder<GeoPlace> b)
    {
        b.Property(x => x.Key).HasMaxLength(300).IsRequired();
        b.HasIndex(x => x.Key).IsUnique();
        b.Property(x => x.Source).HasMaxLength(20);
    }
}

public class FarmerFollowConfiguration : IEntityTypeConfiguration<FarmerFollow>
{
    public void Configure(EntityTypeBuilder<FarmerFollow> b)
    {
        b.HasOne(x => x.Farmer).WithMany().HasForeignKey(x => x.FarmerId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Engineer).WithMany().HasForeignKey(x => x.EngineerId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.FarmerId, x.EngineerId }).IsUnique();
        b.HasIndex(x => new { x.EngineerId, x.Status });
        b.Property(x => x.Note).HasMaxLength(300);
    }
}

public class ForumCategoryConfiguration : IEntityTypeConfiguration<ForumCategory>
{
    public void Configure(EntityTypeBuilder<ForumCategory> b)
    {
        b.Property(x => x.Name).HasMaxLength(60).IsRequired();
        b.HasIndex(x => x.Name).IsUnique();
        b.Property(x => x.Description).HasMaxLength(200);
        b.Property(x => x.Icon).HasMaxLength(20);
        b.HasMany(x => x.Topics).WithOne(t => t.Category).HasForeignKey(t => t.CategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class ForumTopicConfiguration : IEntityTypeConfiguration<ForumTopic>
{
    public void Configure(EntityTypeBuilder<ForumTopic> b)
    {
        b.Property(x => x.Title).HasMaxLength(150).IsRequired();
        b.Property(x => x.Body).HasMaxLength(5000).IsRequired();
        b.Property(x => x.Crop).HasMaxLength(60);
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.Replies).WithOne(r => r.Topic).HasForeignKey(r => r.TopicId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.CategoryId, x.IsPinned, x.LastActivityAt });
    }
}

public class ForumReplyConfiguration : IEntityTypeConfiguration<ForumReply>
{
    public void Configure(EntityTypeBuilder<ForumReply> b)
    {
        b.Property(x => x.Body).HasMaxLength(3000).IsRequired();
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(x => new { x.TopicId, x.Id });
    }
}

public class FieldSatelliteObservationConfiguration : IEntityTypeConfiguration<FieldSatelliteObservation>
{
    public void Configure(EntityTypeBuilder<FieldSatelliteObservation> b)
    {
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.FieldId, x.Date }).IsUnique();
    }
}

public class FieldSatelliteSceneConfiguration : IEntityTypeConfiguration<FieldSatelliteScene>
{
    public void Configure(EntityTypeBuilder<FieldSatelliteScene> b)
    {
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => new { x.FieldId, x.Date }).IsUnique();
    }
}

public class FieldSatelliteStateConfiguration : IEntityTypeConfiguration<FieldSatelliteState>
{
    public void Configure(EntityTypeBuilder<FieldSatelliteState> b)
    {
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(x => x.FieldId).IsUnique();
        b.Property(x => x.LastError).HasMaxLength(500);
    }
}

public class ReminderConfiguration : IEntityTypeConfiguration<Reminder>
{
    public void Configure(EntityTypeBuilder<Reminder> b)
    {
        b.Property(x => x.Title).HasMaxLength(150).IsRequired();
        b.Property(x => x.Note).HasMaxLength(1000);
        b.HasIndex(x => new { x.UserId, x.Date });
        // Arazi silinince hatırlatıcı kalır, araziyle bağı kopar.
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.SetNull);
    }
}

public class SupportProgramConfiguration : IEntityTypeConfiguration<SupportProgram>
{
    public void Configure(EntityTypeBuilder<SupportProgram> b)
    {
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.Property(x => x.Institution).HasMaxLength(150);
        b.Property(x => x.Summary).HasMaxLength(2000);
        b.Property(x => x.Amount).HasMaxLength(200);
        b.Property(x => x.DateNote).HasMaxLength(300);
        b.Property(x => x.Crops).HasMaxLength(1000);
        b.Property(x => x.Provinces).HasMaxLength(1000);
        b.Property(x => x.HowToApply).HasMaxLength(3000);
        b.Property(x => x.Url).HasMaxLength(500);
        b.Property(x => x.Source).HasMaxLength(500);
    }
}

public class FarmProfileConfiguration : IEntityTypeConfiguration<FarmProfile>
{
    public void Configure(EntityTypeBuilder<FarmProfile> b)
    {
        b.HasIndex(x => x.UserId).IsUnique();
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class InsurancePolicyConfiguration : IEntityTypeConfiguration<InsurancePolicy>
{
    public void Configure(EntityTypeBuilder<InsurancePolicy> b)
    {
        b.Property(x => x.PolicyNo).HasMaxLength(60);
        b.Property(x => x.Company).HasMaxLength(120);
        b.Property(x => x.Crop).HasMaxLength(60);
        b.Property(x => x.Coverage).HasMaxLength(300);
        b.Property(x => x.Note).HasMaxLength(1000);
        b.HasIndex(x => x.UserId);
        b.HasOne(x => x.Field).WithMany().HasForeignKey(x => x.FieldId).OnDelete(DeleteBehavior.SetNull);
    }
}

public class PushDeviceConfiguration : IEntityTypeConfiguration<PushDevice>
{
    public void Configure(EntityTypeBuilder<PushDevice> b)
    {
        b.Property(x => x.Endpoint).HasMaxLength(1000).IsRequired();
        b.HasIndex(x => x.Endpoint).IsUnique();
        b.Property(x => x.P256dh).HasMaxLength(200);
        b.Property(x => x.Auth).HasMaxLength(100);
        b.Property(x => x.UserAgent).HasMaxLength(300);
        b.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class NotificationLogConfiguration : IEntityTypeConfiguration<NotificationLog>
{
    public void Configure(EntityTypeBuilder<NotificationLog> b)
    {
        b.Property(x => x.Key).HasMaxLength(200).IsRequired();
        b.HasIndex(x => new { x.UserId, x.Key }).IsUnique();
    }
}

public class SystemSettingConfiguration : IEntityTypeConfiguration<SystemSetting>
{
    public void Configure(EntityTypeBuilder<SystemSetting> b)
    {
        b.Property(x => x.Key).HasMaxLength(100).IsRequired();
        b.HasIndex(x => x.Key).IsUnique();
    }
}
