namespace Backend_Net.DTO
{
    // ---------- Template (read) ----------
    public class MoodOptionDto
    {
        public int Id { get; set; }
        public string Text { get; set; } = null!;
        public int Value { get; set; }
        public int DisplayOrder { get; set; }
    }

    public class MoodQuestionDto
    {
        public int Id { get; set; }
        public string QuestionText { get; set; } = null!;
        // "SingleChoice" | "MultipleChoice" | "Text" | "Scale"
        public string QuestionType { get; set; } = null!;
        public bool IsInverted { get; set; }
        public List<MoodOptionDto> Options { get; set; } = new();
    }

    public class MoodTemplateDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public List<MoodQuestionDto> Questions { get; set; } = new();
    }

    // ---------- Template (create / update) ----------
    public class MoodOptionUpsertDto
    {
        public string Text { get; set; } = null!;
        public int Value { get; set; }
        public int Order { get; set; }
    }

    public class MoodQuestionUpsertDto
    {
        public int Order { get; set; }
        public string Text { get; set; } = null!;
        public string QuestionType { get; set; } = "SingleChoice";
        public bool IsInverted { get; set; }
        public List<MoodOptionUpsertDto> Options { get; set; } = new();
    }

    public class MoodTemplateUpsertDto
    {
        public string Title { get; set; } = null!;
        public string? Description { get; set; }
        public bool SetActive { get; set; } = true;
        public List<MoodQuestionUpsertDto> Questions { get; set; } = new();
    }

    // ---------- Submit ----------
    public class MoodSubmitAnswerDto
    {
        public int MoodQuestionId { get; set; }
        public string? ResponseText { get; set; }
        public int? Score { get; set; }
    }

    public class MoodSubmitDto
    {
        public int TemplateId { get; set; }
        public DateTime? StartTimeUtc { get; set; }
        public int DurationSeconds { get; set; }
        public List<MoodSubmitAnswerDto> Answers { get; set; } = new();
    }

    public class MoodSubmitResponseDto
    {
        public int ResultId { get; set; }
        public int? Score { get; set; }
        public string? Feedback { get; set; }
    }

    public class MoodTodayStatusDto
    {
        public bool CanSubmit { get; set; }
        public int? TodayResultId { get; set; }
    }

    // ---------- Results ----------
    public class MoodLabelDto
    {
        public string Label { get; set; } = null!;
        public double Percentage { get; set; }
    }

    public class MoodResultAnswerDto
    {
        public int MoodQuestionId { get; set; }
        public string QuestionText { get; set; } = null!;
        public string? ResponseText { get; set; }
        public string? SelectedOptionText { get; set; }
        public int? Score { get; set; }
    }

    public class MoodResultDto
    {
        public int ResultId { get; set; }
        public int TemplateId { get; set; }
        public int? PatientId { get; set; }
        public DateTime StartTimeUtc { get; set; }
        public int DurationSeconds { get; set; }
        public int? Score { get; set; }
        public string? Feedback { get; set; }
        public List<MoodLabelDto> Labels { get; set; } = new();
        public List<MoodResultAnswerDto> Answers { get; set; } = new();
    }

    public class MoodHistoryItemDto
    {
        public int ResultId { get; set; }
        public DateTime StartTimeUtc { get; set; }
        public int DurationSeconds { get; set; }
        public int? Score { get; set; }
        public string? Feedback { get; set; }
        public List<MoodLabelDto> Labels { get; set; } = new();
    }
}
