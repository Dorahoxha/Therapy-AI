using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/mindfulness")]
    [Authorize]
    public class MindfulnessController : ControllerBase
    {
        // Uploaded video/audio can be large (default request limit is ~28 MB)
        private const long MaxUploadBytes = 200L * 1024 * 1024;

        private readonly IMindfulnessService _service;

        public MindfulnessController(IMindfulnessService service)
        {
            _service = service;
        }

        // ---------- Browse ----------

        [HttpGet("exercises")]
        public Task<IActionResult> GetExercises() =>
            Run(async () => Ok(await _service.GetPublishedAsync(BaseUrl)));

        [HttpGet("exercises/{id:int}")]
        public Task<IActionResult> GetExercise(int id) =>
            Run(async () => Ok(await _service.GetDetailsAsync(id, GetRole(), BaseUrl)));

        // ---------- Management ----------

        [HttpGet("exercises/manage")]
        [Authorize(Roles = "Psychologist,Admin")]
        public Task<IActionResult> Manage([FromQuery] bool mine = true) =>
            Run(async () => Ok(await _service.GetForManagementAsync(GetUserId(), GetRole(), mine, BaseUrl)));

        [HttpPost("exercises")]
        [Authorize(Roles = "Psychologist,Admin")]
        public Task<IActionResult> Create([FromBody] SaveMindfulnessExerciseRequest request) =>
            Run(async () => Ok(await _service.CreateAsync(GetUserId(), request, BaseUrl)));

        [HttpPut("exercises/{id:int}")]
        [Authorize(Roles = "Psychologist,Admin")]
        public Task<IActionResult> Update(int id, [FromBody] SaveMindfulnessExerciseRequest request) =>
            Run(async () => Ok(await _service.UpdateAsync(id, GetUserId(), GetRole(), request, BaseUrl)));

        [HttpPatch("exercises/{id:int}/publish")]
        [Authorize(Roles = "Admin")]
        public Task<IActionResult> Publish(int id, [FromQuery] bool publish = true) =>
            Run(async () => { await _service.SetPublishedAsync(id, GetUserId(), publish); return Ok(); });

        [HttpDelete("exercises/{id:int}")]
        [Authorize(Roles = "Psychologist,Admin")]
        public Task<IActionResult> Delete(int id) =>
            Run(async () => { await _service.DeleteAsync(id, GetUserId(), GetRole()); return Ok(); });

        [HttpPost("exercises/{id:int}/upload")]
        [Authorize(Roles = "Psychologist,Admin")]
        [RequestSizeLimit(MaxUploadBytes)]
        [RequestFormLimits(MultipartBodyLengthLimit = MaxUploadBytes)]
        public Task<IActionResult> Upload(int id, IFormFile file) =>
            Run(async () => Ok(await _service.UploadMediaAsync(id, GetUserId(), GetRole(), file, BaseUrl)));

        // ---------- Patient sessions ----------

        [HttpPost("exercises/{exerciseId:int}/sessions/start")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> StartSession(int exerciseId) =>
            Run(async () => Ok(await _service.StartSessionAsync(exerciseId, GetUserId())));

        [HttpPost("sessions/{sessionId:int}/complete")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> CompleteSession(int sessionId, [FromBody] CompleteMindfulSessionRequest request) =>
            Run(async () => { await _service.CompleteSessionAsync(sessionId, GetUserId(), request); return Ok(); });

        [HttpGet("my-sessions")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> MySessions([FromQuery] DateTime? from, [FromQuery] DateTime? to) =>
            Run(async () => Ok(await _service.GetMySessionsAsync(GetUserId(), from, to)));

        [HttpGet("my-progress")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> MyProgress([FromQuery] DateTime? from, [FromQuery] DateTime? to) =>
            Run(async () => Ok(await _service.GetMyProgressAsync(GetUserId(), from, to)));

        // ---------- Helpers ----------

        // Built from the request so links keep working when the PC's IP changes.
        private string BaseUrl => $"{Request.Scheme}://{Request.Host}";

        private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
        {
            try
            {
                return await action();
            }
            catch (MindfulnessException ex)
            {
                return StatusCode(ex.StatusCode, ex.Message);
            }
        }

        // The token's NameIdentifier can hold the email, so prefer the explicit "uid" claim.
        private int GetUserId()
        {
            var raw = User.FindFirstValue("uid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(raw, out var id) ? id : throw new MindfulnessException(401, "User id missing from token.");
        }

        private string GetRole() => User.FindFirstValue(ClaimTypes.Role) ?? "";
    }
}
