using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MoodTestResultMapping : EntityTypeConfiguration<MoodTestResult>
    {
        public override void Configure(EntityTypeBuilder<MoodTestResult> builder)
        {
            base.Configure(builder);

            builder.ToTable("MoodTestResults");

            // Primary key
            builder.HasKey(r => r.Id);

            // Patient relation (optional)
            builder.HasOne(r => r.Patient)
                   .WithMany(p => p.MoodTestResults)
                   .HasForeignKey(r => r.PatientId)
                   .OnDelete(DeleteBehavior.SetNull);

            // Template relation (required)
            builder.HasOne(r => r.MoodTestTemplate)
                   .WithMany(t => t.Results)
                   .HasForeignKey(r => r.TemplateId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Feedback max length
            builder.Property(r => r.Feedback)
                   .HasMaxLength(2000)
                   .IsRequired(false);

            // Timing
            builder.Property(r => r.StartTime)
                   .IsRequired()
                   .HasDefaultValueSql("GETUTCDATE()");

            builder.Property(r => r.Duration)
                   .IsRequired();

            // Labels (1 - many)
            builder.HasMany(r => r.Labels)
                   .WithOne(l => l.MoodTestResult)
                   .HasForeignKey(l => l.MoodTestResultId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Score
            builder.Property(r => r.Score)
                   .IsRequired(false);
        }
    }
}
