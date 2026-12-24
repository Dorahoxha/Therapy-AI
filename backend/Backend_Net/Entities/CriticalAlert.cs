using Backend_Net.Enums;

namespace Backend_Net.Entities
{
    public class CriticalAlert
    {
        public int Id { get; set; }

        // Patient info (optional)
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }

        // Alert info
        public TriggeredType AlertTrigger { get; set; }
        public SeverityType Severity { get; set; }
        public string? Description { get; set; }

        // Status
        public AlertStatus Status { get; set; } = AlertStatus.Active;

        // Resolution info
        public int? ResolvedById { get; set; }
        public ApplicationUser? ResolvedBy { get; set; }
        public DateTime? ResolvedAt { get; set; }

        // Timestamps
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
    }
}
