using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Backend_Net.Entities;
using Backend_Net.DTO;
using System.Diagnostics.Eventing.Reader;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Backend_Net.Enums;
using Backend_Net.Services.Interfaces;
using System.IdentityModel.Tokens.Jwt;
using Backend_Net.Context;


namespace Backend_Net.Controllers
{
    [Route("api/[controller]")]
    public class AccountController : CustomControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly RoleManager<ApplicationRole> _roleManager;
        private readonly IJwtService _jwtService;
        private readonly ApplicationDbContext _db;

        public AccountController(UserManager<ApplicationUser> userManager, SignInManager<ApplicationUser> signInManager, RoleManager<ApplicationRole> roleManager ,IJwtService jwtService, ApplicationDbContext db)
        {
            _db = db;
            _userManager = userManager;
            _signInManager = signInManager;
            _roleManager = roleManager;
            _jwtService = jwtService;
        }

        [HttpPost("PostRegister")]
        public async Task<ActionResult<ApplicationUser>> PostRegister (RegisterDTO registerDTO)
        {

            //Validation 

            if (ModelState.IsValid == false) { 
            
               string errorMessage = string.Join(" | " ,ModelState.Values.SelectMany( v => v.Errors ).Select(e => e.ErrorMessage ));
                
               return Problem(errorMessage);

            }

            // "Ana" (one word) must work too: the last name is then empty
            var names = registerDTO.PersonName.Trim().Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
            // Create new user
            ApplicationUser user = new ApplicationUser()
            {
                Email = registerDTO.Email,
                PhoneNumber = registerDTO.PhoneNumber,
                UserName = registerDTO.Email,
                FirstName = names.Length > 0 ? names[0] : "",
                LastName = names.Length > 1 ? names[1] : "",
                UserType = UserType.Patient
            };

            IdentityResult result = await _userManager.CreateAsync(user , registerDTO.Password);

            if (result.Succeeded)
            {
                // sign-in
                //await  _signInManager.SignInAsync(user, isPersistent: false); // so the cookie gets deleted each time 

                // IMPORTANT: reload new user so Identity stamps are updated
                var createdUser = await _userManager.FindByEmailAsync(registerDTO.Email);


                if (createdUser == null)
                    return StatusCode(StatusCodes.Status500InternalServerError,
                        "Unexpected error: the newly created user could not be loaded.");

                // Every sign-up is a patient: create the patient profile that check-ins, journal, plans and sessions need
                if (!_db.Set<Patient>().Any(p => p.UserId == createdUser.Id))
                {
                    _db.Set<Patient>().Add(new Patient { UserId = createdUser.Id, EmergencyContactName = "", IsActive = true });
                    await _db.SaveChangesAsync();
                }

                // OPTIONAL: Assign a default role
                // await _userManager.AddToRoleAsync(createdUser, "User");

                var authenticationResponse  = _jwtService.CreateJwtToken(createdUser);
                user.RefreshToken = authenticationResponse.RefreshToken;
                user.RefreshTokenExpirationDateTime = authenticationResponse.RefreshTokenExpirationDateTime;

                //Add new generated refreshToken into the table 
                await _userManager.UpdateAsync(createdUser);

                return Ok(authenticationResponse);

            }
            else
            {
                string errorMessage = string.Join(" | " , result.Errors.Select(e => e.Description ));  // error 1 | error 2 

                return Problem(errorMessage);
            }

          
        }


        [HttpGet]
        public async Task<IActionResult> IsEmailAlreadyRegistered  (string email)
        {
            ApplicationUser? user = await _userManager.FindByEmailAsync(email);

            if (user == null)
            {
                return Ok(true);
            }
            else
            {
                return Ok(false);
            }
        }


        [HttpPost("PostLogin")]
        public async Task<IActionResult> PostLogin (LoginDTO loginDTO)
        {

            //Validation 

            if (ModelState.IsValid == false)
            {

                string errorMessage = string.Join(" | ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage));

                return Problem(errorMessage);

            }

            // SignIn   , lockout -> if user login a number of times than the account is locked and you need to add the functionality to add the user account 

            var result = await _signInManager.PasswordSignInAsync(loginDTO.Email , loginDTO.Password ,isPersistent:false , lockoutOnFailure : false);

            if (result.Succeeded) {


                // 1) Get the user

                ApplicationUser? user = await _userManager.FindByEmailAsync (loginDTO.Email);
                if (user == null)
                {
                    return NoContent();
                }

                // 2) Reload the user after sign-in   , Re-fetch user so we get updated stamps (Identity sign-in may update stamps) // Added now 
                user = await _userManager.FindByIdAsync(user.Id.ToString());


                var authenticationResponse = _jwtService.CreateJwtToken(user);
                user.RefreshToken = authenticationResponse.RefreshToken;
                user.RefreshTokenExpirationDateTime = authenticationResponse.RefreshTokenExpirationDateTime;

                //Add new generated refreshToken into the table 
                await _userManager.UpdateAsync(user);

                return Ok(authenticationResponse);

            }
            else if (result.IsLockedOut)
            {
                return Problem(detail: "This account has been deactivated. Please contact the clinic.", statusCode: StatusCodes.Status403Forbidden);
            }
            else
            {
                return Problem(detail: "Invalid password or email", statusCode: StatusCodes.Status401Unauthorized);
            }

            
        }


        // The signed-in user's own profile (name, email, role, member since) for the Profile screen.
        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> GetMe()
        {
            var id = User.FindFirstValue("uid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            var user = id == null ? null : await _userManager.FindByIdAsync(id);
            if (user == null) return Unauthorized();

            // Role as the rest of the API sees it (from the token)
            var role = User.FindFirstValue(ClaimTypes.Role) ?? (await _userManager.GetRolesAsync(user)).FirstOrDefault() ?? "";
            return Ok(new
            {
                firstName = user.FirstName,
                lastName = user.LastName,
                email = user.Email,
                role,
                memberSince = user.CreatedAt,
                mustChangePassword = user.MustChangePassword
            });
        }

        public class ChangePasswordRequest
        {
            public string CurrentPassword { get; set; } = "";
            public string NewPassword { get; set; } = "";
        }

        // The signed-in user changes their own password (also the forced change after a temporary password).
        [HttpPost("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            var id = User.FindFirstValue("uid") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            var user = id == null ? null : await _userManager.FindByIdAsync(id);
            if (user == null) return Unauthorized();

            if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 8)
                return BadRequest("The new password must have at least 8 characters.");
            if (request.NewPassword == request.CurrentPassword)
                return BadRequest("Choose a password that is different from the current one.");

            var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
            if (!result.Succeeded)
            {
                var wrongCurrent = result.Errors.Any(e => e.Code == "PasswordMismatch");
                return BadRequest(wrongCurrent ? "The current password is not correct." : string.Join(" ", result.Errors.Select(e => e.Description)));
            }

            user.MustChangePassword = false;
            await _userManager.UpdateAsync(user);

            _db.Set<AuditLog>().Add(new AuditLog { UserId = user.Id, ActionType = ActionType.Update, EntityName = "Account", EntityId = user.Id, NewValue = "Changed their password" });
            await _db.SaveChangesAsync();
            return Ok();
        }

        [HttpGet("logout")]
        public async Task<IActionResult> GetLogout()
        {
            await _signInManager.SignOutAsync(); // Optional if using Identity cookies  , since we use jwt authentication , this will be done on the frontend

            return NoContent();
        }


        [HttpPost("generate-new-jwt-token")]

        public async Task<IActionResult> GenerateNewAccessToken(TokenModel tokenModel)
     {
            if (tokenModel == null) {
                return BadRequest("Invalid client request ");
            }

            string? jwtToken = tokenModel.Token;
            string? refreshToken = tokenModel.RefreshToken;

            ClaimsPrincipal? principal = _jwtService.GetPrincipalFromJwtToken(tokenModel.Token);
            if (principal == null)
            {
                return BadRequest("Invalid jwt access token");
            }

            // Try getting sub first
            string? userId = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;

            ApplicationUser? user = null;

            // If sub is missing, fallback to email you use everywhere
            if (!string.IsNullOrEmpty(userId))
            {
                user = await _userManager.FindByIdAsync(userId);
            }

            if (user == null)
            {
                user = await _userManager.FindByEmailAsync(tokenModel.Email);
            }


            if (user == null)
                return BadRequest("User not found.");

            if (await _userManager.IsLockedOutAsync(user))
                return StatusCode(StatusCodes.Status403Forbidden, "This account has been deactivated.");

            if (user.RefreshToken != tokenModel.RefreshToken)
                return BadRequest("Refresh token does not match stored token.");

            if (user.RefreshTokenExpirationDateTime <= DateTime.UtcNow)
                return BadRequest("Refresh token has expired. Please log in again.");


            AuthenticationResponse authenticationResponse = _jwtService.CreateJwtToken(user);

            user.RefreshToken = authenticationResponse.RefreshToken;
            user.RefreshTokenExpirationDateTime = authenticationResponse.RefreshTokenExpirationDateTime;

            await _userManager.UpdateAsync(user);

            return Ok(authenticationResponse); 
        }



    }
}
