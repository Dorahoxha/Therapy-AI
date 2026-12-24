using System.Security.Claims;
using Backend_Net.Context;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend_Net.Controllers
{
    /// <summary>
    /// Psychologist profiles as patients see them, the psychologist's own public profile,
    /// and patients asking for a psychologist (the admin approves in /api/admin/requests).
    /// </summary>
    [ApiController]
    [Route("api/psychologists")]
    [Authorize]
    public class PsychologistsController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        public PsychologistsController(ApplicationDbContext db) => _db = db;

        private int UserId => int.Parse(User.FindFirstValue("uid")!);

        private async Task<Dictionary<int, int>> PatientCountsAsync() =>
            await _db.Set<Patient>().Where(p => p.AssignedPsychologistId != null && !p.IsDeleted)
                .GroupBy(p => p.AssignedPsychologistId!.Value)
                .Select(g => new { g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Key, x => x.Count);

        private static PsychologistPublicDto ToPublic(Psychologist p, Dictionary<int, int> counts) => new()
        {
            PsychologistId = p.PsychologistId,
            FullName = p.User == null ? "" : $"{p.User.FirstName} {p.User.LastName}".Trim(),
            Bio = string.IsNullOrWhiteSpace(p.Bio) ? null : p.Bio,
            YearsOfExperience = p.YearsOfExperience,
            IsAvailable = p.IsAvailable,
            PatientCount = counts.GetValueOrDefault(p.PsychologistId)
        };

        // ---------- patients ----------

        /// <summary>Psychologists taking new patients (active accounts only).</summary>
        [HttpGet("available")]
        [Authorize(Roles = "Patient")]
        public async Task<IActionResult> Available()
        {
            var now = DateTimeOffset.UtcNow;
            var list = await _db.Set<Psychologist>().AsNoTracking()
                .Include(p => p.User)
                .Where(p => p.IsAvailable && p.User != null && !(p.User.LockoutEnd != null && p.User.LockoutEnd > now))
                .ToListAsync();
            var counts = await PatientCountsAsync();
            return Ok(list.Select(p => ToPublic(p, counts)).OrderBy(p => p.FullName));
        }

        /// <summary>The patient's own psychologist (public profile), or 204 when there is none.</summary>
        [HttpGet("mine")]
        [Authorize(Roles = "Patient")]
        public async Task<IActionResult> Mine()
        {
            var patient = await _db.Set<Patient>().AsNoTracking().FirstOrDefaultAsync(p => p.UserId == UserId);
            if (patient?.AssignedPsychologistId == null) return NoContent();
            var psy = await _db.Set<Psychologist>().AsNoTracking().Include(p => p.User).FirstOrDefaultAsync(p => p.PsychologistId == patient.AssignedPsychologistId);
            return psy == null ? NoContent() : Ok(ToPublic(psy, await PatientCountsAsync()));
        }

        [HttpGet("requests/my")]
        [Authorize(Roles = "Patient")]
        public async Task<IActionResult> MyRequest()
        {
            var patient = await _db.Set<Patient>().AsNoTracking().FirstOrDefaultAsync(p => p.UserId == UserId);
            if (patient == null) return NoContent();
            var r = await _db.Set<PsychologistRequest>().AsNoTracking()
                .Include(x => x.Psychologist).ThenInclude(p => p!.User)
                .Where(x => x.PatientId == patient.Id)
                .OrderByDescending(x => x.Created)
                .FirstOrDefaultAsync();
            if (r == null) return NoContent();
            return Ok(new MyPsychologistRequestDto
            {
                Id = r.Id,
                PsychologistId = r.PsychologistId,
                PsychologistName = r.Psychologist?.User == null ? null : $"{r.Psychologist.User.FirstName} {r.Psychologist.User.LastName}".Trim(),
                Reason = r.Reason,
                Status = r.Status.ToString(),
                Created = DateTime.SpecifyKind(r.Created, DateTimeKind.Utc)
            });
        }

        [HttpPost("requests")]
        [Authorize(Roles = "Patient")]
        public async Task<IActionResult> CreateRequest([FromBody] CreatePsychologistRequestDto body)
        {
            var patient = await _db.Set<Patient>().FirstOrDefaultAsync(p => p.UserId == UserId && !p.IsDeleted);
            if (patient == null) return StatusCode(403, "Only patients can ask for a psychologist.");
            if (patient.AssignedPsychologistId != null) return Conflict("You already have a psychologist.");
            if (await _db.Set<PsychologistRequest>().AnyAsync(r => r.PatientId == patient.Id && r.Status == RequestStatus.Active))
                return Conflict("You already have a request waiting.");
            if ((body.Reason?.Length ?? 0) > 1000) return BadRequest("Please keep the message under 1000 characters.");
            if (body.PsychologistId != null && !await _db.Set<Psychologist>().AnyAsync(p => p.PsychologistId == body.PsychologistId && p.IsAvailable))
                return BadRequest("This psychologist is not taking new patients.");

            var request = new PsychologistRequest
            {
                PatientId = patient.Id,
                PsychologistId = body.PsychologistId,
                Reason = string.IsNullOrWhiteSpace(body.Reason) ? null : body.Reason.Trim(),
                Status = RequestStatus.Active,
                Created = DateTime.UtcNow
            };
            _db.Set<PsychologistRequest>().Add(request);
            _db.Set<AuditLog>().Add(new AuditLog { UserId = UserId, ActionType = ActionType.Create, EntityName = "PsychologistRequest", NewValue = "Asked for a psychologist" });
            await _db.SaveChangesAsync();
            return Ok(new { request.Id });
        }

        [HttpDelete("requests/my")]
        [Authorize(Roles = "Patient")]
        public async Task<IActionResult> CancelRequest()
        {
            var patient = await _db.Set<Patient>().FirstOrDefaultAsync(p => p.UserId == UserId);
            var r = patient == null ? null : await _db.Set<PsychologistRequest>().FirstOrDefaultAsync(x => x.PatientId == patient.Id && x.Status == RequestStatus.Active);
            if (r == null) return NotFound();
            r.Status = RequestStatus.Cancelled;
            r.Updated = DateTime.UtcNow;
            r.UpdatedBy = UserType.Patient;
            r.UpdatedById = UserId;
            await _db.SaveChangesAsync();
            return NoContent();
        }

        // ---------- the psychologist's own profile ----------

        [HttpGet("me")]
        [Authorize(Roles = "Psychologist")]
        public async Task<IActionResult> Me()
        {
            var psy = await _db.Set<Psychologist>().AsNoTracking().Include(p => p.User).FirstOrDefaultAsync(p => p.UserId == UserId);
            return psy == null ? NotFound() : Ok(ToPublic(psy, await PatientCountsAsync()));
        }

        [HttpPut("me")]
        [Authorize(Roles = "Psychologist")]
        public async Task<IActionResult> UpdateMe([FromBody] UpdateMyPsychologistProfile body)
        {
            var psy = await _db.Set<Psychologist>().FirstOrDefaultAsync(p => p.UserId == UserId);
            if (psy == null) return NotFound();
            if ((body.Bio?.Length ?? 0) > 1500) return BadRequest("Please keep the bio under 1500 characters.");
            if (body.YearsOfExperience < 0 || body.YearsOfExperience > 70) return BadRequest("Years of experience must be between 0 and 70.");

            psy.Bio = (body.Bio ?? "").Trim();
            psy.YearsOfExperience = body.YearsOfExperience;
            psy.IsAvailable = body.IsAvailable;
            await _db.SaveChangesAsync();
            return Ok();
        }
    }
}
