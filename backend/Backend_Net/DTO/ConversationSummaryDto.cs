namespace Backend_Net.DTO
{
    public class ConversationSummaryDto
    {
        public int ChatSessionId { get; set; }

        public int PatientId { get; set; }
        public int PatientUserId { get; set; }   // new because signal Uses AspNetUser

        public string PatientName { get; set; } = null!;
        public string? PatientAvatarUrl { get; set; }

        public string LastMessage { get; set; } = null!;
        public DateTime LastMessageTime { get; set; }

        public int UnreadCount { get; set; }


        public int? ChatGroupId { get; set; }
        public string ChatGroupName { get; set; }
    }

}
