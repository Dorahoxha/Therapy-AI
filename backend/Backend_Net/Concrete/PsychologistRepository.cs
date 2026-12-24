using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;


namespace Backend_Net.Concrete
{

    // Created to convert form UserId of AspNet users to psychologist 
    public class PsychologistRepository : IPsychologistRepository
    {

        private readonly IApplicationDbContext _context;
        public PsychologistRepository(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Psychologist?> GetByUserIdAsync(int userId)
        {
            return await _context.Set<Psychologist>()
                .FirstOrDefaultAsync(p => p.UserId == userId);
        }
    }
}
