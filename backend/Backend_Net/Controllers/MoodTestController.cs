using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/moodtest")]
    [Authorize]
    public class MoodTestController : ControllerBase
    {
        private readonly IMoodTestService _service;

        public MoodTestController(IMoodTestService service)
        {
            _service = service;
        }

        // ---------- Template ----------

        // Any signed-in user: patients fill it, psychologists edit it.
        [HttpGet("template/active")]
        public async Task<IActionResult> GetActiveTemplate()
        {
            var template = await _service.GetActiveTemplateAsync();
            return template == null ? NotFound("No active template.") : Ok(template);
        }

        [HttpPost("template")]
        [Authorize(Roles = "Psychologist,Admin")]
        public Task<IActionResult> CreateTemplate([FromBody] MoodTemplateUpsertDto dto) =>
            Run(async () => Ok(new { id = await _service.CreateTemplateAsync(dto) }));

        [HttpPut("template/{id:int}")]
        [Authorize(Roles = "Psychologist,Admin")]
        public Task<IActionResult> UpdateTemplate(int id, [FromBody] MoodTemplateUpsertDto dto) =>
            Run(async () => { await _service.UpdateTemplateAsync(id, dto); return Ok(new { id }); });

        [HttpDelete("template/{id:int}")]
        [Authorize(Roles = "Psychologist,Admin")]
        public Task<IActionResult> DeleteTemplate(int id) =>
            Run(async () => { await _service.DeleteTemplateAsync(id, GetUserId()); return Ok(); });

        // ---------- Patient check-in ----------

        [HttpGet("today/status/{templateId:int}")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> TodayStatus(int templateId) =>
            Run(async () => Ok(await _service.GetTodayStatusAsync(GetUserId(), templateId)));

        [HttpPost("submit")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> Submit([FromBody] MoodSubmitDto dto) =>
            Run(async () => Ok(await _service.SubmitAsync(GetUserId(), dto)));

        // ---------- Results ----------

        [HttpGet("result/{resultId:int}")]
        public Task<IActionResult> GetResult(int resultId) =>
            Run(async () => Ok(await _service.GetResultAsync(resultId, GetUserId(), GetRole())));

        // The signed-in patient's own history (the patient app does not know its own patient id).
        [HttpGet("my/history")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> GetMyHistory() =>
            Run(async () => Ok(await _service.GetMyHistoryAsync(GetUserId())));

        [HttpGet("patient/{patientId:int}/history")]
        public Task<IActionResult> GetHistory(int patientId) =>
            Run(async () => Ok(await _service.GetHistoryAsync(patientId, GetUserId(), GetRole())));

        // ---------- Helpers ----------

        private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
        {
            try
            {
                return await action();
            }
            catch (MoodTestException ex)
            {
                return StatusCode(ex.StatusCode, ex.Message);
            }
        }

        // The token's NameIdentifier can hold the email, so prefer the explicit "uid" claim.
        private int GetUserId()
        {
            var raw = User.FindFirstValue("uid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(raw, out var id) ? id : throw new MoodTestException(401, "User id missing from token.");
        }
        private string GetRole() => User.FindFirstValue(ClaimTypes.Role) ?? "";
    }
}
