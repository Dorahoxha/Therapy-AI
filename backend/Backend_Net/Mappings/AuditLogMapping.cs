using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class AuditLogMapping : EntityTypeConfiguration<AuditLog>
    {
        public override void Configure(EntityTypeBuilder<AuditLog> builder)
        {
            base.Configure(builder);

            builder.ToTable("AuditLogs");

            builder.HasKey(a => a.Id);

            // User who performed the action (optional)
            builder.HasOne(a => a.User)
                   .WithMany()
                   .HasForeignKey(a => a.UserId)
                   .OnDelete(DeleteBehavior.SetNull);

            // Enum: ActionType
            builder.Property(a => a.ActionType)
                   .IsRequired();

            // Entity Name (optional, max length for performance)
            builder.Property(a => a.EntityName)
                   .HasMaxLength(200)
                   .IsRequired(false);

            // Old / New Value JSON fields
            builder.Property(a => a.OldValue)
                   .HasColumnType("nvarchar(max)")
                   .IsRequired(false);

            builder.Property(a => a.NewValue)
                   .HasColumnType("nvarchar(max)")
                   .IsRequired(false);

            // IP Address
            builder.Property(a => a.IpAddress)
                   .HasMaxLength(50)
                   .IsRequired(false);

            // Timestamp
            builder.Property(a => a.CreatedAt)
                   .HasDefaultValueSql("GETUTCDATE()")
                   .IsRequired();
        }
    }
}
