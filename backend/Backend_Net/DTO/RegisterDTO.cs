using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace Backend_Net.DTO
{
    public class RegisterDTO
    {

        [Required (ErrorMessage = "Emri i personit nuk mund te lihet bosh .")]
        public string PersonName { get; set; } = string.Empty;


        [Required(ErrorMessage = "Email nuk mund te lihet bosh .")]
        [EmailAddress(ErrorMessage = " Email duhet te jete ne formatin e duhur . ")]
        [Remote (action : "IsEmailAlreadyRegistered" , controller:"Account", ErrorMessage = "Email eshte i perdorur me perpara")]
        public string Email { get; set; } = string.Empty;


        [Required(ErrorMessage = "Numri i telefonit nuk mund te lihet bosh .")]
        [RegularExpression("^[0-9]*$", ErrorMessage = "Numri i telefonit duhet te permbaje vetem numra . ")]
        public string PhoneNumber { get; set; } = string.Empty;

        [Required(ErrorMessage = "Password nuk mund te lihet bosh .")]
        public string Password { get; set; } = string.Empty;

        [Required(ErrorMessage = "Konfirmo passwordin  nuk mund te lihet bosh .")]
        [Compare("Password", ErrorMessage = "Password dhe konfirmo password nuk jane te njejte .")]
        public string ConfirmPassword { get; set; } = string.Empty;

    }
}
