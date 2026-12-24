using Backend_Net.Enums;
using System;

namespace Backend_Net.Entities
{
    public class PsychologistRequest
    {
        public int Id { get; set; }

        // Patient info (optional)
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }

        // Psychologist info (optional)
        public int? PsychologistId { get; set; }
        public Psychologist? Psychologist { get; set; }

        // Reason for request
        public string? Reason { get; set; }

        // Status
        public RequestStatus Status { get; set; } = RequestStatus.Active;

        // Timestamps
        public DateTime Created { get; set; } = DateTime.UtcNow;
        public DateTime? Updated { get; set; }

        // Who updated
        public UserType? UpdatedBy { get; set; }
        public int? UpdatedById { get; set; }
        public ApplicationUser? UpdatedByUser { get; set; }
    }
}
