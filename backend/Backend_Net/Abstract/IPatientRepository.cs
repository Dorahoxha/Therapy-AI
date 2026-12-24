using Backend_Net.Entities;

namespace Backend_Net.Abstract
{
    public interface IPatientRepository
    {
        Task<Patient?> GetByIdAsync(int patientId);
        Task<Patient?> GetByUserIdAsync(int userId);

        // For adding patient list to the creation of an appointment 
        Task<List<Patient>> GetPatientsByPsychologistAsync(int psychologistUserId);
    }

}
