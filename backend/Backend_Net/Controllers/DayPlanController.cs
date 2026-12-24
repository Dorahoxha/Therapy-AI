using System.Globalization;
using System.Security.Claims;
using Backend_Net.DTO;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/dayplan")]
    [Authorize]
    public class DayPlanController : ControllerBase
    {
        private readonly IDayPlanService _service;

        public DayPlanController(IDayPlanService service) => _service = service;

        // ---------- patient: own plans ----------

        [HttpGet("my/{date}")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> GetMine(string date) =>
            Run(async () => Ok(await _service.GetMineAsync(GetUserId(), ParseDate(date))));

        [HttpPut("my/{date}")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> SaveMine(string date, [FromBody] SaveDayPlanRequest request) =>
            Run(async () => Ok(await _service.SaveMineAsync(GetUserId(), ParseDate(date), request)));

        [HttpGet("my/summary")]
        [Authorize(Roles = "Patient")]
        public Task<IActionResult> MySummary([FromQuery] int days = 30) =>
            Run(async () => Ok(await _service.GetMySummaryAsync(GetUserId(), days)));

        // ---------- psychologist / admin ----------

        [HttpGet("patient/{patientId:int}/summary")]
        [Authorize(Roles = "Psychologist")]
        public Task<IActionResult> PatientSummary(int patientId, [FromQuery] int days = 30) =>
            Run(async () => Ok(await _service.GetPatientSummaryAsync(patientId, GetUserId(), GetRole(), days)));

        // ---------- helpers ----------

        private static DateOnly ParseDate(string value) =>
            DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d)
                ? d
                : throw new DayPlanException(400, "Date must be yyyy-MM-dd.");

        private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
        {
            try { return await action(); }
            catch (DayPlanException ex) { return StatusCode(ex.StatusCode, ex.Message); }
        }

        private int GetUserId()
        {
            var raw = User.FindFirstValue("uid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(raw, out var id) ? id : throw new DayPlanException(401, "User id missing from token.");
        }

        private string GetRole() => User.FindFirstValue(ClaimTypes.Role) ?? "";
    }
}
