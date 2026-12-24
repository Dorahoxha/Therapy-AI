using Backend_Net.DTO;
using Backend_Net.Entities;
using Backend_Net.Services.Interfaces;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Runtime.CompilerServices;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace Backend_Net.Services.Implementations
{
    public class JwtService : IJwtService
    {
        private readonly IConfiguration _configuration;

        public JwtService(IConfiguration configuration)
        {

            _configuration = configuration;
        }

        public AuthenticationResponse CreateJwtToken(ApplicationUser user)
        {
            DateTime expirationValue = DateTime.UtcNow.AddMinutes(Convert.ToDouble(_configuration["Jwt:EXPIRATION_MINUTES"]));


            // so this is the payload
            Claim[] claims = new Claim[] {

                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()), //Subject (user id)

                 new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()), //JWT unique ID

                  new Claim(JwtRegisteredClaimNames.Iat, DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString()), //Issued at (date and time of token generation)
            


                  // App-side identity
                    new Claim(ClaimTypes.NameIdentifier, user.Email), //Unique name identifier of the user (Email)
                    new Claim(ClaimTypes.Email, user.Email),

                      new Claim(ClaimTypes.Name, user.FullName) ,//Name of the user

                      //Required for authorization

                      new Claim(ClaimTypes.Role, user.UserType.ToString()) ,   // ROLE ADDED TO TOKEN


                       // 🔥 THE FIX — ADD THE USER ID SAFELY , later need to convert from email -> userId
                         new Claim("uid", user.Id.ToString())

            };


            // Security Key 
            SymmetricSecurityKey securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]));

            SigningCredentials signingCredentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            // Now we have the token generator , based on the information added above 
            JwtSecurityToken tokenGenerator = new JwtSecurityToken(
              _configuration["Jwt:Issuer"],
              _configuration["Jwt:Audience"],
              claims,
              expires: expirationValue,
              signingCredentials: signingCredentials);


            //this is the method to create a token when the writeToken is called 

            JwtSecurityTokenHandler tokenHandler = new JwtSecurityTokenHandler();
            string token = tokenHandler.WriteToken(tokenGenerator);


            return new AuthenticationResponse()
            {
                Token = token,
                Email = user.Email,
                PersonName = user.FullName,
                ExpirationTime = expirationValue,
                RefreshToken = GenerateRefreshToken(),
                RefreshTokenExpirationDateTime = DateTime.Now.AddMinutes(Convert.ToInt32(_configuration["RefreshToken:EXPIRATION_MINUTES"])),
                UserType = user.UserType.ToString(),
                MustChangePassword = user.MustChangePassword
            };// send role to frontend};



        }

        //Creates a refresh token (base 64 string of random numbers)
        private string GenerateRefreshToken()
        {
            byte[] bytes = new byte[64];
            var randomNumberGenerator = RandomNumberGenerator.Create();
            randomNumberGenerator.GetBytes(bytes);

            return Convert.ToBase64String(bytes);
        }


        public ClaimsPrincipal? GetPrincipalFromJwtToken(string? token)
        {
            // Validation that the token , so how the information will be after extracting the value from the object 
            var tokenValidationParameters = new TokenValidationParameters()
            {
                ValidateAudience = true,
                ValidAudience = _configuration["Jwt:Audience"],
                ValidateIssuer = true,
                ValidIssuer = _configuration["Jwt:Issuer"],

                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"])),

                ValidateLifetime = false //should be false , because the token is expired more likely 
            };

            // Read values from the jwt

            JwtSecurityTokenHandler jwtSecurityTokenHandler = new JwtSecurityTokenHandler();

            // You can say that this holds the user information like the payload
            ClaimsPrincipal principal = jwtSecurityTokenHandler.ValidateToken(token, tokenValidationParameters, out SecurityToken securityToken);

            if (securityToken is not JwtSecurityToken jwtSecurityToken || !jwtSecurityToken.Header.Alg.Equals(SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
            {
                throw new SecurityTokenException("Invalid token");
            }

            return principal;
        }

       



    }

}

