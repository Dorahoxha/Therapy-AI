using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class CriticalAlertConfiguration : EntityTypeConfiguration<CriticalAlert>
    {
        public override void Configure(EntityTypeBuilder<CriticalAlert> builder)
        {

            base.Configure(builder);
            builder.ToTable("CriticalAlerts");

            builder.HasKey(c => c.Id);

            // -------------------------------
            // Patient (optional)
            // -------------------------------
            builder
                .HasOne(c => c.Patient)
                .WithMany(p => p.CriticalAlerts)
                .HasForeignKey(c => c.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            // -------------------------------
            // ResolvedBy (optional)
            // -------------------------------
            builder
                .HasOne(c => c.ResolvedBy)
                .WithMany()
                .HasForeignKey(c => c.ResolvedById)
                .OnDelete(DeleteBehavior.Restrict);

            // -------------------------------
            // Property configurations
            // -------------------------------
            builder.Property(c => c.AlertTrigger)
                   .IsRequired();

            builder.Property(c => c.Severity)
                   .IsRequired();

            builder.Property(c => c.Description)
                   .HasMaxLength(500);

            builder.Property(c => c.Status)
                   .IsRequired()
                   .HasDefaultValue(AlertStatus.Active);

            builder.Property(c => c.CreatedAt)
                   .IsRequired();

            builder.Property(c => c.UpdatedAt)
                   .IsRequired(false);

            builder.Property(c => c.ResolvedAt)
                   .IsRequired(false);
        }
    }
}
