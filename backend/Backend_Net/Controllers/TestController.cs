using Backend_Net.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Backend_Net.Entities;
using Backend_Net.DTO;
using System.Diagnostics.Eventing.Reader;
using Backend_Net.Services.Interfaces;
using System.Security.Claims;

namespace Backend_Net.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    
    [Backend_Net.Helper.DevelopmentOnly] // test endpoints only exist in Development
    public class TestController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;

        public TestController(UserManager<ApplicationUser> userManager)
        {
            _userManager = userManager;
        }


        [HttpGet("protected")]
        // Only accessible with a valid JWT
        public IActionResult GetProtectedData()
        {
            return Ok(new { Message = "You accessed a protected endpoint!" });
        }


        [Authorize(Roles = "Admin")]
        [HttpGet("admin/dashboard")]
        public IActionResult AdminData() => Ok("Admin area");


        [Authorize(Roles = "Psychologist,Admin")]
        [HttpGet("therapy/panel")]
        public IActionResult Therapist() => Ok("Doctor or admin only");

        [Authorize(Roles = "Patient")]
        [HttpGet("patient/data")]
        public IActionResult PatientArea() => Ok("patient only");


    }




}
