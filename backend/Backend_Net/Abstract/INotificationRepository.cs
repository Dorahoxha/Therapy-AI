namespace Backend_Net.Abstract
{
    public interface INotificationRepository : IEntitiesRepository<Notification>
    {
        Task<IEnumerable<Notification>>GetNotificationsByUserAsync(int userId);
        Task<int> GetUnreadCountAsync(int userId);
        Task<Notification?> GetByIdAsync(int id);
    }
}
