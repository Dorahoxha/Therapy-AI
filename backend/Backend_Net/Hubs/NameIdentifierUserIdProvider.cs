    using Microsoft.AspNetCore.SignalR;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;



public class NameIdentifierUserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection)
    {
        // because your JWT uses "sub" as the userId
        return connection.User?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
    }
}

