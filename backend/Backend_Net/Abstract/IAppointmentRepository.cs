using Backend_Net.Entities;

namespace Backend_Net.Abstract
{
    public interface IAppointmentRepository : IEntitiesRepository<Appointment>
    {
        Task<List<Appointment>> GetByPsychologistIdAsync(int psychologistId);
        Task<List<Appointment>> GetByPatientAsync(int patientId);

        Task<bool> HasOverlappingAppointmentAsync(int psychologistId, DateTime startTime, DateTime endTime);
    }
}
