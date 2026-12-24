using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class DayPlanMapping : EntityTypeConfiguration<DayPlan>
    {
        public override void Configure(EntityTypeBuilder<DayPlan> builder)
        {
            base.Configure(builder);

            builder.ToTable("DayPlans");
            builder.HasKey(e => e.Id);

            builder.HasOne(e => e.Patient)
                   .WithMany()
                   .HasForeignKey(e => e.PatientId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasIndex(e => new { e.PatientId, e.Date }).IsUnique();

            builder.Property(e => e.Intention).HasMaxLength(200);
            builder.Property(e => e.EveningNote).HasMaxLength(500);
            builder.Property(e => e.TasksJson).IsRequired();
        }
    }
}
