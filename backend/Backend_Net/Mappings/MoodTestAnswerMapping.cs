using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MoodTestAnswerMapping : EntityTypeConfiguration<MoodTestAnswer>
    {
        public override void Configure(EntityTypeBuilder<MoodTestAnswer> builder)
        {
            base.Configure(builder);

            builder.ToTable("MoodTestAnswers");

            // Primary key
            builder.HasKey(a => a.Id);

            // Patient relation (required)
            builder.HasOne(a => a.Patient)
                   .WithMany(p => p.MoodTestAnswers)
                   .HasForeignKey(a => a.PatientId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Question relation (required)
            builder.HasOne(a => a.MoodQuestion)
                   .WithMany(q => q.Answers)
                   .HasForeignKey(a => a.MoodQuestionId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Submission relation (optional for old rows)
            builder.HasOne(a => a.MoodTestResult)
                   .WithMany(r => r.Answers)
                   .HasForeignKey(a => a.MoodTestResultId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Selected option (optional)
            builder.HasOne(a => a.SelectedOption)
                   .WithMany()
                   .HasForeignKey(a => a.SelectedOptionId)
                   .OnDelete(DeleteBehavior.Restrict);

            // ResponseText and Feedback max length
            builder.Property(a => a.ResponseText)
                   .HasMaxLength(2000)
                   .IsRequired(false);

            builder.Property(a => a.Feedback)
                   .HasMaxLength(2000)
                   .IsRequired(false);

            // Score
            builder.Property(a => a.Score)
                   .IsRequired(false);

            // Timestamps
            builder.Property(a => a.SubmittedAt)
                   .IsRequired()
                   .HasDefaultValueSql("GETUTCDATE()");

            builder.Property(a => a.UpdatedAt)
                   .IsRequired(false);
        }
    }
}
