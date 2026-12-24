using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class ChatSessionMapping : EntityTypeConfiguration<ChatSession>
    {
        public override void Configure(EntityTypeBuilder<ChatSession> builder)
        {
            base.Configure(builder);

            builder.ToTable("ChatSessions");

            builder.HasKey(c => c.Id);

            // Patient (required)
            builder.HasOne(c => c.Patient)
                   .WithMany(p => p.ChatSessions)
                   .HasForeignKey(c => c.PatientId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Psychologist (required)
            builder.HasOne(c => c.Psychologist)
                   .WithMany(p => p.ChatSessions)
                   .HasForeignKey(c => c.PsychologistId)
                   .OnDelete(DeleteBehavior.Restrict);

            // SessionType (enum)
            builder.Property(c => c.SessionType)
                   .IsRequired();

            // Chat Status enum
            builder.Property(c => c.Status)
                   .IsRequired();

            // CreatedAt
            builder.Property(c => c.CreatedAt)
                   .HasDefaultValueSql("GETUTCDATE()")
                   .IsRequired();

            // ClosedAt (nullable)
            builder.Property(c => c.ClosedAt)
                   .IsRequired(false);

            // ChatGroup (optional)
            builder.HasOne(c => c.ChatGroup)
                   .WithMany(g => g.ChatSessions)
                   .HasForeignKey(c => c.ChatGroupId)
                   .OnDelete(DeleteBehavior.Restrict);

        }
    }
}
