using Backend_Net.Enums;

namespace Backend_Net.Entities
{
    public class MoodQuestion
    {
        public int Id { get; set; }

        public int? TemplateId { get; set; }
        public MoodTestTemplate? MoodTestTemplate { get; set; }

        public string QuestionText { get; set; } = null!;

        public QuestionType QuestionType { get; set; }

        // Position inside the template
        public int DisplayOrder { get; set; }

        // When true, a high option value means a worse mood (score is flipped)
        public bool IsInverted { get; set; }

        public DateTime AddedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public DateTime? RemovedAt { get; set; }

        public ICollection<MoodQuestionOption> Options { get; set; } = new List<MoodQuestionOption>();
        public ICollection<MoodTestAnswer> Answers { get; set; } = new List<MoodTestAnswer>();
    }
}
