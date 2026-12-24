namespace Backend_Net.Entities
{
    public class Journal : BaseEntity
    {
      

        // Link to Patient (Identity user)
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }

        // Core journal data
        public string Title { get; set; } = null!;
        public string Content { get; set; } = null!;

        public string? MoodEmoji { get; set; }
        public string? Tags { get; set; }

        // Status
        public bool IsEdited { get; set; }
        public bool IsSharedWithPsychologist { get; set; }

        // Optional fields
        public DateTime? SharedAt { get; set; }
        public DateTime? Reminder { get; set; }

        // AI or NLP extraction result
        public string? ExtractedInsightfulness { get; set; }

        //// Timestamps
        //public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        //public DateTime? UpdatedAt { get; set; }

        public ICollection<JournalAttachment> Attachments { get; set; } = new List<JournalAttachment>();
    }
}
