using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class JournalAttachmentConfiguration : EntityTypeConfiguration<JournalAttachment>
    {
        public override void Configure(EntityTypeBuilder<JournalAttachment> builder)
        {

            base.Configure(builder);

            builder.ToTable("JournalAttachments");

            builder.HasKey(a => a.Id);

            // -------------------------------
            // Relationship: Journal (1) → Attachments (many)
            // -------------------------------
            builder
                .HasOne(a => a.Journal)
                .WithMany(j => j.Attachments)
                .HasForeignKey(a => a.JournalId)
                .OnDelete(DeleteBehavior.Cascade);  // Delete attachments when journal is deleted

            // -------------------------------
            // Properties
            // -------------------------------
            builder.Property(a => a.AttachmentUrl)
                   .HasMaxLength(500);

            builder.Property(a => a.AttachmentType)
                   .IsRequired();

            // timestamps
            builder.Property(a => a.CreatedAt)
                   .IsRequired();

            builder.Property(a => a.UpdatedAt)
                   .IsRequired();
        }
    }
}
