using Backend_Net.Abstract;
using Backend_Net.Context;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;

namespace Backend_Net.Services.Implementations
{
    public class PatientService : IPatientService
    {
        private readonly IPatientRepository _patientRepository;
        private readonly ApplicationDbContext _db;
        private readonly IMoodTestRepository _moodRepo;

        public PatientService(IPatientRepository patientRepository, ApplicationDbContext db, IMoodTestRepository moodRepo)
        {
            _patientRepository = patientRepository;
            _db = db;
            _moodRepo = moodRepo;
        }

        public async Task<(int Status, string Message, int? PatientId)> AssignByEmailAsync(string email, int psychologistUserId)
        {
            var psychologist = await _db.Set<Psychologist>().FirstOrDefaultAsync(p => p.UserId == psychologistUserId);
            if (psychologist == null) return (403, "Only psychologists can add patients.", null);

            var normalized = (email ?? "").Trim().ToUpperInvariant();
            if (normalized.Length == 0) return (400, "Enter the patient's email.", null);

            var patient = await _db.Set<Patient>()
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.User != null && p.User.NormalizedEmail == normalized);
            // Same answer whether the email is unknown or not a patient, so the endpoint cannot be used to probe accounts.
            if (patient == null) return (404, "No patient account with this email. Ask the patient to sign up in the app first.", null);

            if (patient.AssignedPsychologistId != null && patient.AssignedPsychologistId != psychologist.PsychologistId)
                return (409, "This patient is already in care with another psychologist.", null);

            patient.AssignedPsychologistId = psychologist.PsychologistId;

            // Open the chat between the two, so the patient appears in the list and can be messaged right away
            var hasChat = await _db.Set<ChatSession>()
                .AnyAsync(c => c.PatientId == patient.Id && c.PsychologistId == psychologist.PsychologistId);
            if (!hasChat)
            {
                _db.Set<ChatSession>().Add(new ChatSession
                {
                    PatientId = patient.Id,
                    PsychologistId = psychologist.PsychologistId,
                    SessionType = Backend_Net.Enums.SessionType.Psychologist,
                    Status = Backend_Net.Enums.ChatStatus.Active,
                    CreatedAt = DateTime.UtcNow
                });
            }

            await _db.SaveChangesAsync();
            return (200, "Patient added.", patient.Id);
        }

        public async Task<PatientDetailsDto?> GetPatientDetailsAsync(int patientId, int userId, string role)
        {
            if (role != "Psychologist" || !await _moodRepo.IsPatientLinkedToPsychologistAsync(patientId, userId))
                return null;

            var patient = await _db.Set<Patient>().AsNoTracking()
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.Id == patientId);
            if (patient?.User == null) return null;

            var psychologistId = await _db.Set<Psychologist>()
                .Where(p => p.UserId == userId)
                .Select(p => (int?)p.PsychologistId)
                .FirstOrDefaultAsync();

            var chatSessionId = psychologistId == null ? null : await _db.Set<ChatSession>()
                .Where(c => c.PatientId == patientId && c.PsychologistId == psychologistId)
                .OrderByDescending(c => c.CreatedAt)
                .Select(c => (int?)c.Id)
                .FirstOrDefaultAsync();

            return new PatientDetailsDto
            {
                PatientId = patient.Id,
                PatientUserId = patient.UserId,
                FullName = $"{patient.User.FirstName} {patient.User.LastName}".Trim(),
                Email = patient.User.Email,
                PhoneNumber = patient.User.PhoneNumber,
                AvatarUrl = patient.User.ProfilePicture,
                EmergencyContactName = string.IsNullOrWhiteSpace(patient.EmergencyContactName) ? null : patient.EmergencyContactName,
                EmergencyContactPhone = patient.EmergencyContactPhone > 0 ? patient.EmergencyContactPhone.ToString() : null,
                IsActive = patient.IsActive,
                MemberSince = DateTime.SpecifyKind(patient.User.CreatedAt, DateTimeKind.Utc),
                ChatSessionId = chatSessionId
            };
        }

        public async Task<List<PatientDto>> GetPatientsForPsychologistAsync(int psychologistUserId)
        {
            var patients = await _patientRepository
                .GetPatientsByPsychologistAsync(psychologistUserId);

            return patients.Select(p => new PatientDto
            {
                Id = p.Id,
                Name = $"{p.User.FirstName} {p.User.LastName}"
            }).ToList();
        }
    }

}
