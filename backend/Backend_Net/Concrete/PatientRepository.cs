using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.Entities;


using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Concrete
{
    public class PatientRepository : IPatientRepository
    {
        private readonly IApplicationDbContext _context;
        private readonly IPsychologistRepository _psychologistRepo;

        public PatientRepository(IPsychologistRepository psychologistRepo , IApplicationDbContext context)
        {
            _psychologistRepo = psychologistRepo;
            _context = context;
        }

        public async Task<Patient?> GetByIdAsync(int patientId)
        {
            return await _context.Set<Patient>()
                .FirstOrDefaultAsync(p => p.Id == patientId);
        }

        public async Task<Patient?> GetByUserIdAsync(int userId)
        {
            return await _context.Set<Patient>()
                .AsNoTracking()
                .FirstOrDefaultAsync ( p => p.UserId == userId);
        }


        // Adding for retrieving a list for the create appointment  

        public async Task<List<Patient>> GetPatientsByPsychologistAsync(int psychologistUserId)
        {
            // 1️⃣ Resolve PsychologistId from ApplicationUser.Id
            var psychologistId = await _context.Set<Psychologist>()
                .Where(p => p.UserId == psychologistUserId)
                .Select(p => p.PsychologistId)
                .FirstOrDefaultAsync();

            if (psychologistId == 0)
                return new List<Patient>();

            // 2️⃣ Patients assigned to this psychologist, plus older links via appointments
            return await _context.Set<Patient>()
                .Where(p => p.AssignedPsychologistId == psychologistId ||
                    _context.Set<Appointment>().Any(a =>
                        a.PatientId.HasValue &&
                        a.PsychologistId.HasValue &&
                        a.PatientId == p.Id &&
                        a.PsychologistId == psychologistId
                    )
                )
                .Include(p => p.User)
                .ToListAsync();
        }




    }

}
