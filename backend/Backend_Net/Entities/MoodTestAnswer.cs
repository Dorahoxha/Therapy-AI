using System;

namespace Backend_Net.Entities
{
    public class MoodTestAnswer
    {
        // Primary key
        public int Id { get; set; }

        // Patient relation (required)
        public int PatientId { get; set; }
        public Patient Patient { get; set; } = null!;

        // Submission (result) this answer belongs to
        public int? MoodTestResultId { get; set; }
        public MoodTestResult? MoodTestResult { get; set; }

        // Question relation (required)
        public int MoodQuestionId { get; set; }
        public MoodQuestion MoodQuestion { get; set; } = null!;

        // Option the patient picked (choice / scale questions)
        public int? SelectedOptionId { get; set; }
        public MoodQuestionOption? SelectedOption { get; set; }

        // User response
        public string? ResponseText { get; set; }
        public string? Feedback { get; set; }
        public int? Score { get; set; } // numeric score if applicable

        // Timestamps
        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
    }
}
