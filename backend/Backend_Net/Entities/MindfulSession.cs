namespace Backend_Net.Entities
{
    public class MindfulSession : BaseEntity
    {
        // Patient info (optional)
        public int? PatientId { get; set; }
        public ApplicationUser? Patient { get; set; }

        // Exercise
        public int ExerciseId { get; set; }
        public MindfulnessExercise Exercise { get; set; } = null!;

        // User feedback
        public string? UserFeedback { get; set; }

        // Session timing
        public DateTime StartedAt { get; set; } = DateTime.UtcNow;
        public DateTime? CompletedAt { get; set; }

        // How much of the exercise was done
        public int? CompletionPercent { get; set; }
        public int? ActualDurationSeconds { get; set; }
    }
}
