using Backend_Net.DTO;
using Backend_Net.Entities;

//using Backend_Net.Identity;
using System.Security.Claims;

namespace Backend_Net.Services.Interfaces
{
    public interface IJwtService
    {
        AuthenticationResponse CreateJwtToken(ApplicationUser user);

        ClaimsPrincipal GetPrincipalFromJwtToken(string? token);
    }
}
