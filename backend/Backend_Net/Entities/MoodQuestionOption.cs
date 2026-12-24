namespace Backend_Net.Entities
{
    /// <summary>
    /// A selectable answer for a choice / scale question (e.g. an emoji, "Poor", "5").
    /// </summary>
    public class MoodQuestionOption
    {
        public int Id { get; set; }

        public int MoodQuestionId { get; set; }
        public MoodQuestion MoodQuestion { get; set; } = null!;

        public string Text { get; set; } = null!;

        // Numeric value used for scoring
        public int Value { get; set; }

        public int DisplayOrder { get; set; }
    }
}
