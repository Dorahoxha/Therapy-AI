using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MindfulnessExerciseMapping : EntityTypeConfiguration<MindfulnessExercise>
    {
        public override void Configure(EntityTypeBuilder<MindfulnessExercise> builder)
        {
            base.Configure(builder);
            builder.ToTable("MindfulnessExercises");

            builder.HasKey(e => e.Id);

            builder.Property(e => e.Title).IsRequired().HasMaxLength(200);
            builder.Property(e => e.Description).IsRequired().HasMaxLength(2000);
            builder.Property(e => e.MediaUrl).HasMaxLength(500);
            builder.Property(e => e.ThumbnailUrl).HasMaxLength(500);

            // SuggestedBy relationship (required)
            builder.HasOne(e => e.SuggestedBy)
                   .WithMany()
                   .HasForeignKey(e => e.SuggestedById)
                   .OnDelete(DeleteBehavior.Restrict);

            // LastUpdatedBy (optional)
            builder.HasOne(e => e.LastUpdatedBy)
                   .WithMany()
                   .HasForeignKey(e => e.LastUpdatedById)
                   .OnDelete(DeleteBehavior.Restrict);

            // DeletedBy (optional)
            builder.HasOne(e => e.DeletedBy)
                   .WithMany()
                   .HasForeignKey(e => e.DeletedById)
                   .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
