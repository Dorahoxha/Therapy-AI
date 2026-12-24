namespace Backend_Net.Entities
{
    public class ChatGroup
    {
        public int Id { get; set; }

        // Owner (psychologist)
        public int PsychologistId { get; set; }
        public Psychologist Psychologist { get; set; }

        public string Name { get; set; }

        public DateTime CreatedAt { get; set; }

        // Navigation
        public ICollection<ChatSession> ChatSessions { get; set; } = new List<ChatSession>();
    }
}
