using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Backend_Net.Services.Interfaces;
using System.Security.Claims;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/patients")]
    [Authorize(Roles = "Psychologist")] // admins use /api/admin (accounts only, no clinical data)
    public class PatientsController : ControllerBase
    {
        private readonly IPatientService _patientService;

        public PatientsController(IPatientService patientService)
        {
            _patientService = patientService;
        }

        [HttpGet("my-patients")]
        public async Task<IActionResult> GetMyPatients()
        {
            Console.WriteLine("my patient breakpoint is hit ");
            var psychologistUserId = int.Parse(
                User.FindFirst("uid")!.Value
            );

            var patients = await _patientService
                .GetPatientsForPsychologistAsync(psychologistUserId);

            return Ok(patients);
        }

        public class AssignPatientRequest { public string Email { get; set; } = ""; }

        // Take a registered patient into care by email (this is how a new patient becomes "my patient").
        [HttpPost("assign")]
        [Authorize(Roles = "Psychologist")]
        public async Task<IActionResult> Assign([FromBody] AssignPatientRequest request)
        {
            var userId = int.Parse(User.FindFirst("uid")!.Value);
            var (status, message, patientId) = await _patientService.AssignByEmailAsync(request.Email, userId);
            return status == 200 ? Ok(new { patientId, message }) : StatusCode(status, message);
        }

        // One patient's profile for the details screen. Only the patient's own psychologist (or an admin) gets it.
        [HttpGet("{patientId:int}")]
        public async Task<IActionResult> GetPatient(int patientId)
        {
            var userId = int.Parse(User.FindFirst("uid")!.Value);
            var role = User.FindFirstValue(ClaimTypes.Role) ?? "";
            var details = await _patientService.GetPatientDetailsAsync(patientId, userId, role);
            return details == null ? NotFound() : Ok(details);
        }
    }

}
