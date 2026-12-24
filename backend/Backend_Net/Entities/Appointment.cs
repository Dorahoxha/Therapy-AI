using Backend_Net.Enums;

namespace Backend_Net.Entities
{
    public class Appointment
    {
        public int Id { get; set; }

        // Patient info
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }

        // Psychologist info
        public int? PsychologistId { get; set; }
        public Psychologist? Psychologist { get; set; }

        // Appointment timing
        public DateTime StartTime { get; set; }
        public DateTime? EndTime { get; set; }   // planned end = StartTime + chosen length

        // What really happened (local time, like StartTime): set by "start session" and "complete"
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }

        // Status
        public AppointmentStatus Status { get; set; } = AppointmentStatus.Scheduled;

        // Timestamps
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        // Cancellation
        public string? CancellationReason { get; set; }

        // Notes
        public ICollection<Note> Notes { get; set; } = new List<Note>();
    }
}
