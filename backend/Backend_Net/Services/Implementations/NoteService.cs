using Backend_Net.Abstract;
using Backend_Net.Concrete;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Backend_Net.Services.Interfaces;

namespace Backend_Net.Services.Implementations
{
    public class NoteService : INoteService
    {
        private readonly INoteRepository _noteRepo;
        private readonly IPsychologistRepository _psychologistRepo;
        private readonly IPatientRepository _patientRepo;
        private readonly IMoodTestRepository _linkRepo;               // knows whether a patient is linked to a psychologist
        private readonly IEntitiesRepository<Appointment> _appointments;

        public NoteService(
            INoteRepository noteRepo,
            IPsychologistRepository psychologistRepo,
            IPatientRepository patientRepo,
            IMoodTestRepository linkRepo,
            IEntitiesRepository<Appointment> appointments)
        {
            _noteRepo = noteRepo;
            _psychologistRepo = psychologistRepo;
            _patientRepo = patientRepo;
            _linkRepo = linkRepo;
            _appointments = appointments;
        }

        private static NoteResponseDto ToDto(Note n) => new NoteResponseDto
        {
            Id = n.Id,
            AppointmentId = n.AppointmentId,
            Content = n.NoteText!,
            CreatedAt = n.CreatedAt,
            UpdatedAt = n.UpdatedAt,
            IsLocked = n.IsLocked,
            PsychologistId = n.PsychologistId
        };

        public async Task CreateAsync(CreateNoteDto dto, int psychologistUserId)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistUserId);
            if (psychologist == null)
                throw new NoteAccessException("Only psychologists can write notes.");

            if (!await _linkRepo.IsPatientLinkedToPsychologistAsync(dto.PatientId, psychologistUserId))
                throw new NoteAccessException("This patient is not in your care.");

            if (dto.AppointmentId.HasValue)
            {
                var appointment = await _appointments.GetAsync(dto.AppointmentId.Value);
                if (appointment == null || appointment.PsychologistId != psychologist.PsychologistId || appointment.PatientId != dto.PatientId)
                    throw new NoteAccessException("This appointment does not belong to you and this patient.");
            }

            var note = new Note
            {
                PatientId = dto.PatientId,
                PsychologistId = psychologist.PsychologistId,
                AppointmentId = dto.AppointmentId,
                NoteText = dto.Content,                 // later migration to content 
                CreatedAt = DateTime.UtcNow
            };

            await _noteRepo.AddAsync(note);
        }


        // probably another one with appointments specific
        public async Task<IEnumerable<NoteResponseDto>?> GetByPatientAsync(int patientId, int psychologistUserId)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistUserId);
            if (psychologist == null || !await _linkRepo.IsPatientLinkedToPsychologistAsync(patientId, psychologistUserId))
                return null;

            // Notes are personal clinical records: each psychologist sees only the notes they wrote
            var notes = await _noteRepo.GetByPatientIdAsync(patientId);
            return notes.Where(n => n.PsychologistId == psychologist.PsychologistId).Select(ToDto).ToList();
        }

        // for the notes of a particular appointment 
        public async Task<IEnumerable<NoteResponseDto>?> GetByAppointmentAsync(int appointmentId, int psychologistUserId)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistUserId);
            var appointment = await _appointments.GetAsync(appointmentId);
            if (psychologist == null || appointment == null || appointment.PsychologistId != psychologist.PsychologistId)
                return null;

            var notes = await _noteRepo.GetByAppointmentIdAsync(appointmentId);
            return notes.Where(n => n.PsychologistId == psychologist.PsychologistId).Select(ToDto).ToList();
        }


        public async Task<bool> UpdateAsync(int noteId, UpdateNoteDto dto, int psychologistUserId)
        {
            var note = await _noteRepo.GetByIdAsync(noteId);
            if (note == null || note.IsLocked)
                return false;

            var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistUserId);
            if (psychologist == null || note.PsychologistId != psychologist.PsychologistId)
                return false;

            note.NoteText = dto.Content;
            note.UpdatedAt = DateTime.UtcNow;

            await _noteRepo.UpdateAsync(note);
            return true;
        }

        public async Task<bool> LockAsync(int noteId, int psychologistUserId)
        {
            var note = await _noteRepo.GetByIdAsync(noteId);
            if (note == null || note.IsLocked)
                return false;

            var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistUserId);
            if (psychologist == null || note.PsychologistId != psychologist.PsychologistId) // or if this notes doesn't belong to our psychologist 
                return false;

            note.IsLocked = true;
            note.UpdatedAt = DateTime.UtcNow;

            await _noteRepo.UpdateAsync(note);
            return true;
        }


        // for patient list 
        public async Task<IEnumerable<PsychologistPatientDto>> GetMyPatientsAsync(int psychologistUserId)
        {
            var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistUserId);
            if (psychologist == null)
                throw new Exception("Psychologist not found");

            return await _noteRepo.GetMyPatientsAsync(psychologist.PsychologistId);
        }

        // Delete , than later should add soft delete 
        public async Task<bool> DeleteAsync(int noteId, int userId, string role)
        {
            var note = await _noteRepo.GetByIdAsync(noteId);
            if (note == null)
                return false;

            // never delete locked note
            if (note.IsLocked)
                return false;

            // If you track appointment status on note (via navigation)
            if (note.Appointment != null && note.Appointment.Status.ToString() == "Completed")
                return false;

            // resolve psychologist (domain id)
            var psychologist = await _psychologistRepo.GetByUserIdAsync(userId);
            var isOwnerPsychologist =
                psychologist != null && note.PsychologistId == psychologist.PsychologistId;

            if (!isOwnerPsychologist) // only the psychologist who wrote it
                return false;

            await _noteRepo.DeleteAsync(note);
            return true;
        }


    }

}
