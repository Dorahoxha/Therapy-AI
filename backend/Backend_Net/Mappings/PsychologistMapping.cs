using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class PsychologistMapping : EntityTypeConfiguration<Psychologist>
    {
        public override void Configure(EntityTypeBuilder<Psychologist> builder)
        {
            base.Configure(builder);

            builder.ToTable("Psychologists");

            // Primary key
            builder.HasKey(p => p.PsychologistId);

            // User relation
            builder.HasOne(p => p.User)
                   .WithOne()
                   .HasForeignKey<Psychologist>(p => p.UserId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Bio
            builder.Property(p => p.Bio)
                   .HasMaxLength(2000)
                   .IsRequired();

            // Availability
            builder.Property(p => p.IsAvailable)
                   .IsRequired()
                   .HasDefaultValue(true);

            // TimeOnly columns
            builder.Property(p => p.StartHour)
                   .IsRequired();

            builder.Property(p => p.EndHour)
                   .IsRequired();

            // Optional work days
            builder.Property(p => p.AvailableFromDay)
                   .IsRequired(false);

            builder.Property(p => p.AvailableToDay)
                   .IsRequired(false);

            // Relations

            builder.HasMany(p => p.Appointments)
                   .WithOne(a => a.Psychologist)
                   .HasForeignKey(a => a.PsychologistId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasMany(p => p.Notes)
                   .WithOne(n => n.Psychologist)
                   .HasForeignKey(n => n.PsychologistId)
                   .OnDelete(DeleteBehavior.SetNull);

            builder.HasMany(p => p.Requests)
                   .WithOne(r => r.Psychologist)
                   .HasForeignKey(r => r.PsychologistId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasMany(p => p.ChatSessions)
                   .WithOne(c => c.Psychologist)
                   .HasForeignKey(c => c.PsychologistId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasMany(p => p.ChatGroups)
           .WithOne(g => g.Psychologist)
           .HasForeignKey(g => g.PsychologistId)
           .OnDelete(DeleteBehavior.Cascade);

        }
    }
}
