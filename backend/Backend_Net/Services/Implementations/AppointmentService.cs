using Backend_Net.Abstract;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Backend_Net.Services.Interfaces;
using Backend_Net.Concrete;
using Microsoft.EntityFrameworkCore;
using Backend_Net.Context;
using Backend_Net.Repositories;

public class AppointmentService : IAppointmentService
{
    // Recommended session length; the psychologist may choose another between Min and Max.
    public const int RecommendedMinutes = 50;
    private const int MinMinutes = 15;
    private const int MaxMinutes = 180;

    private static int CheckLength(int minutes)
    {
        if (minutes == 0) return RecommendedMinutes;
        if (minutes < MinMinutes || minutes > MaxMinutes)
            throw new Exception($"A session must last between {MinMinutes} and {MaxMinutes} minutes.");
        return minutes;
    }

    private readonly IEntitiesRepository<Appointment> _appointmentEntityRepo;
    private readonly INotificationService _notificationService;
    private readonly IPsychologistRepository _psychologistRepo;
    private readonly IPatientRepository _patientRepo;
    private readonly IAppointmentRepository _appointmentRepo;

    private readonly ApplicationDbContext _context;

    public AppointmentService(
        IEntitiesRepository<Appointment> appointmentEntityRepo,
        INotificationService notificationService, IPsychologistRepository psychologistRepo,
        IPatientRepository patientRepo,
        IAppointmentRepository appointmentRepo,
        ApplicationDbContext context
        )


    {
        _appointmentEntityRepo = appointmentEntityRepo;
        _notificationService = notificationService;
        _psychologistRepo = psychologistRepo;
        _patientRepo = patientRepo;
        _appointmentRepo = appointmentRepo;
        _context = context;


    }

    // --------------------------------------------------
    // CREATE (Scheduled)
    // --------------------------------------------------
    public async Task<Appointment> CreateAsync(
        int userId,
        int patientId,
        DateTime startTime,
        int durationMinutes = 0)
    {

        if (startTime == DateTime.MinValue)
            throw new ArgumentException("Invalid appointment date");

        var psychologist = await _psychologistRepo.GetByUserIdAsync(userId);


        if (psychologist == null)
            throw new Exception("Current user is not a psychologist.");

        var patient = await _patientRepo.GetByIdAsync(patientId);

        if (patient == null)
            throw new Exception("Patient not found.");

        if (startTime < DateTime.Now)
            throw new Exception("An appointment cannot start in the past.");

        // Only the psychologist's own patients: assigned to them, or already seen by them
        var isOwnPatient = patient.AssignedPsychologistId == psychologist.PsychologistId
            || await _context.Set<Appointment>().AnyAsync(a => a.PatientId == patientId && a.PsychologistId == psychologist.PsychologistId);
        if (!isOwnPatient)
            throw new Exception("This patient is not in your care. Add them with their email first.");

        // Check if appointment overlap
        durationMinutes = CheckLength(durationMinutes);
        var endTime = startTime.AddMinutes(durationMinutes);

        var hasOverlap = await _appointmentRepo
            .HasOverlappingAppointmentAsync(psychologist.PsychologistId, startTime, endTime);

        if (hasOverlap)
            throw new Exception("The selected time overlaps with another appointment.");


        var appointment = new Appointment
        {
            PsychologistId = psychologist.PsychologistId,
            PatientId = patientId,
            StartTime = startTime,
            EndTime = endTime, // ✅ REQUIRED for the moment is default , later will be added dynamically by the psychologist .
            Status = AppointmentStatus.Scheduled
        };

        await _appointmentEntityRepo.AddAsync(appointment);

        Console.Write("Appointment Created and Added to database ");

        // 🔔 Notify patient     , Notification works with UserId for the Patient , the appointment needs PatientId(PK) from Patient
        await _notificationService.CreateAndSendAsync(
            patient.UserId,
            "Appointment scheduled",
            $"Your appointment is scheduled for {startTime.ToString("ddd d MMM yyyy, HH:mm", System.Globalization.CultureInfo.InvariantCulture)}",
            NotificationType.AppointmentCreated,
            appointment.Id,
            "Appointment"
        );

        return appointment;
    }

    // --------------------------------------------------
    // UPDATE (Rescheduled)
    // --------------------------------------------------
    public async Task<Appointment> UpdateAsync(
        int appointmentId,
        int psychologistId,
        DateTime newStartTime,
        int durationMinutes = 0)
    {

        if (newStartTime == DateTime.MinValue)
            throw new ArgumentException("Invalid new start time");

        var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistId);


        if (psychologist == null)
            throw new Exception("Current user is not a psychologist.");


        var appointment = await _appointmentEntityRepo.GetAsync(appointmentId);
        if (appointment == null || appointment.PsychologistId != psychologist.PsychologistId)
            return null;

        if (appointment.Status != AppointmentStatus.Scheduled)
            throw new Exception("Only scheduled appointments can be moved.");
        if (newStartTime < DateTime.Now)
            throw new Exception("An appointment cannot be moved into the past.");

        // keep the current length unless a new one is given
        durationMinutes = durationMinutes == 0 && appointment.EndTime.HasValue
            ? (int)Math.Round((appointment.EndTime.Value - appointment.StartTime).TotalMinutes)
            : CheckLength(durationMinutes);

        var newEnd = newStartTime.AddMinutes(durationMinutes);
        var clashes = await _context.Set<Appointment>().AnyAsync(a =>
            a.Id != appointment.Id &&
            a.PsychologistId == psychologist.PsychologistId &&
            a.Status == AppointmentStatus.Scheduled &&
            newStartTime < a.EndTime && newEnd > a.StartTime);
        if (clashes)
            throw new Exception("The selected time overlaps with another appointment.");

        appointment.EndTime = newStartTime.AddMinutes(durationMinutes);
        appointment.StartTime = newStartTime;
        appointment.UpdatedAt = DateTime.UtcNow;

        await _appointmentEntityRepo.UpdateAsync(appointment);


        // Resolve patient → user
        var patient = await _patientRepo.GetByIdAsync(appointment.PatientId!.Value);
        if (patient == null)
            return null;

        await _notificationService.CreateAndSendAsync(
            patient.UserId,
            "Appointment updated",
            $"Your appointment was rescheduled to {newStartTime.ToString("ddd d MMM yyyy, HH:mm", System.Globalization.CultureInfo.InvariantCulture)}",
            NotificationType.AppointmentUpdated,
            appointment.Id,
            "Appointment"
        );

        return appointment;
    }

    // --------------------------------------------------
    // CANCELLED
    // --------------------------------------------------
    public async Task<bool> CancelAsync(
      int appointmentId,
      int userId,
      string reason)
    {
        var appointment = await _appointmentEntityRepo.GetAsync(appointmentId);
        if (appointment == null)
            return false;

        // Resolve psychologist from logged-in user
        var psychologist = await _psychologistRepo.GetByUserIdAsync(userId);
        if (psychologist == null)
            return false; // user is not a psychologist

        // Authorization: only owning psychologist can cancel
        if (appointment.PsychologistId != psychologist.PsychologistId)
            return false;

        // Apply cancellation
        appointment.Status = AppointmentStatus.Cancelled;
        appointment.CancellationReason = reason;
        appointment.UpdatedAt = DateTime.UtcNow;

        await _appointmentEntityRepo.UpdateAsync(appointment);

        // Notify patient (NOT for authorization)
        var patient = await _patientRepo.GetByIdAsync(appointment.PatientId!.Value);
        if (patient != null)
        {
            await _notificationService.CreateAndSendAsync(
                patient.UserId, // ApplicationUser.Id
                "Appointment cancelled",
                $"Reason: {reason}",
                NotificationType.AppointmentCancelled,
                appointment.Id,
                "Appointment"
            );
        }

        return true;
    }

    // Appointment from the calendar  , by the psychologist/admin , since we need his 
    public async Task<List<AppointmentCalendarDto>> GetByPatientAsync(int patientUserId)
    {
        var patient = await _patientRepo.GetByUserIdAsync(patientUserId);
        if (patient == null) return new List<AppointmentCalendarDto>(); // user has no patient profile

        var appointments = await _appointmentRepo
            .GetByPatientAsync(patient.Id);

        return appointments.Select(a => new AppointmentCalendarDto
        {
            Id = a.Id,
            Date = a.StartTime.ToString("yyyy-MM-dd"),
            StartTime = a.StartTime,
            EndTime = a.EndTime,
            Status = a.Status.ToString(),
            Type = "therapy",
            PsychologistName = a.Psychologist?.User == null
                ? null
                : $"{a.Psychologist.User.FirstName} {a.Psychologist.User.LastName}".Trim()
            // PatientName stays empty: patients only see their own appointments
        }).ToList();
    }


    public async Task<List<AppointmentCalendarDto>> GetByPsychologistAsync(
    int psychologistUserId)
    {
        // 1️. Map AspNetUsers.Id → Psychologist.Id
        var psychologist = await _psychologistRepo.GetByUserIdAsync(psychologistUserId);

        if (psychologist == null) return new List<AppointmentCalendarDto>();

        if (psychologist == null)
            throw new Exception("Psychologist not found");


        // 2️. Get appointments via appointment repository
        var appointments = await _appointmentRepo
            .GetByPsychologistIdAsync(psychologist.PsychologistId);


        // 3️. Map to DTO
        return appointments.Select(a => new AppointmentCalendarDto
        {
            Id = a.Id,
            Date = a.StartTime.ToString("yyyy-MM-dd"),
            StartTime = a.StartTime,
            EndTime = a.EndTime,
            PatientId = a.PatientId ?? 0, // safer
            PatientName = a.Patient.User.FirstName + " " + a.Patient.User.LastName,

            Status = a.Status.ToString(),
            Type = "therapy"
        }).ToList();
    }

    // Get appointments for patient to add to the list
    






    // Get singular appointment for edit screen 
    public async Task<AppointmentEditDto> GetByIdForPsychologistAsync(int id, int userId)
    {
        // 1️⃣ Resolve psychologist from logged-in user
        var psychologist = await _psychologistRepo.GetByUserIdAsync(userId);
        if (psychologist == null)
            return null;

      

        // 2️⃣ Fetch appointment with patient + user
        var appointment = await _context.Set<Appointment>()
            .Include(a => a.Patient)
                .ThenInclude(p => p.User)
            .FirstOrDefaultAsync(a =>
                a.Id == id &&
                a.PsychologistId == psychologist.PsychologistId);

        if (appointment == null)
            return null;

        // 3️⃣ Map to DTO (ONLY what edit screen needs)
        return new AppointmentEditDto
        {
            Id = appointment.Id,
            PatientId = appointment.PatientId!.Value,
            PatientName = appointment.Patient!.User!.FullName,
            StartTime = appointment.StartTime,
            EndTime = appointment.EndTime!.Value,
            Status = appointment.Status
        };
}

    // --------------------------------------------------
    // DETAILS + STATUS (psychologist who owns the appointment)
    // --------------------------------------------------
    private const int CheckInEarlyMinutes = 15;   // may check in a little before the start
    private const int NoShowAfterMinutes = 20;    // after this, the session can be marked as missed

    private async Task<(Appointment? Appointment, int Status, string Message)> GetOwnedAsync(int id, int userId)
    {
        var psychologist = await _psychologistRepo.GetByUserIdAsync(userId);
        if (psychologist == null) return (null, 403, "Only psychologists can do this.");

        var appointment = await _context.Set<Appointment>()
            .Include(a => a.Patient).ThenInclude(p => p!.User)
            .FirstOrDefaultAsync(a => a.Id == id);
        if (appointment == null || appointment.PsychologistId != psychologist.PsychologistId)
            return (null, 404, "Appointment not found.");
        return (appointment, 200, "");
    }

    public async Task<AppointmentDetailsDto?> GetDetailsForPsychologistAsync(int id, int userId)
    {
        var (a, _, _) = await GetOwnedAsync(id, userId);
        if (a == null) return null;
        return new AppointmentDetailsDto
        {
            Id = a.Id,
            PatientId = a.PatientId ?? 0,
            PatientName = a.Patient?.User == null ? "" : $"{a.Patient.User.FirstName} {a.Patient.User.LastName}".Trim(),
            Date = a.StartTime.ToString("yyyy-MM-dd"),
            StartTime = a.StartTime,
            EndTime = a.EndTime,
            DurationMinutes = a.EndTime.HasValue ? (int)Math.Round((a.EndTime.Value - a.StartTime).TotalMinutes) : RecommendedMinutes,
            StartedAt = a.StartedAt,
            EndedAt = a.EndedAt,
            Status = (int)a.Status,
            Type = "therapy",
            CancellationReason = a.CancellationReason
        };
    }

    public async Task<(int Status, string Message)> ChangeStatusAsync(int id, int userId, string action)
    {
        var (a, code, message) = await GetOwnedAsync(id, userId);
        if (a == null) return (code, message);

        // Appointment times are stored as local wall-clock time
        var now = DateTime.Now;
        switch (action)
        {
            case "check-in":
                if (a.Status != AppointmentStatus.Scheduled) return (409, "Only a scheduled session can be started.");
                if (now < a.StartTime.AddMinutes(-CheckInEarlyMinutes)) return (409, $"You can start the session {CheckInEarlyMinutes} minutes before it begins.");
                if (now >= a.StartTime.AddMinutes(NoShowAfterMinutes)) return (409, "It is too late to start this session; mark it as missed instead.");
                a.Status = AppointmentStatus.InProgress;
                a.StartedAt = now;
                break;

            case "complete":
                if (a.Status != AppointmentStatus.InProgress && a.Status != AppointmentStatus.Scheduled)
                    return (409, "This session cannot be completed.");
                if (now < a.StartTime) return (409, "A session cannot be completed before it starts.");
                a.Status = AppointmentStatus.Completed;
                a.EndedAt = now;
                break;

            case "no-show":
                if (a.Status != AppointmentStatus.Scheduled) return (409, "Only a scheduled session can be marked as missed.");
                if (now < a.StartTime.AddMinutes(NoShowAfterMinutes)) return (409, $"A session can be marked as missed {NoShowAfterMinutes} minutes after it starts.");
                a.Status = AppointmentStatus.NoShow;
                break;

            default:
                return (400, "Unknown action.");
        }

        a.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return (200, "Updated.");
    }
}
