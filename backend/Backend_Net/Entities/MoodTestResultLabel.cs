using System;

namespace Backend_Net.Entities
{
    public class MoodTestResultLabel
    {
        public int Id { get; set; }

        // FK to MoodTestResult
        public int MoodTestResultId { get; set; }
        public MoodTestResult MoodTestResult { get; set; } = null!;

        // Label info
        public string Label { get; set; } = null!;  // e.g., "Happy", "Sad"
        public double Percentage { get; set; }      // e.g., 50.0, 10.0
    }
}
