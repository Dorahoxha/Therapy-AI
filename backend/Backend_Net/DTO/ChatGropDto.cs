namespace Backend_Net.DTO
{
    public class ChatGroupDto
    {
        public int Id { get; set; }
        public string Name { get; set; }

        public int ChatCount { get; set; }
        public int UnreadCount { get; set; }
    }

    public class CreateChatGroupDto
    {
        public string Name { get; set; } = string.Empty;
    }

    public class RenameChatGroupDto
    {
        public string Name { get; set; } = string.Empty;
    }


    public class AssignChatGroupDto
    {
        public int? GroupId { get; set; }
    }



}
