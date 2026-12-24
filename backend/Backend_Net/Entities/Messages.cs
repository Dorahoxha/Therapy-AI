using Backend_Net.Enums;

namespace Backend_Net.Entities
{
    public class Message
    {
        public int Id { get; set; }

        // Chat session link
        public int ChatSessionId { get; set; }
        public ChatSession ChatSession { get; set; } = null!;

        // Sender
        public int? SenderId { get; set; }
        public ApplicationUser? Sender { get; set; } = null!;

        // Receiver
        public int? ReceiverId { get; set; }
        public ApplicationUser? Receiver { get; set; } = null!;

        // Threading     , later for history now just a search .
        public int? ParentMessageId { get; set; }
        public Message? ParentMessage { get; set; }
        public ICollection<Message> Replies { get; set; } = new List<Message>();

        // Message content
        public string Content { get; set; }
        public MessageType MessageType { get; set; }  //should be made like this to be able from sessiontype from Enums
        //public string? MessageType { get; set; }


        public bool IsFromAI {get;set; }

        // Metadata
        public DateTime SentAt { get; set; } = DateTime.UtcNow;
        public bool IsRead { get; set; }

        // Attachments
        public string? AttachmentUrl { get; set; }
    }
}
