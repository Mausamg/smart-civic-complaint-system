using System.ComponentModel.DataAnnotations;

namespace CivicComplaintSystem.Api.Features.Auth;

public sealed class ConfirmEmailRequest
{
    public Guid UserId { get; init; }

    [Required, MaxLength(2048)]
    public string Token { get; init; } = string.Empty;
}
