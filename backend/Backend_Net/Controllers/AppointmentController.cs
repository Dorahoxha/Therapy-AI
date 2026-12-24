using Backend_Net.Abstract;
using Backend_Net.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Http.HttpResults;
using Backend_Net.DTO;

namespace Backend_Net.Controllers
{

    [ApiController]
    //[AllowAnonymous] , with this the request don't need authorization header jwt , should be only used for register/login
    [Route("api/[controller]")]
    public class AppointmentController : Controller
    {
        private readonly IEntitiesRepository<Appointment> _appointmentsRepo;
        private readonly IAppointmentService _appointmentService;

        public AppointmentController(IEntitiesRepository<Appointment> appointmentsRepo, IAppointmentService appointmentService)
        {
            _appointmentsRepo = appointmentsRepo;
            _appointmentService = appointmentService;
        }


        private int GetUserId() =>
        int.Parse(User.FindFirst("uid")!.Value);


        // one appoinmtnet
        [Authorize(Roles = "Psychologist,Admin")]
        [HttpGet("GetAppointmentForEdit/{id}")]
        public async Task<IActionResult> GetForEdit(int id)
        {
            int userId = GetUserId();
            Console.WriteLine($"Requested appointment id = {id}");

            var dto = await _appointmentService
                .GetByIdForPsychologistAsync(id, userId);

            if (dto == null)
                return NotFound();

            return Ok(dto);
        }

        

        // this is used for the reminder , it doesn't return date is just a reminder session type and name 

        // Kept for older app builds. It used to return EVERY user's appointments (dates only);
        // it now returns only the signed-in user's own, in the same shape as the role-specific endpoints.
        [HttpGet("GetAppointments")]
        public async Task<IActionResult> GetAppointments()
        {
            int userId = GetUserId();
            var list = User.IsInRole("Patient")
                ? await _appointmentService.GetByPatientAsync(userId)
                : await _appointmentService.GetByPsychologistAsync(userId);

            return Ok(list ?? new List<AppointmentCalendarDto>());
        }

        // Appointment List  GetPatientAppointments



        // Create 

        [Authorize(Roles = "Psychologist,Admin")]
        [HttpPost("CreateAppointment")]
        public async Task<IActionResult> Create([FromBody] CreateAppointmentDto dto)
        {
            int userId = GetUserId(); // uid = 7

            try
            {

                var appointment = await _appointmentService.CreateAsync(
                userId,
                dto.PatientId,
                dto.StartTime,
                dto.DurationMinutes);

                //return Ok(appointment);
                return Ok(new AppointmentDto
                {
                    Id = appointment.Id,
                    PatientId = appointment.PatientId!.Value,
                    PsychologistId = appointment.PsychologistId!.Value,
                    StartTime = appointment.StartTime,
                    EndTime = appointment.EndTime!.Value,
                    Status = appointment.Status
                });
            }
            catch (Exception ex)
            {
                //  THIS is what the UI will read
                return BadRequest(ex.Message);
            }

        }

        // Update 
        [Authorize(Roles = "Psychologist,Admin")]
        [HttpPut("UpdateAppointment/{id}")]

        public async Task<IActionResult> Update(int id, [FromBody] UpdateAppointmentDto dto)

        {
            int psychologistId = GetUserId();

            Appointment? appointment;
            try
            {
                appointment = await _appointmentService.UpdateAsync(id, psychologistId, dto.NewStartTime, dto.DurationMinutes);
            }
            catch (Exception ex)
            {
                return BadRequest(ex.Message);
            }

            if (appointment == null) return Forbid();

            return Ok(new AppointmentDto
            {
                Id = appointment.Id,
                PatientId = appointment.PatientId!.Value,
                PsychologistId = appointment.PsychologistId!.Value,
                StartTime = appointment.StartTime,
                EndTime = appointment.EndTime!.Value,
                Status = appointment.Status
            });
        }


        //Cancel 

        // Details for the psychologist's appointment screen
        [Authorize(Roles = "Psychologist")]
        [HttpGet("{id:int}/details")]
        public async Task<IActionResult> Details(int id)
        {
            var dto = await _appointmentService.GetDetailsForPsychologistAsync(id, GetUserId());
            return dto == null ? NotFound() : Ok(dto);
        }

        // Session status: start (check-in), complete, or mark as missed
        [Authorize(Roles = "Psychologist")]
        [HttpPut("{id:int}/check-in")]
        public Task<IActionResult> CheckIn(int id) => ChangeStatus(id, "check-in");

        [Authorize(Roles = "Psychologist")]
        [HttpPut("{id:int}/complete")]
        public Task<IActionResult> Complete(int id) => ChangeStatus(id, "complete");

        [Authorize(Roles = "Psychologist")]
        [HttpPut("{id:int}/no-show")]
        public Task<IActionResult> NoShow(int id) => ChangeStatus(id, "no-show");

        private async Task<IActionResult> ChangeStatus(int id, string action)
        {
            var (status, message) = await _appointmentService.ChangeStatusAsync(id, GetUserId(), action);
            return status == 200 ? Ok() : StatusCode(status, message);
        }

        [HttpDelete("CancelAppointment/{id}")]
        public async Task<IActionResult> Cancel(
        int id,
        [FromBody] CancelAppointmentDto dto
        )
        {
            int userId = GetUserId();

            var ok = await _appointmentService.CancelAsync(id, userId, dto.Reason);
            if (!ok) return Forbid();

            return Ok();
        }


        [Authorize(Roles = "Psychologist,Admin")]
        //// For Psychologist 
        [HttpGet("GetPsychologistAppointments")]
        public async Task<IActionResult> GetForPsychologist()
        {
            try
            {
                int psychologistUserId = GetUserId();

                var appointments = await _appointmentService
                    .GetByPsychologistAsync(psychologistUserId);

                // Always return an array
                return Ok(appointments ?? new List<AppointmentCalendarDto>());
            }
            catch (Exception ex)
            {
                // Log internally
                Console.WriteLine(ex);

                // UI-safe error
                return StatusCode(500, new
                {
                    message = "Failed to load psychologist appointments"
                });
            }
        }

        [Authorize(Roles="Patient")]
        [HttpGet("GetPatientAppointments")]
        public async Task<IActionResult> GetForPatient()
        {
            try
            {
                int patientUserId = GetUserId();

                var appointments = await _appointmentService
                    .GetByPatientAsync(patientUserId);

                return Ok(appointments ?? new List<AppointmentCalendarDto>());
            }
            catch (Exception ex)
            {
                Console.WriteLine(ex);

                return StatusCode(500, new
                {
                    message = "Failed to load patient appointments"
                });
            }
        }

    }

}