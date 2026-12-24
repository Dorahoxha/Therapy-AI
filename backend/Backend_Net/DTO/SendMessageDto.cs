using Backend_Net.Entities;
using Backend_Net.Enums;
using System.Threading;

//namespace Backend_Net.DTO
//{
//    public class SendMessageDto
//    {
//        public int ReceiverId { get; set; }
//        public string? Text { get; set; }
//        public int SenderId { get; set; }
//        public int ParentMessageId { get; set; }
//        public string? Content { get; set; }

//        public string? AttachmentUrl { get; set; }
//        //public MessageType MessageType { get; set; }  // should be later added ino the enum
//        public string? MessageType { get; set; } = "text";
//        public int ChatSessionId { get; set; }
//    }
//}

namespace Backend_Net.DTO
{
    public class SendMessageDto
    {
        public int ChatSessionId { get; set; }
        public int ReceiverId { get; set; }

        public int? ParentMessageId { get; set; }

        // Frontend sends "text" → will map to Content
        public string? Content { get; set; }

        public string? MessageType { get; set; } = "text";

        public string? AttachmentUrl { get; set; }
    }
}
