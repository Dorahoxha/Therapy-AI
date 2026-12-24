using Backend_Net.Enums;

namespace Backend_Net.Entities
{
    public class ChatSession
    {
        public int Id { get; set; }

        public int PatientId { get; set; }
        public Patient Patient { get; set; }

        public int? PsychologistId { get; set; }
        public Psychologist? Psychologist { get; set; }

        public SessionType SessionType { get; set; }

        public ChatStatus Status { get; set; }

        // should be from the base 
        public DateTime CreatedAt { get; set; }
        public DateTime? ClosedAt { get; set; }

        // for groups in patientList
        public int? ChatGroupId { get; set; }
        public ChatGroup ChatGroup { get; set; }


        public List<Message>Messages { get; set; } = new List<Message>();
    }
}
