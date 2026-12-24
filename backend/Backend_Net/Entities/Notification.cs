using Backend_Net.Entities;
using Backend_Net.Enums;

public class Notification
{
    public int Id { get; set; }

    // Receiver
    public int? UserId { get; set; }
    public ApplicationUser? User { get; set; }

    // Sender (optional)
    public int? SenderId { get; set; }

    // Content
    public string? Title { get; set; }
    public string? Body { get; set; }

    public NotificationType NotificationType { get; set; } = NotificationType.General;
    public NotificationSeverity Severity { get; set; } = NotificationSeverity.Normal;

    public bool IsRead { get; set; } = false;

    // Deep-link navigation
    public string? RelatedEntityType { get; set; }
    public int? RelatedEntityId { get; set; }

    // Timestamps
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReadAt { get; set; }
}
