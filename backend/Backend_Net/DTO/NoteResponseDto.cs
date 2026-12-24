namespace Backend_Net.DTO
{
    public class NoteResponseDto
    {
        public int Id { get; set; }
        public int? AppointmentId { get; set; }   // the session the note belongs to (null = general note)
        public string Content { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public bool IsLocked { get; set; }

        public int? PsychologistId { get; set; }


    }
    public class CreateNoteDto
    {
        public int PatientId { get; set; }
        public int? AppointmentId { get; set; }
        public string Content { get; set; } = null!;
    }

    public class UpdateNoteDto
    {
        public string Content { get; set; } = null!;
    }

    public class PsychologistPatientDto
    {
        public int PatientId { get; set; }
        public string PatientName { get; set; } = null!;
        public DateTime LastNoteAt { get; set; }
    }




}
