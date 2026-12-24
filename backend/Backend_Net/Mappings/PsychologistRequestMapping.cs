using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class PsychologistRequestMapping : EntityTypeConfiguration<PsychologistRequest>
    {
        public override void Configure(EntityTypeBuilder<PsychologistRequest> builder)
        {
            base.Configure(builder);

            builder.ToTable("PsychologistRequests");

            // Primary key
            builder.HasKey(r => r.Id);

            // Patient relation
            builder.HasOne(r => r.Patient)
                   .WithMany(p => p.Requests)
                   .HasForeignKey(r => r.PatientId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Psychologist relation
            builder.HasOne(r => r.Psychologist)
                   .WithMany(ps => ps.Requests)
                   .HasForeignKey(r => r.PsychologistId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Reason
            builder.Property(r => r.Reason)
                   .HasMaxLength(1000)
                   .IsRequired(false);

            // Status
            builder.Property(r => r.Status)
                   .IsRequired()
                   .HasDefaultValue(RequestStatus.Active);

            // Created timestamp
            builder.Property(r => r.Created)
                   .IsRequired()
                   .HasDefaultValueSql("GETUTCDATE()");

            builder.Property(r => r.Updated)
                   .IsRequired(false);

            // Updated by info
            builder.Property(r => r.UpdatedBy)
                   .IsRequired(false);

            builder.HasOne(r => r.UpdatedByUser)
                   .WithMany()
                   .HasForeignKey(r => r.UpdatedById)
                   .OnDelete(DeleteBehavior.SetNull)
                   .IsRequired(false);
        }
    }
}
