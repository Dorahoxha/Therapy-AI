using Backend_Net.Abstract;
using Backend_Net.DTO;
using Backend_Net.Entities;

namespace Backend_Net.Services.Interfaces
{

        public interface IAppointmentService 
        {
            Task<Appointment> CreateAsync(
                int psychologistId,
                int patientId,
                DateTime startTime,
                int durationMinutes = 0);   // 0 = the recommended length

            Task<Appointment> UpdateAsync(
                int appointmentId,
                int psychologistId,
                DateTime newStartTime,
                int durationMinutes = 0);   // 0 = keep the current length

            Task<bool> CancelAsync(
                int appointmentId,
                int userId,
                string reason);


        Task<List<AppointmentCalendarDto>> GetByPsychologistAsync(int psychologistUserId);
        Task<List<AppointmentCalendarDto>> GetByPatientAsync(int patientId);

        Task<AppointmentEditDto> GetByIdForPsychologistAsync(int id, int userId);

        Task<AppointmentDetailsDto?> GetDetailsForPsychologistAsync(int id, int userId);

        /// <summary>"check-in" | "complete" | "no-show". Returns (status code, message).</summary>
        Task<(int Status, string Message)> ChangeStatusAsync(int id, int userId, string action);
    }

}

