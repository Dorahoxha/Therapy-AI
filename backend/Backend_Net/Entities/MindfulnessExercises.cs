using Backend_Net.Enums;

namespace Backend_Net.Entities
{
    public class MindfulnessExercise : BaseEntity
    {
        public string Title { get; set; } = null!;
        public string Description { get; set; } = null!;

        // DirectFile: relative path like "/uploads/mindfulness/abc.mp4"; YouTube: the full link
        public string? MediaUrl { get; set; }
        public string? ThumbnailUrl { get; set; }

        public MediaType MediaType { get; set; }
        public MediaProvider MediaProvider { get; set; }

        public Category Category { get; set; }
        public int DurationInMinutes { get; set; }
        public ExerciseLevel Level { get; set; }

        // Drafts are only visible to staff; an admin publishes them for patients
        public bool IsPublished { get; set; }

        // Who suggested this exercise
        public int SuggestedById { get; set; }  // FK to ApplicationUser
        public ApplicationUser SuggestedBy { get; set; } = null!;

        // Optional: last updated by
        public int? LastUpdatedById { get; set; }
        public ApplicationUser? LastUpdatedBy { get; set; }

        // Optional: deleted by (soft delete)
        public int? DeletedById { get; set; }
        public ApplicationUser? DeletedBy { get; set; }
    }
}
