using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class NotificationMapping : EntityTypeConfiguration<Notification>
    {
        public override void Configure(EntityTypeBuilder<Notification> builder)
        {
            base.Configure(builder);

            builder.ToTable("Notifications");

            // Primary key
            builder.HasKey(n => n.Id);

            // User relation (polymorphic)
            builder.HasOne(n => n.User)
                   .WithMany(u => u.Notifications)
                   .HasForeignKey(n => n.UserId)
                   .OnDelete(DeleteBehavior.SetNull);

            // Title & Body
            builder.Property(n => n.Title)
                   .HasMaxLength(200)
                   .IsRequired(false);

            builder.Property(n => n.Body)
                   .HasMaxLength(2000)
                   .IsRequired(false);

            // Enum & read status
            builder.Property(n => n.NotificationType)
                   .IsRequired()
                   .HasDefaultValue(NotificationType.General);

            builder.Property(n => n.IsRead)
                   .IsRequired()
                   .HasDefaultValue(false);

            // Timestamps
            builder.Property(n => n.CreatedAt)
                   .IsRequired()
                   .HasDefaultValueSql("GETUTCDATE()");

            builder.Property(n => n.ReadAt)
                   .IsRequired(false);
        }
    }
}
