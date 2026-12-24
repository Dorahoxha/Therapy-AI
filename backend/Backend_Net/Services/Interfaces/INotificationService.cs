using Backend_Net.Enums;

namespace Backend_Net.Services.Interfaces
{
    public interface INotificationService
    {
        Task SendAsync(Notification notification);  // Chat / Appointment / Admin modules use this


        Task<IEnumerable<Notification>> GetNotificationsAsync(int userId);
        Task<int> GetUnreadCountAsync(int userId);

        Task<bool> MarkAsReadAsync(int notificationId, int userId);
        Task<bool> DeleteAsync(int notificationId, int userId);


        Task CreateAndSendAsync(
        int userId,
        string title,
        string body,
        NotificationType type,
        int? relatedEntityId = null,
        string? relatedEntityType = null
);

    }
}
