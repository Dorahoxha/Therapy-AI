namespace Backend_Net.DTO
{
    // ---------- Patient-facing ----------
    public class MindfulnessExerciseListDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = null!;
        public string? ThumbnailUrl { get; set; }
        public int DurationInMinutes { get; set; }
        public string Category { get; set; } = null!;
        public string Level { get; set; } = null!;
        public string MediaType { get; set; } = null!;
        public string MediaProvider { get; set; } = null!;
    }

    public class MindfulnessExerciseDetailsDto : MindfulnessExerciseListDto
    {
        public string Description { get; set; } = null!;
        public string PlaybackUrl { get; set; } = "";
        public string? EmbedUrl { get; set; }
        public string? WatchUrl { get; set; }
    }

    // ---------- Management (psychologist / admin) ----------
    public class MindfulnessExerciseAdminDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = null!;
        public string Description { get; set; } = null!;
        public string Category { get; set; } = null!;
        public string Level { get; set; } = null!;
        public int DurationInMinutes { get; set; }
        public string MediaType { get; set; } = null!;
        public string MediaProvider { get; set; } = null!;
        public string? MediaUrl { get; set; }
        public string? ThumbnailUrl { get; set; }
        public bool IsPublished { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SaveMindfulnessExerciseRequest
    {
        public string Title { get; set; } = null!;
        public string Description { get; set; } = null!;
        public int Category { get; set; }
        public int Level { get; set; }
        public int DurationInMinutes { get; set; }
        public int MediaType { get; set; }
        public string? ThumbnailUrl { get; set; }

        // Optional YouTube link. Uploaded files go through the upload endpoint instead.
        public string? MediaUrl { get; set; }

        // Only an admin can change this; ignored for psychologists.
        public bool? IsPublished { get; set; }
    }

    // ---------- Sessions ----------
    public class StartMindfulSessionResponse
    {
        public int SessionId { get; set; }
        public DateTime StartedAt { get; set; }
    }

    public class CompleteMindfulSessionRequest
    {
        public int? CompletionPercent { get; set; }
        public int? ActualDurationSeconds { get; set; }
        public string? UserFeedback { get; set; }
    }

    public class MindfulSessionListItemDto
    {
        public int Id { get; set; }
        public int ExerciseId { get; set; }
        public string ExerciseTitle { get; set; } = null!;
        public string Category { get; set; } = null!;
        public DateTime StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public bool IsCompleted { get; set; }
        public int? ActualDurationSeconds { get; set; }
        public int? CompletionPercent { get; set; }
    }

    public class MyProgressDto
    {
        public int TotalSessions { get; set; }
        public int CompletedSessions { get; set; }
        public int TotalMinutesCompleted { get; set; }
        public int CurrentStreakDays { get; set; }
        public int BestStreakDays { get; set; }
        public Dictionary<string, int> CompletedByCategory { get; set; } = new();
    }
}
