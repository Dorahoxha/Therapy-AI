namespace Backend_Net.Entities
{
    public class Patient : BaseEntity
    {
        //public int PatientId { get; set; }

        // Link to ApplicationUser (Identity)
        public int UserId { get; set; }
        public ApplicationUser? User { get; set; }

        public string EmergencyContactName { get; set; }    

        public int EmergencyContactPhone { get; set; }  

        public bool IsActive { get; set; }

        // The psychologist this patient is in care with (set when the psychologist adds the patient).
        // Before this existed, the link was only inferred from appointments, so new patients could never be booked.
        public int? AssignedPsychologistId { get; set; }
        public Psychologist? AssignedPsychologist { get; set; }

    


        // Patient-owned content
        public ICollection<Journal> Journals { get; set; } = new List<Journal>();
        public ICollection<MoodTestAnswer> MoodTestAnswers { get; set; } = new List<MoodTestAnswer>();
        public ICollection<MoodTestResult> MoodTestResults { get; set; } = new List<MoodTestResult>();
        public ICollection<ChatSession> ChatSessions { get; set; } = new List<ChatSession>();
        public ICollection<CriticalAlert> CriticalAlerts { get; set; } = new List<CriticalAlert>();
        public ICollection<PsychologistRequest> Requests { get; set; } = new List<PsychologistRequest>();

        // Psychologist-added content about the patient
        public ICollection<Note> Notes { get; set; } = new List<Note>();


    }
}
