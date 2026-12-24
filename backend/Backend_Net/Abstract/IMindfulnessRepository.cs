using Backend_Net.Entities;

namespace Backend_Net.Abstract
{
    public interface IMindfulnessRepository
    {
        // Exercises (soft-deleted ones are never returned)
        Task<List<MindfulnessExercise>> GetPublishedAsync();
        Task<List<MindfulnessExercise>> GetForManagementAsync(int? suggestedByUserId);
        Task<MindfulnessExercise?> GetAsync(int id);
        Task AddAsync(MindfulnessExercise exercise);

        // Sessions
        Task AddSessionAsync(MindfulSession session);
        Task<MindfulSession?> GetSessionAsync(int sessionId);
        Task<List<MindfulSession>> GetSessionsAsync(int userId, DateTime? from, DateTime? to);

        Task SaveChangesAsync();
    }
}
