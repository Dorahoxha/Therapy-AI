using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class JournalConfiguration : EntityTypeConfiguration<Journal>
    {
        public override void Configure(EntityTypeBuilder<Journal> builder)
        {
            base.Configure(builder);
            builder.ToTable("Journals");

            builder.HasKey(j => j.Id);

            // -------------------------------
            // Patient (optional)
            // -------------------------------
            builder
                .HasOne(j => j.Patient)
                .WithMany(p => p.Journals)
                .HasForeignKey(j => j.PatientId)
                .OnDelete(DeleteBehavior.SetNull);

            // -------------------------------
            // Required fields
            // -------------------------------
            builder.Property(j => j.Title)
                   .IsRequired()
                   .HasMaxLength(200);

            builder.Property(j => j.Content)
                   .IsRequired();

            // -------------------------------
            // Optional text fields
            // -------------------------------
            builder.Property(j => j.MoodEmoji)
                   .HasMaxLength(20);

            builder.Property(j => j.Tags)
                   .HasMaxLength(200);

            builder.Property(j => j.ExtractedInsightfulness)
                   .HasMaxLength(500);

            // -------------------------------
            // Status flags
            // -------------------------------
            builder.Property(j => j.IsEdited)
                   .IsRequired();

            builder.Property(j => j.IsSharedWithPsychologist)
                   .IsRequired();

            // -------------------------------
            // Optional dates
            // -------------------------------
            builder.Property(j => j.SharedAt)
                   .IsRequired(false);

            builder.Property(j => j.Reminder)
                   .IsRequired(false);

            // -------------------------------
            // Timestamps
            // -------------------------------
            builder.Property(j => j.CreatedAt)
                   .IsRequired();

            builder.Property(j => j.UpdatedAt)
                   .IsRequired(false);
        }
    }
}
