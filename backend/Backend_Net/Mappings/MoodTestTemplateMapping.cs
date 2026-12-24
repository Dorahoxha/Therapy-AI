using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MoodTestTemplateMapping : EntityTypeConfiguration<MoodTestTemplate>
    {
        public override void Configure(EntityTypeBuilder<MoodTestTemplate> builder)
        {
            base.Configure(builder);

            builder.ToTable("MoodTestTemplates");

            // Primary key
            builder.HasKey(t => t.Id);

            // Title & Description
            builder.Property(t => t.Title)
                   .HasMaxLength(200)
                   .IsRequired();

            builder.Property(t => t.Description)
                   .HasMaxLength(2000)
                   .IsRequired(false);

            // Timestamps
            builder.Property(t => t.CreatedAt)
                   .IsRequired()
                   .HasDefaultValueSql("GETUTCDATE()");

            builder.Property(t => t.UpdatedAt)
                   .IsRequired(false);

            builder.Property(t => t.RemovedAt)
                   .IsRequired(false);

            // IsActive
            builder.Property(t => t.IsActive)
                   .IsRequired();

            // RemovedBy relation (optional)
            builder.HasOne(t => t.RemovedBy)
                   .WithMany()
                   .HasForeignKey(t => t.RemovedById)
                   .OnDelete(DeleteBehavior.SetNull);

            // Questions (1 - many)
            builder.HasMany(t => t.Questions)
                   .WithOne(q => q.MoodTestTemplate)
                   .HasForeignKey(q => q.TemplateId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Results (1 - many)
            builder.HasMany(t => t.Results)
                   .WithOne(r => r.MoodTestTemplate)
                   .HasForeignKey(r => r.TemplateId)
                   .OnDelete(DeleteBehavior.Restrict);
        }
    }
}

