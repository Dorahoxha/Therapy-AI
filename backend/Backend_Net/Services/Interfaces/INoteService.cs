using Microsoft.AspNetCore.Mvc;
using Backend_Net.DTO;

namespace Backend_Net.Services.Interfaces
{
    public interface INoteService
    {
        Task CreateAsync(CreateNoteDto dto, int psychologistUserId);   // throws NoteAccessException when not allowed
        /// <summary>Only the signed-in psychologist's own notes, and only for their own patient. Null = not allowed.</summary>
        Task<IEnumerable<NoteResponseDto>?> GetByPatientAsync(int patientId, int psychologistUserId);
        Task<bool> DeleteAsync(int noteId, int userId, string role);


        Task<bool> UpdateAsync(int userId, UpdateNoteDto dto, int psychologistId);
        Task<bool> LockAsync(int noteId, int psychologistUserId);


        Task<IEnumerable<PsychologistPatientDto>> GetMyPatientsAsync(int psychologistId);

        /// <summary>Only for the psychologist's own appointment. Null = not allowed.</summary>
        Task<IEnumerable<NoteResponseDto>?> GetByAppointmentAsync(int appointmentId, int psychologistUserId);

    }

    public class NoteAccessException : Exception
    {
        public NoteAccessException(string message) : base(message) { }
    }
}
