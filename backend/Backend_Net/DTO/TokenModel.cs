using System.Text.Json.Serialization;

namespace Backend_Net.DTO
{
    public class TokenModel
    {
        public  string? Token { get; set; }
        public string? RefreshToken { get; set; }

        public string? Email { get; set; } //  pass current user's email explicitly , is really useful
    }
}
