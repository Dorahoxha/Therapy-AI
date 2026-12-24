using Backend_Net.Enums;


namespace Backend_Net.Entities
{
    public class JournalAttachment : BaseEntity
    {
        //public int Id { get; set; }

        // Foreign key to Journal
        public int JournalId { get; set; }
        public Journal Journal { get; set; } = null!;

        // Attachment info
        public string? AttachmentUrl { get; set; } 
        public AttachmentType AttachmentType { get; set; }  // Could later be enum: Image, Audio, Video, PDF

    
    }
}
