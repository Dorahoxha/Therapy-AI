using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MindfulSessionMapping : EntityTypeConfiguration<MindfulSession>
    {
        public override void Configure(EntityTypeBuilder<MindfulSession> builder)
        {
            base.Configure(builder);

            builder.ToTable("MindfulSessions");

            builder.HasKey(e => e.Id);

            // Relationships
            builder.HasOne(e => e.Patient)
                   .WithMany()
                   .HasForeignKey(e => e.PatientId)
                   .OnDelete(DeleteBehavior.SetNull);

            builder.HasOne(e => e.Exercise)
                   .WithMany()
                   .HasForeignKey(e => e.ExerciseId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.Property(e => e.UserFeedback).HasMaxLength(2000);
        }
    }
}
