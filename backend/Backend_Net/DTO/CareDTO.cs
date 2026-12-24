namespace Backend_Net.DTO
{
    /// <summary>What patients may see about a psychologist.</summary>
    public class PsychologistPublicDto
    {
        public int PsychologistId { get; set; }
        public string FullName { get; set; } = "";
        public string? Bio { get; set; }
        public int YearsOfExperience { get; set; }
        public bool IsAvailable { get; set; }
        public int PatientCount { get; set; }
    }

    public class UpdateMyPsychologistProfile
    {
        public string? Bio { get; set; }
        public int YearsOfExperience { get; set; }
        public bool IsAvailable { get; set; }
    }

    public class CreatePsychologistRequestDto
    {
        public int? PsychologistId { get; set; }   // null = "any psychologist"
        public string? Reason { get; set; }
    }

    public class MyPsychologistRequestDto
    {
        public int Id { get; set; }
        public int? PsychologistId { get; set; }
        public string? PsychologistName { get; set; }
        public string? Reason { get; set; }
        public string Status { get; set; } = "";
        public DateTime Created { get; set; }
    }
}
