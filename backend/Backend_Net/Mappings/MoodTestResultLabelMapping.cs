using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MoodTestResultLabelMapping : EntityTypeConfiguration<MoodTestResultLabel>
    {
        public override void Configure(EntityTypeBuilder<MoodTestResultLabel> builder)
        {
            base.Configure(builder);

            builder.ToTable("MoodTestResultLabels");

            // Primary key
            builder.HasKey(l => l.Id);

            // MoodTestResult relation (required)
            builder.HasOne(l => l.MoodTestResult)
                   .WithMany(r => r.Labels)
                   .HasForeignKey(l => l.MoodTestResultId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Label max length
            builder.Property(l => l.Label)
                   .HasMaxLength(100)
                   .IsRequired();

            // Percentage
            builder.Property(l => l.Percentage)
                   .IsRequired();
        }
    }
}
