using Backend_Net.Abstract;
using Backend_Net.Context;
using Microsoft.EntityFrameworkCore;


namespace Backend_Net.Concrete
{
    public class NotificationRepository : EntitiesRepository<Notification> ,INotificationRepository 
    {
        private readonly IApplicationDbContext _context;
        //private readonly IEntitiesRepository<Notification> _notification;

        public NotificationRepository(IApplicationDbContext context) : base(context)
        {
            _context = context;
        }


        public async Task<IEnumerable<Notification>> GetNotificationsByUserAsync(int userId)
        {
            return await _context.Set<Notification>()
                .Where(n => n.UserId == userId)
                .OrderByDescending(n => n.CreatedAt)
                .ToListAsync();
        }

        public async Task<int> GetUnreadCountAsync(int userId)
        {
            return await _context.Set<Notification>()
                .CountAsync(n => n.UserId == userId && !n.IsRead);
        }

        public async Task<Notification?> GetByIdAsync(int id)
        {
            return await _context.Set<Notification>()
                .FirstOrDefaultAsync(n => n.Id == id);
        }
    }
}
