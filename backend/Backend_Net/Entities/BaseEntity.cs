  namespace Backend_Net.Entities
    {
        public abstract class BaseEntity
        {
            public int Id { get; set; }

            public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
            public DateTime? UpdatedAt { get; set; }

            // SOFT DELETE
            public bool IsDeleted { get; set; } = false;

            //// AUDIT TRAIL
            //public string? CreatedByUserId { get; set; }
            //public string? UpdatedByUserId { get; set; }
        }
    }


