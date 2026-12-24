using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class ChatGroupMapping : EntityTypeConfiguration<ChatGroup>
    {
        public override void Configure(EntityTypeBuilder<ChatGroup> builder)
        {
            base.Configure(builder);

            builder.ToTable("ChatGroups");

            builder.HasKey(g => g.Id);

            // Name
            builder.Property(g => g.Name)
                   .HasMaxLength(100)
                   .IsRequired();

            // Owner (Psychologist)
            builder.HasOne(g => g.Psychologist)
                   .WithMany(p => p.ChatGroups)
                   .HasForeignKey(g => g.PsychologistId)
                   .OnDelete(DeleteBehavior.Cascade);

            // CreatedAt
            builder.Property(g => g.CreatedAt)
                   .HasDefaultValueSql("GETUTCDATE()")
                   .IsRequired();
        }
    }
}
