using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Concrete
{
    public class MindfulnessRepository : IMindfulnessRepository
    {
        private readonly IApplicationDbContext _context;

        public MindfulnessRepository(IApplicationDbContext context)
        {
            _context = context;
        }

        private IQueryable<MindfulnessExercise> Exercises() =>
            _context.Set<MindfulnessExercise>().Where(e => !e.IsDeleted);

        public Task<List<MindfulnessExercise>> GetPublishedAsync() =>
            Exercises().AsNoTracking()
                .Where(e => e.IsPublished)
                .OrderByDescending(e => e.CreatedAt)
                .ToListAsync();

        public Task<List<MindfulnessExercise>> GetForManagementAsync(int? suggestedByUserId) =>
            Exercises().AsNoTracking()
                .Where(e => suggestedByUserId == null || e.SuggestedById == suggestedByUserId)
                .OrderByDescending(e => e.CreatedAt)
                .ToListAsync();

        public Task<MindfulnessExercise?> GetAsync(int id) =>
            Exercises().FirstOrDefaultAsync(e => e.Id == id);

        public async Task AddAsync(MindfulnessExercise exercise)
        {
            await _context.Set<MindfulnessExercise>().AddAsync(exercise);
        }

        public async Task AddSessionAsync(MindfulSession session)
        {
            await _context.Set<MindfulSession>().AddAsync(session);
        }

        public Task<MindfulSession?> GetSessionAsync(int sessionId) =>
            _context.Set<MindfulSession>()
                .Include(s => s.Exercise)
                .FirstOrDefaultAsync(s => s.Id == sessionId && !s.IsDeleted);

        public Task<List<MindfulSession>> GetSessionsAsync(int userId, DateTime? from, DateTime? to) =>
            _context.Set<MindfulSession>()
                .AsNoTracking()
                .Include(s => s.Exercise)
                .Where(s => s.PatientId == userId && !s.IsDeleted
                         && (from == null || s.StartedAt >= from)
                         && (to == null || s.StartedAt <= to))
                .OrderByDescending(s => s.StartedAt)
                .ToListAsync();

        public async Task SaveChangesAsync()
        {
            await _context.SaveChangesAsync();
        }
    }
}
