namespace Backend_Net.DTO
{
    public class AdminOverviewDto
    {
        public int Patients { get; set; }
        public int Psychologists { get; set; }
        public int PatientsWithoutPsychologist { get; set; }
        public int ExercisesWaiting { get; set; }      // not published yet
        public int DeactivatedAccounts { get; set; }
        public int SessionsThisWeek { get; set; }
        public int PendingRequests { get; set; }       // patients asking for a psychologist
    }

    /// <summary>An account as the admin sees it: who it is and how it is set up, never clinical data.</summary>
    public class AdminUserDto
    {
        public int UserId { get; set; }
        public string FullName { get; set; } = "";
        public string? Email { get; set; }
        public string Role { get; set; } = "";
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }

        // patients
        public int? PatientId { get; set; }
        public int? PsychologistId { get; set; }          // assigned psychologist
        public string? PsychologistName { get; set; }

        // psychologists
        public int? OwnPsychologistId { get; set; }
        public int? PatientCount { get; set; }
    }

    public class CreatePsychologistRequest
    {
        public string FirstName { get; set; } = "";
        public string LastName { get; set; } = "";
        public string Email { get; set; } = "";
    }

    public class AssignPsychologistRequest
    {
        public int? PsychologistId { get; set; }   // null = remove the assignment
    }

    public class TemporaryPasswordDto
    {
        public string Email { get; set; } = "";
        public string TemporaryPassword { get; set; } = "";
    }
}

namespace Backend_Net.DTO
{
    public class UpdateUserRequest
    {
        public string FirstName { get; set; } = "";
        public string LastName { get; set; } = "";
        public string Email { get; set; } = "";
    }

    public class AuditEntryDto
    {
        public int Id { get; set; }
        public DateTime At { get; set; }
        public string Actor { get; set; } = "";
        public string Action { get; set; } = "";       // Create / Update / Delete / Other
        public string? Target { get; set; }            // e.g. "Patient #3"
        public string? Description { get; set; }
    }

    public class PsychologistRequestDto
    {
        public int Id { get; set; }
        public int PatientId { get; set; }
        public string PatientName { get; set; } = "";
        public int? PsychologistId { get; set; }       // the one the patient asked for (null = any)
        public string? PsychologistName { get; set; }
        public string? Reason { get; set; }
        public string Status { get; set; } = "";
        public DateTime Created { get; set; }
    }

    public class ApproveRequest
    {
        public int PsychologistId { get; set; }
    }

    public class DeclineRequest
    {
        public string? Reason { get; set; }
    }
}
