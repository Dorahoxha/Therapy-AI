using System.Security.Claims;
using System.Security.Cryptography;
using Backend_Net.Context;
using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Backend_Net.Services.Interfaces;

namespace Backend_Net.Controllers
{
    /// <summary>
    /// Running the clinic's accounts: overview, psychologists, patient assignment, deactivation, password resets.
    /// The admin never sees clinical data (check-ins, notes, journals, plans).
    /// </summary>
    [ApiController]
    [Route("api/admin")]
    [Authorize(Roles = "Admin")]
    public class AdminController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly UserManager<ApplicationUser> _users;
        private readonly INotificationService _notifications;

        public AdminController(ApplicationDbContext db, UserManager<ApplicationUser> users, INotificationService notifications)
        {
            _db = db;
            _users = users;
            _notifications = notifications;
        }

        /// <summary>Who did what, kept in AuditLogs (saved with the next SaveChanges).</summary>
        private void Audit(ActionType action, string entity, int? entityId, string description) =>
            _db.Set<AuditLog>().Add(new AuditLog
            {
                UserId = CurrentUserId,
                ActionType = action,
                EntityName = entity,
                EntityId = entityId,
                NewValue = description,
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString()
            });

        private static string NameOf(ApplicationUser? u) => u == null ? "?" : $"{u.FirstName} {u.LastName}".Trim();

        private int CurrentUserId => int.Parse(User.FindFirstValue("uid")!);

        // ---------- overview ----------

        [HttpGet("overview")]
        public async Task<IActionResult> Overview()
        {
            var now = DateTime.Now;
            var weekStart = now.Date.AddDays(-(((int)now.DayOfWeek + 6) % 7));
            var weekEnd = weekStart.AddDays(7);
            var lockedNow = DateTimeOffset.UtcNow;

            return Ok(new AdminOverviewDto
            {
                Patients = await _db.Set<Patient>().CountAsync(p => !p.IsDeleted),
                Psychologists = await _db.Set<Psychologist>().CountAsync(),
                PatientsWithoutPsychologist = await _db.Set<Patient>().CountAsync(p => !p.IsDeleted && p.AssignedPsychologistId == null),
                ExercisesWaiting = await _db.Set<MindfulnessExercise>().CountAsync(e => !e.IsDeleted && !e.IsPublished),
                DeactivatedAccounts = await _users.Users.CountAsync(u => u.LockoutEnd != null && u.LockoutEnd > lockedNow),
                SessionsThisWeek = await _db.Set<Appointment>().CountAsync(a =>
                    a.StartTime >= weekStart && a.StartTime < weekEnd && a.Status != AppointmentStatus.Cancelled),
                PendingRequests = await _db.Set<PsychologistRequest>().CountAsync(r => r.Status == RequestStatus.Active)
            });
        }

        // ---------- users ----------

        [HttpGet("users")]
        public async Task<IActionResult> Users([FromQuery] string? role, [FromQuery] string? search)
        {
            var q = _users.Users.AsNoTracking();
            if (Enum.TryParse<UserType>(role, true, out var type)) q = q.Where(u => u.UserType == type);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim();
                q = q.Where(u => (u.FirstName + " " + u.LastName).Contains(s) || (u.Email != null && u.Email.Contains(s)));
            }

            var users = await q.OrderBy(u => u.FirstName).ThenBy(u => u.LastName).Take(300).ToListAsync();
            var ids = users.Select(u => u.Id).ToList();

            var patients = await _db.Set<Patient>().AsNoTracking()
                .Where(p => ids.Contains(p.UserId))
                .Select(p => new { p.Id, p.UserId, p.AssignedPsychologistId })
                .ToListAsync();
            var psychologists = await _db.Set<Psychologist>().AsNoTracking()
                .Include(p => p.User)
                .ToListAsync();
            var counts = await _db.Set<Patient>().AsNoTracking()
                .Where(p => p.AssignedPsychologistId != null && !p.IsDeleted)
                .GroupBy(p => p.AssignedPsychologistId!.Value)
                .Select(g => new { Id = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Id, x => x.Count);

            var now = DateTimeOffset.UtcNow;
            return Ok(users.Select(u =>
            {
                var patient = patients.FirstOrDefault(p => p.UserId == u.Id);
                var assigned = patient?.AssignedPsychologistId == null ? null : psychologists.FirstOrDefault(p => p.PsychologistId == patient.AssignedPsychologistId);
                var own = psychologists.FirstOrDefault(p => p.UserId == u.Id);
                return new AdminUserDto
                {
                    UserId = u.Id,
                    FullName = $"{u.FirstName} {u.LastName}".Trim(),
                    Email = u.Email,
                    Role = u.UserType.ToString(),
                    IsActive = !(u.LockoutEnd != null && u.LockoutEnd > now),
                    CreatedAt = DateTime.SpecifyKind(u.CreatedAt, DateTimeKind.Utc),
                    PatientId = patient?.Id,
                    PsychologistId = patient?.AssignedPsychologistId,
                    PsychologistName = assigned?.User == null ? null : $"{assigned.User.FirstName} {assigned.User.LastName}".Trim(),
                    OwnPsychologistId = own?.PsychologistId,
                    PatientCount = own == null ? null : counts.GetValueOrDefault(own.PsychologistId)
                };
            }));
        }

        // ---------- psychologists ----------

        [HttpPost("psychologists")]
        public async Task<IActionResult> CreatePsychologist([FromBody] CreatePsychologistRequest r)
        {
            var email = (r.Email ?? "").Trim();
            if (string.IsNullOrWhiteSpace(r.FirstName) || string.IsNullOrWhiteSpace(r.LastName))
                return BadRequest("First and last name are required.");
            if (!email.Contains('@')) return BadRequest("Enter a valid email address.");
            if (await _users.FindByEmailAsync(email) != null) return Conflict("An account with this email already exists.");

            var user = new ApplicationUser
            {
                UserName = email,
                Email = email,
                FirstName = r.FirstName.Trim(),
                LastName = r.LastName.Trim(),
                UserType = UserType.Psychologist,
                EmailConfirmed = true,
                MustChangePassword = true   // they choose their own password at first sign-in
            };
            var password = TemporaryPassword();
            var created = await _users.CreateAsync(user, password);
            if (!created.Succeeded) return BadRequest(string.Join(" ", created.Errors.Select(e => e.Description)));

            _db.Set<Psychologist>().Add(new Psychologist { UserId = user.Id });
            Audit(ActionType.Create, "Psychologist", user.Id, $"Created psychologist account {NameOf(user)} ({email})");
            await _db.SaveChangesAsync();

            return Ok(new TemporaryPasswordDto { Email = email, TemporaryPassword = password });
        }

        // ---------- patients ----------

        [HttpPut("patients/{patientId:int}/psychologist")]
        public async Task<IActionResult> AssignPsychologist(int patientId, [FromBody] AssignPsychologistRequest r)
        {
            var patient = await _db.Set<Patient>().FirstOrDefaultAsync(p => p.Id == patientId && !p.IsDeleted);
            if (patient == null) return NotFound("Patient not found.");

            if (r.PsychologistId != null)
            {
                var exists = await _db.Set<Psychologist>().AnyAsync(p => p.PsychologistId == r.PsychologistId);
                if (!exists) return NotFound("Psychologist not found.");

                // open the chat between them, so they can talk right away
                var hasChat = await _db.Set<ChatSession>().AnyAsync(c => c.PatientId == patientId && c.PsychologistId == r.PsychologistId);
                if (!hasChat)
                    _db.Set<ChatSession>().Add(new ChatSession
                    {
                        PatientId = patientId,
                        PsychologistId = r.PsychologistId,
                        SessionType = SessionType.Psychologist,
                        Status = ChatStatus.Active,
                        CreatedAt = DateTime.UtcNow
                    });
            }

            patient.AssignedPsychologistId = r.PsychologistId;
            await AuditAssignmentAsync(patient, r.PsychologistId);
            await _db.SaveChangesAsync();
            await NotifyAssignmentAsync(patient, r.PsychologistId);
            return Ok();
        }

        // ---------- accounts ----------

        [HttpPost("users/{userId:int}/deactivate")]
        public async Task<IActionResult> Deactivate(int userId)
        {
            if (userId == CurrentUserId) return BadRequest("You cannot deactivate your own account.");
            var user = await _users.FindByIdAsync(userId.ToString());
            if (user == null) return NotFound();

            await _users.SetLockoutEnabledAsync(user, true);
            await _users.SetLockoutEndDateAsync(user, DateTimeOffset.MaxValue);
            // end the current login: the refresh token no longer works
            user.RefreshToken = null;
            await _users.UpdateAsync(user);
            Audit(ActionType.Update, "User", user.Id, $"Deactivated {NameOf(user)}");
            await _db.SaveChangesAsync();
            return Ok();
        }

        [HttpPost("users/{userId:int}/activate")]
        public async Task<IActionResult> Activate(int userId)
        {
            var user = await _users.FindByIdAsync(userId.ToString());
            if (user == null) return NotFound();
            await _users.SetLockoutEndDateAsync(user, null);
            await _users.ResetAccessFailedCountAsync(user);
            Audit(ActionType.Update, "User", user.Id, $"Reactivated {NameOf(user)}");
            await _db.SaveChangesAsync();
            return Ok();
        }

        [HttpPost("users/{userId:int}/reset-password")]
        public async Task<IActionResult> ResetPassword(int userId)
        {
            var user = await _users.FindByIdAsync(userId.ToString());
            if (user == null) return NotFound();

            var password = TemporaryPassword();
            // remove + add works without a reset-token provider
            if (await _users.HasPasswordAsync(user))
            {
                var removed = await _users.RemovePasswordAsync(user);
                if (!removed.Succeeded) return BadRequest(string.Join(" ", removed.Errors.Select(e => e.Description)));
            }
            var result = await _users.AddPasswordAsync(user, password);
            if (!result.Succeeded) return BadRequest(string.Join(" ", result.Errors.Select(e => e.Description)));

            user.RefreshToken = null;          // sign out other devices
            user.MustChangePassword = true;    // the temporary password works only until they choose their own
            await _users.UpdateAsync(user);
            Audit(ActionType.Update, "User", user.Id, $"Reset the password of {NameOf(user)}");
            await _db.SaveChangesAsync();
            return Ok(new TemporaryPasswordDto { Email = user.Email ?? "", TemporaryPassword = password });
        }

        // ---------- edit an account ----------

        [HttpPut("users/{userId:int}")]
        public async Task<IActionResult> UpdateUser(int userId, [FromBody] UpdateUserRequest r)
        {
            var user = await _users.FindByIdAsync(userId.ToString());
            if (user == null) return NotFound();
            var email = (r.Email ?? "").Trim();
            if (string.IsNullOrWhiteSpace(r.FirstName)) return BadRequest("The first name is required.");
            if (!email.Contains('@')) return BadRequest("Enter a valid email address.");

            var before = $"{NameOf(user)} ({user.Email})";
            if (!string.Equals(email, user.Email, StringComparison.OrdinalIgnoreCase))
            {
                var other = await _users.FindByEmailAsync(email);
                if (other != null && other.Id != user.Id) return Conflict("Another account already uses this email.");
                await _users.SetEmailAsync(user, email);
                await _users.SetUserNameAsync(user, email);   // people sign in with their email
            }
            user.FirstName = r.FirstName.Trim();
            user.LastName = (r.LastName ?? "").Trim();
            var result = await _users.UpdateAsync(user);
            if (!result.Succeeded) return BadRequest(string.Join(" ", result.Errors.Select(e => e.Description)));

            Audit(ActionType.Update, "User", user.Id, $"Edited {before} → {NameOf(user)} ({user.Email})");
            await _db.SaveChangesAsync();
            return Ok();
        }

        // ---------- audit log ----------

        [HttpGet("audit")]
        public async Task<IActionResult> AuditLog([FromQuery] int take = 100)
        {
            take = Math.Clamp(take, 10, 500);
            var rows = await _db.Set<AuditLog>().AsNoTracking()
                .Include(a => a.User)
                .OrderByDescending(a => a.CreatedAt)
                .Take(take)
                .ToListAsync();
            return Ok(rows.Select(a => new AuditEntryDto
            {
                Id = a.Id,
                At = DateTime.SpecifyKind(a.CreatedAt, DateTimeKind.Utc),
                Actor = a.User == null ? "System" : NameOf(a.User),
                Action = a.ActionType.ToString(),
                Target = a.EntityName == null ? null : $"{a.EntityName}{(a.EntityId != null ? $" #{a.EntityId}" : "")}",
                Description = a.NewValue
            }));
        }

        // ---------- patients asking for a psychologist ----------

        [HttpGet("requests")]
        public async Task<IActionResult> Requests([FromQuery] string? status = "Active")
        {
            var q = _db.Set<PsychologistRequest>().AsNoTracking()
                .Include(r => r.Patient).ThenInclude(p => p!.User)
                .Include(r => r.Psychologist).ThenInclude(p => p!.User)
                .AsQueryable();
            if (Enum.TryParse<RequestStatus>(status, true, out var s)) q = q.Where(r => r.Status == s);

            var rows = await q.OrderByDescending(r => r.Created).Take(200).ToListAsync();
            return Ok(rows.Select(r => new PsychologistRequestDto
            {
                Id = r.Id,
                PatientId = r.PatientId ?? 0,
                PatientName = NameOf(r.Patient?.User),
                PsychologistId = r.PsychologistId,
                PsychologistName = r.Psychologist?.User == null ? null : NameOf(r.Psychologist.User),
                Reason = r.Reason,
                Status = r.Status.ToString(),
                Created = DateTime.SpecifyKind(r.Created, DateTimeKind.Utc)
            }));
        }

        [HttpPost("requests/{id:int}/approve")]
        public async Task<IActionResult> ApproveRequest(int id, [FromBody] ApproveRequest body)
        {
            var request = await _db.Set<PsychologistRequest>().FirstOrDefaultAsync(r => r.Id == id);
            if (request == null) return NotFound();
            if (request.Status != RequestStatus.Active) return Conflict("This request was already handled.");
            var patient = await _db.Set<Patient>().FirstOrDefaultAsync(p => p.Id == request.PatientId && !p.IsDeleted);
            if (patient == null) return NotFound("Patient not found.");
            if (!await _db.Set<Psychologist>().AnyAsync(p => p.PsychologistId == body.PsychologistId)) return NotFound("Psychologist not found.");

            patient.AssignedPsychologistId = body.PsychologistId;
            if (!await _db.Set<ChatSession>().AnyAsync(c => c.PatientId == patient.Id && c.PsychologistId == body.PsychologistId))
                _db.Set<ChatSession>().Add(new ChatSession
                {
                    PatientId = patient.Id,
                    PsychologistId = body.PsychologistId,
                    SessionType = SessionType.Psychologist,
                    Status = ChatStatus.Active,
                    CreatedAt = DateTime.UtcNow
                });

            request.Status = RequestStatus.Approved;
            request.Updated = DateTime.UtcNow;
            request.UpdatedBy = UserType.Admin;
            request.UpdatedById = CurrentUserId;
            await AuditAssignmentAsync(patient, body.PsychologistId, "from the patient's request");
            await _db.SaveChangesAsync();
            await NotifyAssignmentAsync(patient, body.PsychologistId);
            return Ok();
        }

        [HttpPost("requests/{id:int}/decline")]
        public async Task<IActionResult> DeclineRequest(int id, [FromBody] DeclineRequest body)
        {
            var request = await _db.Set<PsychologistRequest>().Include(r => r.Patient).FirstOrDefaultAsync(r => r.Id == id);
            if (request == null) return NotFound();
            if (request.Status != RequestStatus.Active) return Conflict("This request was already handled.");

            request.Status = RequestStatus.Rejected;
            request.Updated = DateTime.UtcNow;
            request.UpdatedBy = UserType.Admin;
            request.UpdatedById = CurrentUserId;
            Audit(ActionType.Update, "PsychologistRequest", request.Id, $"Declined a psychologist request{(string.IsNullOrWhiteSpace(body.Reason) ? "" : $": {body.Reason!.Trim()}")}");
            await _db.SaveChangesAsync();

            if (request.Patient != null)
                await _notifications.CreateAndSendAsync(request.Patient.UserId, "Your request was not approved",
                    string.IsNullOrWhiteSpace(body.Reason) ? "Please contact the clinic for help finding a psychologist." : body.Reason!.Trim(),
                    NotificationType.General, request.Id, "PsychologistRequest");
            return Ok();
        }

        private async Task AuditAssignmentAsync(Patient patient, int? psychologistId, string? note = null)
        {
            var patientUser = await _users.FindByIdAsync(patient.UserId.ToString());
            var psy = psychologistId == null ? null : await _db.Set<Psychologist>().Include(p => p.User).FirstOrDefaultAsync(p => p.PsychologistId == psychologistId);
            Audit(ActionType.Update, "Patient", patient.Id,
                psychologistId == null
                    ? $"Removed the psychologist of {NameOf(patientUser)}"
                    : $"Assigned {NameOf(patientUser)} to {NameOf(psy?.User)}{(note == null ? "" : $" ({note})")}");
        }

        private async Task NotifyAssignmentAsync(Patient patient, int? psychologistId)
        {
            if (psychologistId == null) return;
            var psy = await _db.Set<Psychologist>().Include(p => p.User).FirstOrDefaultAsync(p => p.PsychologistId == psychologistId);
            var patientUser = await _users.FindByIdAsync(patient.UserId.ToString());
            if (psy?.User == null || patientUser == null) return;
            await _notifications.CreateAndSendAsync(patient.UserId, "You have a psychologist",
                $"{NameOf(psy.User)} is now your psychologist. You can message them from Home.", NotificationType.General, psy.PsychologistId, "Psychologist");
            await _notifications.CreateAndSendAsync(psy.UserId, "New patient",
                $"{NameOf(patientUser)} is now in your care.", NotificationType.General, patient.Id, "Patient");
        }

        // Readable but strong: e.g. "Calm-7342-Ruvo!" (upper, lower, digit, symbol for Identity's rules)
        private static string TemporaryPassword()
        {
            string[] words = { "Calm", "River", "Light", "Cedar", "Ocean", "Maple", "Stone", "Breeze", "Harbor", "Meadow" };
            const string letters = "abcdefghjkmnpqrstuvwxyz";
            var word = words[RandomNumberGenerator.GetInt32(words.Length)];
            var digits = RandomNumberGenerator.GetInt32(1000, 10000);
            var tail = string.Concat(Enumerable.Range(0, 4).Select(_ => letters[RandomNumberGenerator.GetInt32(letters.Length)]));
            return $"{word}-{digits}-{char.ToUpper(tail[0])}{tail[1..]}!";
        }
    }
}
