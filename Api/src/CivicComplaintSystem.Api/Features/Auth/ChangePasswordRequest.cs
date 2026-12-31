using System.ComponentModel.DataAnnotations;

namespace CivicComplaintSystem.Api.Features.Auth;

public sealed class ChangePasswordRequest
{
    [Required]
    public string CurrentPassword { get; init; } = string.Empty;

    [Required, StringLength(256, MinimumLength = 8)]
    public string NewPassword { get; init; } = string.Empty;
}
