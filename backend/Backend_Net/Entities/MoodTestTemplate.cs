using System;
using System.Collections.Generic;

namespace Backend_Net.Entities
{
    public class MoodTestTemplate
    {
        public int Id { get; set; }

        public string Title { get; set; } = null!;
        public string? Description { get; set; }

        public bool IsActive { get; set; } = true;

        // Who removed the template (optional)
        public int? RemovedById { get; set; }
        public ApplicationUser? RemovedBy { get; set; }

        // Timestamps
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public DateTime? RemovedAt { get; set; }

        // Relations
        public ICollection<MoodQuestion> Questions { get; set; } = new List<MoodQuestion>();
        public ICollection<MoodTestResult> Results { get; set; } = new List<MoodTestResult>();
    }
}
