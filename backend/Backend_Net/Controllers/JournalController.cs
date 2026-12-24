using System.Security.Claims;
using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/journal")]
    [Authorize]
    public class JournalController : ControllerBase
    {
        private readonly IJournalService _service;

        public JournalController(IJournalService service) => _service = service;

        // ---------- patient: own journal ----------

        [HttpGet("my")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> List([FromQuery] string? search) =>
            Run(async () => Ok(await _service.GetMineAsync(GetUserId(), search)));

        [HttpGet("my/{id:int}")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> Get(int id) =>
            Run(async () => Ok(await _service.GetMineAsync(GetUserId(), id)));

        [HttpPost("my")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> Create([FromBody] SaveJournalRequest request) =>
            Run(async () => Ok(await _service.CreateAsync(GetUserId(), request)));

        [HttpPut("my/{id:int}")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> Update(int id, [FromBody] SaveJournalRequest request) =>
            Run(async () => Ok(await _service.UpdateAsync(GetUserId(), id, request)));

        [HttpDelete("my/{id:int}")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> Delete(int id) =>
            Run(async () => { await _service.DeleteAsync(GetUserId(), id); return NoContent(); });

        // ---------- psychologist / admin: shared entries only ----------

        [HttpGet("patient/{patientId:int}/shared")]
        [Authorize(Roles = "Psychologist")]
        public Task<IActionResult> Shared(int patientId) =>
            Run(async () => Ok(await _service.GetSharedForPatientAsync(patientId, GetUserId(), GetRole())));

        // ---------- helpers ----------

        private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
        {
            try { return await action(); }
            catch (JournalException ex) { return StatusCode(ex.StatusCode, ex.Message); }
        }

        private int GetUserId()
        {
            var raw = User.FindFirstValue("uid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(raw, out var id) ? id : throw new JournalException(401, "User id missing from token.");
        }

        private string GetRole() => User.FindFirstValue(ClaimTypes.Role) ?? "";
    }
}
