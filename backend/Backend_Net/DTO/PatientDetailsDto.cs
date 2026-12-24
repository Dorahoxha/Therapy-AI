namespace Backend_Net.DTO
{
    /// <summary>What a psychologist sees about one of their patients on the patient details screen.</summary>
    public class PatientDetailsDto
    {
        public int PatientId { get; set; }
        public int PatientUserId { get; set; }
        public string FullName { get; set; } = "";
        public string? Email { get; set; }
        public string? PhoneNumber { get; set; }
        public string? AvatarUrl { get; set; }
        public string? EmergencyContactName { get; set; }
        public string? EmergencyContactPhone { get; set; }
        public bool IsActive { get; set; }
        public DateTime MemberSince { get; set; }

        // The chat between this patient and the signed-in psychologist, if there is one
        public int? ChatSessionId { get; set; }
    }
}
