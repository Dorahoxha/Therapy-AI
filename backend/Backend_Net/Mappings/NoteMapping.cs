using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class NoteMapping : EntityTypeConfiguration<Note>
    {
        public override void Configure(EntityTypeBuilder<Note> builder)
        {
            base.Configure(builder);

            builder.ToTable("Notes");

            // Primary key
            builder.HasKey(n => n.Id);

            // Foreign keys (optional)
            builder.HasOne(n => n.Patient)
                   .WithMany(p => p.Notes)
                   .HasForeignKey(n => n.PatientId)
                   .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(n => n.Psychologist)
                   .WithMany(ps => ps.Notes)
                   .HasForeignKey(n => n.PsychologistId)
                   .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(n => n.Appointment)
                   .WithMany(a => a.Notes)
                   .HasForeignKey(n => n.AppointmentId)
                   .OnDelete(DeleteBehavior.Restrict);

            // NoteText length
            builder.Property(n => n.NoteText)
                   .HasMaxLength(2000)
                   .IsRequired(false);

            // Timestamps
            builder.Property(n => n.CreatedAt)
                   .IsRequired()
                   .HasDefaultValueSql("GETUTCDATE()");

            builder.Property(n => n.UpdatedAt)
                   .IsRequired(false);

            // Locking
            builder.Property(n => n.IsLocked)
                   .IsRequired()
                   .HasDefaultValue(false);
        }
    }
}
