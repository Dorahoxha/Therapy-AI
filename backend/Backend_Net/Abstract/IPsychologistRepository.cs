using Backend_Net.Entities;

namespace Backend_Net.Abstract
{
    public interface IPsychologistRepository
    {
        Task<Psychologist?> GetByUserIdAsync(int userId);
    }
}
