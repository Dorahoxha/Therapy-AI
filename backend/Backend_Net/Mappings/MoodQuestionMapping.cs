using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MoodQuestionMapping : EntityTypeConfiguration<MoodQuestion>
    {
        public override void Configure(EntityTypeBuilder<MoodQuestion> builder)
        {
            base.Configure(builder);

            builder.ToTable("MoodQuestions");

            builder.HasKey(mq => mq.Id);

            // Template relation (optional)
            builder.HasOne(mq => mq.MoodTestTemplate)
                   .WithMany(mt => mt.Questions)
                   .HasForeignKey(mq => mq.TemplateId)
                   .OnDelete(DeleteBehavior.SetNull);

            // QuestionText
            builder.Property(mq => mq.QuestionText)
                   .IsRequired()
                   .HasMaxLength(1000); // adjust length if needed

            // QuestionType (enum)
            builder.Property(mq => mq.QuestionType)
                   .IsRequired();

            builder.Property(mq => mq.DisplayOrder).IsRequired();
            builder.Property(mq => mq.IsInverted).IsRequired();

            // Options (1 - many)
            builder.HasMany(mq => mq.Options)
                   .WithOne(o => o.MoodQuestion)
                   .HasForeignKey(o => o.MoodQuestionId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Dates
            builder.Property(mq => mq.AddedAt)
                   .IsRequired();

            builder.Property(mq => mq.UpdatedAt)
                   .IsRequired(false);

            builder.Property(mq => mq.RemovedAt)
                   .IsRequired(false);

            // Answers (1 - many)
            builder.HasMany(mq => mq.Answers)
                   .WithOne(a => a.MoodQuestion)
                   .HasForeignKey(a => a.MoodQuestionId)
                   .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
