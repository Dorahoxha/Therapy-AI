namespace Backend_Net.Entities
{
    public class Note
    {
        public int Id { get; set; }

        // Patient info
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }

        // Psychologist info
        public int? PsychologistId { get; set; }
        public Psychologist? Psychologist { get; set; }

        // Linked appointment
        public int? AppointmentId { get; set; }
        public Appointment? Appointment { get; set; }

        // Note content
        public string? NoteText { get; set; }

        // Timestamps
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        // Locking
        public bool IsLocked { get; set; } = false;
    }
}
