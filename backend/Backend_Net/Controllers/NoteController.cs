using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Components.Forms;
using Microsoft.AspNetCore.Mvc;
using System.Diagnostics.Metrics;
using System.Security.Claims;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Psychologist")]

    //Psychologist writes draft

    //Psychologist edits during/after session

    //Psychologist locks the note

    //Note becomes permanent record
    public class NotesController : ControllerBase
    {
        private readonly INoteService _noteService;


        public NotesController(INoteService noteService)
        {
            _noteService = noteService;
        }

        // 🔹 Create a new note
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateNoteDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var psychologistId = GetUserId();
            try
            {
                await _noteService.CreateAsync(dto, psychologistId);
            }
            catch (NoteAccessException ex)
            {
                return StatusCode(403, ex.Message);
            }
            return Ok();
        }

        // 🔹 Get all notes for a patient
        [HttpGet("patient/{patientId}")]
        public async Task<IActionResult> GetByPatient(int patientId)
        {
            var notes = await _noteService.GetByPatientAsync(patientId, GetUserId());
            return notes == null ? StatusCode(403, "This patient is not in your care.") : Ok(notes);
        }

        // Get all notes from an appointment
        [HttpGet("appointment/{appointmentId}")]
        public async Task<IActionResult> GetByAppointment(int appointmentId)
        {
            var notes = await _noteService.GetByAppointmentAsync(appointmentId, GetUserId());
            return notes == null ? NotFound() : Ok(notes);
        }


        [HttpGet("my-patients")]
        public async Task<IActionResult> GetMyPatients()
        {
            var psychologistUserId = GetUserId();
            var patients = await _noteService.GetMyPatientsAsync(psychologistUserId);
            return Ok(patients);
        }


        // 🔹 Update a note (only if not locked)
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateNoteDto dto)
        {
            var psychologistId = GetUserId();

            var success = await _noteService.UpdateAsync(id, dto, psychologistId);

            if (!success)
                return BadRequest("Note is locked or not found.");

            return Ok();
        }

        // 🔹 Lock a note (cannot be edited after)
        [HttpPost("{id}/lock")]
        public async Task<IActionResult> Lock(int id)
        {
            var psychologistId = GetUserId();

            var success = await _noteService.LockAsync(id, psychologistId);

            if (!success)
                return BadRequest("Note not found or already locked.");

            return Ok();
        }

        // 🔹 Delete a note (Admin or owning Psychologist, if not locked)
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var userId = GetUserId();

            var role = User.FindFirstValue(ClaimTypes.Role);

            var success = await _noteService.DeleteAsync(id, userId, role);

            if (!success)
                return BadRequest("Note cannot be deleted.");

            return Ok();
        }


        // 🔹 Helpers
        private int GetUserId()
        {
            // NameIdentifier can be the email in these tokens; the numeric user id is the "uid" claim
            return int.Parse(User.FindFirstValue("uid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        }
    }
}
