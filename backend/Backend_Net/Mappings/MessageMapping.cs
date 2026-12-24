using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MessageConfiguration : EntityTypeConfiguration<Message>
    {
        public override void Configure(EntityTypeBuilder<Message> builder)
        {

            base.Configure(builder);

            builder.ToTable("Messages");

            builder.HasKey(m => m.Id);

            // ChatSession (1 - many)
            builder.HasOne(m => m.ChatSession)
                   .WithMany(s => s.Messages)
                   .HasForeignKey(m => m.ChatSessionId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Sender relation
            builder.HasOne(m => m.Sender)
                   .WithMany()
                   .HasForeignKey(m => m.SenderId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Receiver relation
            builder.HasOne(m => m.Receiver)
                   .WithMany()
                   .HasForeignKey(m => m.ReceiverId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Threading: parent → replies
            builder.HasOne(m => m.ParentMessage)
                   .WithMany(m => m.Replies)
                   .HasForeignKey(m => m.ParentMessageId)
                   .OnDelete(DeleteBehavior.Restrict);

            // Optional properties
            builder.Property(m => m.Content)
                   .HasMaxLength(2000);

            builder.Property(m => m.AttachmentUrl)
                   .HasMaxLength(500);
        }
    }
}
