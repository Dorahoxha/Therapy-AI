using Backend_Net.Abstract;
using Backend_Net.Hubs;
using Microsoft.AspNetCore.SignalR;
using System;
using Backend_Net.Services.Interfaces;
using Backend_Net.Enums;

namespace Backend_Net.Services.Implementations
{
    public class NotificationService : INotificationService
    {
        private readonly IHubContext<ChatHub> _hub;
        private readonly INotificationRepository _notificationRepo;

        public NotificationService(INotificationRepository notificationRepo , IHubContext<ChatHub> hub)
        {
            _hub = hub;
            _notificationRepo = notificationRepo;
        }


        // Send Notification 
        public async Task SendAsync(Notification notification)
        {
            await _notificationRepo.AddAsync(notification);

            await _hub.Clients
                .User(notification.UserId.ToString())
                .SendAsync("ReceiveNotification", new
                {
                    id = notification.Id,
                    title = notification.Title,
                    body = notification.Body,
                    type = notification.NotificationType.ToString(),
                    severity = notification.Severity.ToString(),
                    createdAt = notification.CreatedAt,
                    relatedEntityType = notification.RelatedEntityType,
                    relatedEntityId = notification.RelatedEntityId
                });
        }

        public async Task<IEnumerable<Notification>> GetNotificationsAsync(int userId)
        {
            var notifications = await _notificationRepo.GetNotificationsByUserAsync(userId);
           
            return notifications;
        }

        public async Task<int> GetUnreadCountAsync(int userId)
        {
            return await _notificationRepo.GetUnreadCountAsync(userId);
        }

        public async Task<bool> MarkAsReadAsync(int id, int userId)
        {
            var notification = await _notificationRepo.GetByIdAsync(id);

            if (notification == null || notification.UserId != userId)
                return false;

            notification.IsRead = true;
            notification.ReadAt = DateTime.UtcNow;

            await _notificationRepo.UpdateAsync(notification);

            // update unread count in real-time
            int unread = await _notificationRepo.GetUnreadCountAsync(userId);

            await _hub.Clients.User(userId.ToString())
                .SendAsync("ReceiveUnreadCount", unread);

            return true;
        }

        public async Task<bool> DeleteAsync(int id, int userId)
        {
            var notification = await _notificationRepo.GetByIdAsync(id);

            if (notification == null || notification.UserId != userId)
                return false;

            await _notificationRepo.RemoveAsync(notification);

            return true;
        }

        // Send notifications triggered by other endpoints changes
            public async Task CreateAndSendAsync(
            int userId,
            string title,
            string body,
            NotificationType type,
            int? relatedEntityId = null,
            string? relatedEntityType = null)
                {
                    var notification = new Notification
                    {
                        UserId = userId,
                        Title = title,
                        Body = body,
                        NotificationType = type,
                        RelatedEntityId = relatedEntityId,
                        RelatedEntityType = relatedEntityType,
                        CreatedAt = DateTime.UtcNow,
                        IsRead = false
                    };

                    await SendAsync(notification);
                }

    }

}
