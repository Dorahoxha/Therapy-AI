using Backend_Net.Enums;

namespace Backend_Net.DTO
{


    public class AppointmentDto
    {
        public int Id { get; set; }
        public int PatientId { get; set; }
        public int PsychologistId { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public AppointmentStatus Status { get; set; }

    }
    public class AppointmentCalendarDto
    {
        public int Id { get; set; }
        public string Date { get; set; } = null!;   // yyyy-MM-dd
        public DateTime StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public int PatientId { get; set; }

        public string Status { get; set; } = null!;
        public string Type { get; set; } = "therapy";

        public string PatientName { get; set; } = null!; // added it for the appointmentListScreen also for the search filtering 

        // Shown to the patient ("with Dr ...")
        public string? PsychologistName { get; set; }

    }

    public class CreateAppointmentDto
    {
        public int PatientId { get; set; }
        public DateTime StartTime { get; set; }
        public int DurationMinutes { get; set; }
        public string Description { get; set; } = "";
        public string AppointmentType { get; set; } = "Therapy";
    }
    // for retrieving the appointment for the edit screen 
    public class AppointmentEditDto
    {
        public int Id { get; set; }

        // Patient (fixed in edit mode)
        public int PatientId { get; set; }
        public string PatientName { get; set; } = null!;

        // Time range
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }

        // Status (for display / validation)
        public AppointmentStatus Status { get; set; }
    }

    public class UpdateAppointmentDto
    {
        public DateTime NewStartTime { get; set; }
        public int DurationMinutes { get; set; }
        public string Description { get; set; } = "";
    }

    /// <summary>One appointment as the psychologist's details screen reads it (Status as the enum number).</summary>
    public class AppointmentDetailsDto
    {
        public int Id { get; set; }
        public int PatientId { get; set; }
        public string PatientName { get; set; } = "";
        public string Date { get; set; } = "";
        public DateTime StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public int DurationMinutes { get; set; }      // planned length
        public DateTime? StartedAt { get; set; }      // when "start session" was pressed
        public DateTime? EndedAt { get; set; }        // when it was completed
        public int Status { get; set; }
        public string Type { get; set; } = "therapy";
        public string? CancellationReason { get; set; }
    }

    public class CancelAppointmentDto
    {
        public string Reason { get; set; } = "";
    }

}
