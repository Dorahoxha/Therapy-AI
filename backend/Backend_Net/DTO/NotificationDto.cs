namespace Backend_Net.DTO
{
    public class NotificationDto
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Body { get; set; }

        public string NotificationType { get; set; }
        public string Severity { get; set; }

        public bool IsRead { get; set; }
        public DateTime CreatedAt { get; set; }

        public string? RelatedEntityType { get; set; }
        public int? RelatedEntityId { get; set; }
    }
}
