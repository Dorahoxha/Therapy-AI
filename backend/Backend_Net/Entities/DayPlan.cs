namespace Backend_Net.Entities
{
    /// <summary>
    /// A patient's plan for one day: a morning intention, a few small steps and an evening reflection.
    /// Date is the patient's local calendar day (sent by the app), one plan per patient per day.
    /// </summary>
    public class DayPlan : BaseEntity
    {
        public int PatientId { get; set; }
        public Patient? Patient { get; set; }

        public DateOnly Date { get; set; }

        public string? Intention { get; set; }

        // Small list (max 5), stored as JSON: [{ "id": "...", "text": "...", "done": true }]
        public string TasksJson { get; set; } = "[]";

        // Evening reflection: 1 (hard day) .. 5 (good day)
        public int? EveningRating { get; set; }
        public string? EveningNote { get; set; }
        public DateTime? ReflectedAt { get; set; }
    }
}
