using System;
using System.Collections.Generic;

namespace Backend_Net.Entities
{
    public class MoodTestResult
    {
        public int Id { get; set; }

        // Patient info (optional)
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }

        // Template info (required)
        public int TemplateId { get; set; }
        public MoodTestTemplate MoodTestTemplate { get; set; } = null!;

        // Overall score
        public int? Score { get; set; }
        public string? Feedback { get; set; }

        // Timing
        public DateTime StartTime { get; set; } = DateTime.UtcNow;
        public TimeSpan Duration { get; set; }

        // Emotional labels (one-to-many)
        public ICollection<MoodTestResultLabel> Labels { get; set; } = new List<MoodTestResultLabel>();

        // Answers given in this submission
        public ICollection<MoodTestAnswer> Answers { get; set; } = new List<MoodTestAnswer>();
    }
}
