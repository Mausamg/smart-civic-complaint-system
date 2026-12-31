using CivicComplaintSystem.Api.Features.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace CivicComplaintSystem.Api.Features.Auth;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    UserManager<ApplicationUser> userManager,
    JwtTokenService jwtTokenService,
    IConfiguration configuration, AccountMail? mail = null)
    : ControllerBase
{
    [AllowAnonymous, HttpPost("forgot-password"), EnableRateLimiting("account-mail")]
    public IActionResult ForgotPassword(AccountMailRequest request) =>
        RequestEmail(request, reset: true);

    [AllowAnonymous, HttpPost("resend-verification"), EnableRateLimiting("account-mail")]
    public IActionResult ResendVerification(AccountMailRequest request) =>
        RequestEmail(request, reset: false);

    private IActionResult RequestEmail(AccountMailRequest request, bool reset)
    {
        if (mail?.Queue(request.Email, reset) != true)
            return StatusCode(StatusCodes.Status503ServiceUnavailable);

        return Accepted(new { message = "If the account is eligible, an email will be sent." });
    }

    [EnableRateLimiting("account-mail")]
    [HttpPost("register")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(
        RegisterRequest request)
    {
        var email = request.Email.Trim();

        // Prevent public registration with the reserved admin email.
        var adminEmail =
            configuration["SeedAdmin:Email"]?.Trim();

        if (!string.IsNullOrWhiteSpace(adminEmail) &&
            string.Equals(
                email,
                adminEmail,
                StringComparison.OrdinalIgnoreCase))
        {
            return Conflict(new
            {
                message = "This email is not available for registration."
            });
        }

        var existingUser =
            await userManager.FindByEmailAsync(email);

        if (existingUser is not null)
        {
            return Conflict(new
            {
                message = "A user with this email already exists."
            });
        }

        var user = new ApplicationUser
        {
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = email,
            UserName = email
        };

        var createResult = await userManager.CreateAsync(
            user,
            request.Password);

        if (!createResult.Succeeded)
        {
            foreach (var error in createResult.Errors)
            {
                ModelState.AddModelError(
                    error.Code,
                    error.Description);
            }

            return ValidationProblem(ModelState);
        }

        var roleResult = await userManager.AddToRoleAsync(
            user,
            AppRoles.Citizen);

        if (!roleResult.Succeeded)
        {
            await userManager.DeleteAsync(user);

            foreach (var error in roleResult.Errors)
            {
                ModelState.AddModelError(
                    error.Code,
                    error.Description);
            }

            return ValidationProblem(ModelState);
        }

        mail?.Queue(email, reset: false);

        return StatusCode(
            StatusCodes.Status201Created,
            new
            {
                user.Id,
                user.FirstName,
                user.LastName,
                user.Email,
                Role = AppRoles.Citizen
            });
    }


    [HttpPost("login")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login(
        LoginRequest request)
    {
        var email = request.Email.Trim();

        var user =
            await userManager.FindByEmailAsync(email);

        if (user is null)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        var passwordIsValid =
            await userManager.CheckPasswordAsync(
                user,
                request.Password);

        if (!passwordIsValid)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        if (!user.IsActive)
        {
            return Unauthorized(new
            {
                message = "This account is inactive."
            });
        }

        var roles =
            await userManager.GetRolesAsync(user);

        var token =
            jwtTokenService.CreateToken(
                user,
                roles);

        return Ok(new
        {
            accessToken = token,
            user = new
            {
                user.Id,
                user.FirstName,
                user.LastName,
                user.Email,
                roles
            }
        });
    }


    [Authorize]
    [HttpPost("change-password")]
    [EnableRateLimiting("change-password")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await userManager.GetUserAsync(User);
        if (user is null || !user.IsActive)
            return Unauthorized();

        if (request.CurrentPassword == request.NewPassword)
            return BadRequest(new { message = "Choose a different new password." });

        var result = await userManager.ChangePasswordAsync(
            user, request.CurrentPassword, request.NewPassword);

        if (result.Succeeded)
            return Ok(new { passwordChanged = true });

        foreach (var error in result.Errors)
        {
            if (error.Code == nameof(IdentityErrorDescriber.PasswordMismatch))
                return BadRequest(new { message = "The current password is incorrect." });

            ModelState.AddModelError(error.Code, error.Description);
        }

        return ValidationProblem(ModelState);
    }

    [AllowAnonymous]
    [HttpPost("confirm-email")]
    [EnableRateLimiting("recovery-links")]
    public async Task<IActionResult> ConfirmEmail(ConfirmEmailRequest request)
    {
        var user = await userManager.FindByIdAsync(request.UserId.ToString());
        if (user is null || !user.IsActive || user.EmailConfirmed ||
            string.IsNullOrWhiteSpace(user.Email) ||
            !(await userManager.ConfirmEmailAsync(user, request.Token)).Succeeded)
        {
            return BadRequest(new { message = "This confirmation link is invalid or expired." });
        }

        return Ok(new { emailConfirmed = true });
    }

    [AllowAnonymous]
    [HttpPost("reset-password")]
    [EnableRateLimiting("recovery-links")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var invalid = new { message = "This reset link is invalid or expired." };
        var user = await userManager.FindByIdAsync(request.UserId.ToString());
        if (user is null || !user.IsActive || !user.EmailConfirmed)
            return BadRequest(invalid);

        var result = await userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (result.Succeeded)
            return Ok(new { passwordReset = true });

        var policyError = result.Errors.FirstOrDefault(e =>
            e.Code.StartsWith("Password", StringComparison.Ordinal));
        return BadRequest(new { message = policyError?.Description ?? invalid.message });
    }

    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public IActionResult Me()
    {
        var userId = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        var email = User.FindFirstValue(
            ClaimTypes.Email);

        var roles = User.FindAll(ClaimTypes.Role)
            .Select(claim => claim.Value)
            .ToList();

        return Ok(new
        {
            userId,
            email,
            roles
        });
    }
}