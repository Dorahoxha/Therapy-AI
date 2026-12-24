namespace Backend_Net.DTO
{
    public class JournalListItemDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = "";
        public string Preview { get; set; } = "";      // first ~160 characters of the text
        public string? MoodEmoji { get; set; }
        public List<string> Tags { get; set; } = new();
        public bool IsShared { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class JournalEntryDto : JournalListItemDto
    {
        public string Content { get; set; } = "";
        public DateTime? SharedAt { get; set; }
    }

    public class SaveJournalRequest
    {
        public string? Title { get; set; }
        public string Content { get; set; } = "";
        public string? MoodEmoji { get; set; }
        public List<string> Tags { get; set; } = new();
        public bool IsShared { get; set; }
    }
}
