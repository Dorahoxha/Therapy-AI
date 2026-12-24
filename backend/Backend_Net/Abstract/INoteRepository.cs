using Backend_Net.Entities;
using Backend_Net.DTO;

namespace Backend_Net.Abstract
{
    public interface INoteRepository
    {
        Task AddAsync(Note note);
        Task<Note?> GetByIdAsync(int id);
        Task<IEnumerable<Note>> GetByPatientIdAsync(int patientId);
        Task UpdateAsync(Note note);

        Task<IEnumerable<PsychologistPatientDto>> GetMyPatientsAsync(int psychologistId);


        Task<IEnumerable<Note>> GetByAppointmentIdAsync(int appointmentId);

        // Later should be removed because will be soft delete with just changing the status 
        Task DeleteAsync(Note note);



    }
}
