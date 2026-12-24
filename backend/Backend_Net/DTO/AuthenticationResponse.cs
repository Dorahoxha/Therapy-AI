using Backend_Net.Enums;

namespace Backend_Net.DTO
{
    public class AuthenticationResponse
    {
        public string? PersonName { get; set; } = string.Empty;
        public string? Email { get; set; } = string.Empty ;
        public string? Token { get; set; } = string.Empty ;
        public DateTime? ExpirationTime { get; set; }

        public string? RefreshToken { get; set; } = string.Empty;
        public DateTime RefreshTokenExpirationDateTime { get; set; } 

        public string? UserType { get; set; }

        // true = show "choose a new password" before anything else
        public bool MustChangePassword { get; set; }

    }
}
