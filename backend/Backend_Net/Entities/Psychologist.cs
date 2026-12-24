using System;
using System.Collections.Generic;

namespace Backend_Net.Entities
{
    public class Psychologist
    {
        public int PsychologistId { get; set; }

        // Link to ApplicationUser (Identity)
        public int UserId { get; set; }
        public ApplicationUser? User { get; set; }

        public int YearsOfExperience { get; set; }
        public string Bio { get; set; } = string.Empty;

        // Availability
        public bool IsAvailable { get; set; } = true;

        // Working hours (NOT DateTime)
        public TimeOnly StartHour { get; set; }
        public TimeOnly EndHour { get; set; }

        // Days they work per week
        public DayOfWeek? AvailableFromDay { get; set; }
        public DayOfWeek? AvailableToDay { get; set; }

        // Relations
        public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
        public ICollection<Note> Notes { get; set; } = new List<Note>();
        public ICollection<PsychologistRequest> Requests { get; set; } = new List<PsychologistRequest>();
        public ICollection<ChatSession> ChatSessions { get; set; } = new List<ChatSession>();
        public ICollection<ChatGroup> ChatGroups { get; set; }

    }
}
