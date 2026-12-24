using Backend_Net.DTO;

namespace Backend_Net.Services.Interfaces
{
    public interface IPatientService
    {
        Task<List<PatientDto>> GetPatientsForPsychologistAsync(int psychologistUserId);

        /// <summary>Null when the patient does not exist or is not linked to this psychologist (admins see all).</summary>
        Task<PatientDetailsDto?> GetPatientDetailsAsync(int patientId, int userId, string role);

        /// <summary>
        /// The psychologist takes a registered patient into care by their email. Returns (status code, message, patientId).
        /// </summary>
        Task<(int Status, string Message, int? PatientId)> AssignByEmailAsync(string email, int psychologistUserId);
    }

}
