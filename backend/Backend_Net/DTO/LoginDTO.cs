using System.ComponentModel.DataAnnotations;

namespace Backend_Net.DTO
{
    public class LoginDTO
    {
        [Required(ErrorMessage = "Email nuk mund te lihet bosh . ")]
        [EmailAddress(ErrorMessage = "Email duhet te jete ne formatin e duhur . ")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Password nuk mund te lihet bosh . ")]

        public string Password { get; set; } = string.Empty;
    }
}
