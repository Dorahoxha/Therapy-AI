using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class AppointmentMapping : EntityTypeConfiguration<Appointment>
    {
        public override void Configure(EntityTypeBuilder<Appointment> builder)
        {
            base.Configure(builder); // calls PostConfigure if any

            // Primary key
            builder.HasKey(a => a.Id);

            // Table name (optional, by convention it's "Appointments")
            builder.ToTable("Appointments");

            // Patient relationship
            builder.HasOne(a => a.Patient)
                   .WithMany() // You could also have Patient.Appointments if you define a collection
                   .HasForeignKey(a => a.PatientId)
                   .OnDelete(DeleteBehavior.Restrict); // Prevent accidental deletion of users

            // Psychologist relationship
            builder.HasOne(a => a.Psychologist)
                   .WithMany() // Same here
                   .HasForeignKey(a => a.PsychologistId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Notes relationship
            builder.HasMany(a => a.Notes)
                   .WithOne(n => n.Appointment)
                   .HasForeignKey(n => n.AppointmentId)
                   .OnDelete(DeleteBehavior.Cascade); // Delete notes if appointment deleted

            // Status default
            builder.Property(a => a.Status)
                   .HasDefaultValue(AppointmentStatus.Scheduled)
                   .IsRequired();

            // Timing
            builder.Property(a => a.StartTime)
                   .IsRequired();

            builder.Property(a => a.EndTime)
                   .IsRequired(false);

            // Cancellation reason
            builder.Property(a => a.CancellationReason)
                   .HasMaxLength(500)
                   .IsRequired(false);

            // Audit fields
            builder.Property(a => a.CreatedAt)
                   .HasDefaultValueSql("GETUTCDATE()")
                   .IsRequired();

            builder.Property(a => a.UpdatedAt)
                   .IsRequired(false);
        }
    }
}
