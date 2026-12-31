using System.ComponentModel.DataAnnotations;

namespace CivicComplaintSystem.Api.Features.Auth;

public sealed class ResetPasswordRequest
{
    public Guid UserId { get; init; }
    [Required, MaxLength(2048)]
    public string Token { get; init; } = string.Empty;
    [Required, StringLength(256, MinimumLength = 8)]
    public string NewPassword { get; init; } = string.Empty;
}
