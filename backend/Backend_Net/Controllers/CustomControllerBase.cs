using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;

namespace Backend_Net.Controllers
{
    [Route("api/[controller]")]
    [ApiController]

    // For later if we want to change versions 
    //[Route("api/v{version:apiVersion}/[controller]")]

    [AllowAnonymous]
    public class CustomControllerBase : ControllerBase
    {
    }
}
