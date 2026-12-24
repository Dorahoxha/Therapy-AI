using Backend_Net.Enums;

namespace Backend_Net.Entities
{
    public class AuditLog
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public ApplicationUser  User { get; set; }
        // Action info
        public ActionType ActionType { get; set; }
        public string? EntityName { get; set; }
        public int? EntityId { get; set; }           // Optional: track which record
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }

        // Metadata
        public string? IpAddress { get; set; }

        // Timestamp
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        /*  So we create a service that afer implemented and added to Programs , we will add it to the methods of the controller like this
         *  
         
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdatePatient(int id, [FromBody] Patient updatedPatient)
    {
        var existingPatient = await _dbContext.Patients.FindAsync(id);
        if (existingPatient == null) return NotFound();

        var oldValue = JsonSerializer.Serialize(existingPatient);

        existingPatient.Name = updatedPatient.Name;
        existingPatient.Age = updatedPatient.Age;
        await _dbContext.SaveChangesAsync();

        // Log the update
        await _auditService.LogAsync(
            userId: User?.FindFirstValue(ClaimTypes.NameIdentifier),
            actionType: ActionType.Update,
            entityName: nameof(Patient),
            entityId: existingPatient.Id,
            oldValue: oldValue,
            newValue: JsonSerializer.Serialize(existingPatient),
            ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString()
        );

        return Ok(existingPatient);
    }
         */
    }
}

